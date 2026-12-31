"""Async REST API client for ZimaOS / CasaOS local HTTP/HTTPS API."""
from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Any
from urllib.parse import urlsplit

from .const import (
    DEFAULT_PORT,
    DEFAULT_TOKEN_TTL_SECONDS,
    DEFAULT_USERNAME,
    OPTIONAL_ENDPOINT_SKIP_TTL,
    TOKEN_REFRESH_MARGIN_SECONDS,
)

_LOGGER = logging.getLogger(__name__)

_AUTH_ERROR_CODES = {10002, 10003, 10004, 10005, 10011}
_RATE_LIMIT_CODES = {10006}
_OPTIONAL_SKIP_STATUSES = {404, 405, 501, 502, 503}

_SENSITIVE_KEYS = {
    "password",
    "pass",
    "pwd",
    "token",
    "access_token",
    "refresh_token",
    "authorization",
    "secret",
    "private_key",
    "cookie",
    "session",
    "sid",
    "serial",
    "serial_num",
    "serial_number",
    "mac",
    "mac_address",
    "detected_mac",
    "ssh_user",
    "ssh_command",
    "device_code",
    "uuid",
    "machine_id",
    "hash",
}


class ZimaOSError(Exception):
    """Base error for ZimaOS API client."""


class ZimaOSAuthError(ZimaOSError):
    """Raised when credentials are invalid or authentication fails."""


class ZimaOSConnectionError(ZimaOSError):
    """Raised when the ZimaOS host cannot be reached or returns unexpected errors."""


class ZimaOSRateLimitError(ZimaOSConnectionError):
    """Raised when ZimaOS login endpoint rate limit is hit."""


class _HttpStatusError(ZimaOSError):
    """Internal helper carrying HTTP status and response payload."""

    def __init__(self, status: int, message: str, body: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.body = body


def redact_sensitive(obj: Any) -> Any:
    """Recursively redact sensitive credential/token/serial/MAC fields."""
    if isinstance(obj, dict):
        out: dict[str, Any] = {}
        for key, val in obj.items():
            key_low = str(key).lower()
            if key_low in _SENSITIVE_KEYS or any(
                part in key_low for part in ("password", "token", "secret", "private_key")
            ):
                out[key] = "***REDACTED***"
            else:
                out[key] = redact_sensitive(val)
        return out
    if isinstance(obj, list):
        return [redact_sensitive(item) for item in obj]
    return obj


def normalize_host_candidates(host: str, port: int | None = None) -> tuple[str, list[str]]:
    """Return normalized display host and ordered candidate base URLs."""
    raw = str(host or "").strip().rstrip("/")
    if not raw:
        raise ZimaOSConnectionError("Host is empty")

    explicit_scheme: str | None = None
    if raw.startswith(("http://", "https://")):
        parsed = urlsplit(raw)
        explicit_scheme = parsed.scheme.lower()
        hostname = parsed.hostname or raw
        parsed_port = parsed.port
    else:
        parsed = urlsplit(f"http://{raw}")
        hostname = parsed.hostname or raw
        parsed_port = parsed.port

    eff_port = parsed_port if parsed_port is not None else (int(port) if port else DEFAULT_PORT)
    if ":" in hostname and not hostname.startswith("["):
        netloc_host = f"[{hostname}]"
    else:
        netloc_host = hostname

    def _fmt(scheme: str) -> str:
        if (scheme == "http" and eff_port == 80) or (scheme == "https" and eff_port == 443):
            return f"{scheme}://{netloc_host}"
        return f"{scheme}://{netloc_host}:{eff_port}"

    if explicit_scheme:
        candidates = [_fmt(explicit_scheme)]
    elif eff_port == 443:
        candidates = [_fmt("https"), _fmt("http")]
    else:
        candidates = [_fmt("http"), _fmt("https")]

    display_host = hostname
    if eff_port not in (80, 443):
        display_host = f"{hostname}:{eff_port}"
    return display_host, candidates


def _unwrap_data(body: Any) -> Any:
    """Extract `data` envelope if present, preserving raw value otherwise."""
    if isinstance(body, dict) and "data" in body and (
        len(body) == 1 or "success" in body or "message" in body or "code" in body
    ):
        return body.get("data")
    return body


def _extract_list(raw: Any, keys: tuple[str, ...]) -> list[Any]:
    """Extract a list from raw list payloads or known dict wrapper keys."""
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict):
        for key in keys:
            val = raw.get(key)
            if isinstance(val, list):
                return val
    return []


def _is_envelope_error(body: Any) -> tuple[bool, int | None, str]:
    """Check CasaOS/ZimaOS JSON envelope error status."""
    if not isinstance(body, dict):
        return False, None, ""
    code = body.get("success")
    if code is None:
        code = body.get("code")
    if isinstance(code, int) and code not in (0, 200):
        return True, code, str(body.get("message") or f"API error code {code}")
    return False, None, ""


class ZimaOSClient:
    """Async HTTP client for ZimaOS REST APIs."""

    def __init__(
        self,
        host: str,
        username: str,
        password: str,
        session: Any,
        port: int = DEFAULT_PORT,
        verify_ssl: bool = False,
    ) -> None:
        self.raw_host = host
        self.port = int(port or DEFAULT_PORT)
        self.username = username or DEFAULT_USERNAME
        self.password = password
        self._session = session
        self.verify_ssl = verify_ssl

        self.display_host, self._candidates = normalize_host_candidates(host, self.port)
        self.base_url: str | None = (
            self._candidates[0] if len(self._candidates) == 1 else None
        )

        self._token_lock = asyncio.Lock()
        self._access_token: str | None = None
        self._refresh_token: str | None = None
        self._expires_at: float = 0.0
        self.user_info: dict[str, Any] = {}
        self._optional_skip_until: dict[str, float] = {}

    def _ssl_arg(self) -> bool | None:
        return None if self.verify_ssl else False

    def clear_tokens(self) -> None:
        """Reset cached authentication tokens."""
        self._access_token = None
        self._refresh_token = None
        self._expires_at = 0.0

    async def _raw_request(
        self,
        method: str,
        url: str,
        *,
        json_body: Any = None,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        timeout: int = 15,
    ) -> tuple[int, Any]:
        """Execute HTTP request via aiohttp-compatible session."""
        req_headers = {"Accept": "application/json"}
        if headers:
            req_headers.update(headers)

        kwargs: dict[str, Any] = {
            "headers": req_headers,
            "ssl": self._ssl_arg(),
        }
        if json_body is not None:
            kwargs["json"] = json_body
        if params is not None:
            kwargs["params"] = params

        try:
            async with asyncio.timeout(timeout):
                async with self._session.request(method, url, **kwargs) as resp:
                    status = int(getattr(resp, "status", 200))
                    raw_body: Any
                    try:
                        raw_body = await resp.json(content_type=None)
                    except Exception:  # noqa: BLE001
                        if hasattr(resp, "text"):
                            text = await resp.text()
                        else:
                            raw_bytes = await resp.read()
                            text = raw_bytes.decode("utf-8", errors="replace")
                        stripped = text.strip()
                        if stripped.startswith(("{", "[")):
                            try:
                                raw_body = json.loads(stripped)
                            except json.JSONDecodeError:
                                raw_body = stripped
                        else:
                            raw_body = stripped
                    return status, raw_body
        except TimeoutError as err:
            raise ZimaOSConnectionError(f"Timeout contacting ZimaOS at {url}") from err
        except ZimaOSError:
            raise
        except Exception as err:  # noqa: BLE001
            raise ZimaOSConnectionError(f"Failed contacting ZimaOS at {url}: {err}") from err

    async def resolve_base_url(self) -> str:
        """Probe candidate base URLs using public ZimaOS endpoints."""
        if self.base_url:
            return self.base_url

        last_err: Exception | None = None
        for candidate in self._candidates:
            for probe_path in ("/v1/users/status", "/ping"):
                try:
                    status, _ = await self._raw_request(
                        "GET", f"{candidate}{probe_path}", timeout=5
                    )
                    if status < 500:
                        self.base_url = candidate
                        return candidate
                except ZimaOSConnectionError as err:
                    last_err = err
                    continue

        raise ZimaOSConnectionError(
            f"Unable to reach ZimaOS at {', '.join(self._candidates)}"
        ) from last_err

    def _apply_token_payload(self, body: Any) -> None:
        if not isinstance(body, dict):
            raise ZimaOSAuthError("Invalid login/refresh payload from ZimaOS")

        is_err, code, msg = _is_envelope_error(body)
        if is_err:
            if code in _RATE_LIMIT_CODES:
                raise ZimaOSRateLimitError(msg or "Too many login requests")
            if code in _AUTH_ERROR_CODES or "password" in msg.lower() or "user" in msg.lower():
                raise ZimaOSAuthError(msg or "Invalid credentials")
            raise ZimaOSConnectionError(msg or "Login request failed")

        data = _unwrap_data(body)
        if not isinstance(data, dict):
            raise ZimaOSAuthError("Missing token data in ZimaOS response")

        token_obj = data.get("token") if isinstance(data.get("token"), dict) else data
        access_token = token_obj.get("access_token")
        refresh_token = token_obj.get("refresh_token")
        expires_at = token_obj.get("expires_at")

        if not access_token:
            raise ZimaOSAuthError("ZimaOS login did not return an access_token")

        self._access_token = str(access_token)
        if refresh_token:
            self._refresh_token = str(refresh_token)
        try:
            exp_val = float(expires_at) if expires_at else 0.0
        except (TypeError, ValueError):
            exp_val = 0.0
        self._expires_at = exp_val if exp_val > 0 else (time.time() + DEFAULT_TOKEN_TTL_SECONDS)

        if isinstance(data.get("user"), dict):
            self.user_info = dict(data["user"])

    async def _login_locked(self) -> str:
        base_url = await self.resolve_base_url()
        status, body = await self._raw_request(
            "POST",
            f"{base_url}/v1/users/login",
            json_body={"username": self.username, "password": self.password},
            timeout=15,
        )
        if status == 429:
            raise ZimaOSRateLimitError("ZimaOS login rate limit exceeded (HTTP 429)")
        if status in (401, 403):
            raise ZimaOSAuthError(f"ZimaOS rejected login credentials (HTTP {status})")
        if status == 400:
            is_err, code, msg = _is_envelope_error(body)
            if code in _RATE_LIMIT_CODES:
                raise ZimaOSRateLimitError(msg)
            raise ZimaOSAuthError(msg or "Invalid username or password")
        if status >= 500:
            raise ZimaOSConnectionError(f"ZimaOS login server error (HTTP {status})")

        self._apply_token_payload(body)
        assert self._access_token is not None
        return self._access_token

    async def _refresh_locked(self) -> str:
        if not self._refresh_token:
            return await self._login_locked()

        base_url = await self.resolve_base_url()
        headers = {"Authorization": self._access_token} if self._access_token else None
        try:
            status, body = await self._raw_request(
                "POST",
                f"{base_url}/v1/users/refresh",
                json_body={"refresh_token": self._refresh_token},
                headers=headers,
                timeout=15,
            )
            if status in (401, 403, 400):
                _LOGGER.debug("ZimaOS token refresh rejected (HTTP %s); falling back to login", status)
                self.clear_tokens()
                return await self._login_locked()
            if status >= 500:
                raise ZimaOSConnectionError(f"ZimaOS token refresh server error (HTTP {status})")

            self._apply_token_payload(body)
            assert self._access_token is not None
            return self._access_token
        except ZimaOSAuthError:
            self.clear_tokens()
            return await self._login_locked()

    async def login(self) -> str:
        """Authenticate against ZimaOS and store access/refresh tokens."""
        async with self._token_lock:
            return await self._login_locked()

    async def refresh_token(self) -> str:
        """Refresh the current access token, falling back to full login if expired."""
        async with self._token_lock:
            return await self._refresh_locked()

    async def ensure_authenticated(self) -> str:
        """Return a valid access token, refreshing proactively before expiration."""
        async with self._token_lock:
            if not self._access_token:
                return await self._login_locked()
            if self._expires_at > 0 and time.time() >= (self._expires_at - TOKEN_REFRESH_MARGIN_SECONDS):
                return await self._refresh_locked()
            return self._access_token

    async def request(
        self,
        method: str,
        path: str,
        *,
        json_body: Any = None,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        auth: bool = True,
        retry_auth: bool = True,
        timeout: int = 15,
    ) -> Any:
        """Perform an authenticated ZimaOS API request and unwrap envelope `data`."""
        base_url = await self.resolve_base_url()
        url = f"{base_url}{path}" if path.startswith("/") else f"{base_url}/{path}"

        req_headers = dict(headers or {})
        used_token: str | None = None
        if auth:
            used_token = await self.ensure_authenticated()
            # ZimaOS/CasaOS Echo JWT middleware expects the raw token without "Bearer ".
            req_headers["Authorization"] = used_token

        status, body = await self._raw_request(
            method,
            url,
            json_body=json_body,
            params=params,
            headers=req_headers,
            timeout=timeout,
        )

        if status == 401 and auth and retry_auth:
            async with self._token_lock:
                # Only refresh if another coroutine hasn't already rotated the token.
                if self._access_token == used_token:
                    await self._refresh_locked()
                req_headers["Authorization"] = self._access_token or ""
            status, body = await self._raw_request(
                method,
                url,
                json_body=json_body,
                params=params,
                headers=req_headers,
                timeout=timeout,
            )

        if status == 429:
            raise ZimaOSRateLimitError(f"Rate limited by ZimaOS on {path} (HTTP 429)")
        if status == 401:
            raise ZimaOSAuthError(f"Unauthorized on {path} (HTTP 401)")
        if status >= 400:
            raise _HttpStatusError(status, f"HTTP {status} on {method} {path}: {body}", body)

        is_err, code, msg = _is_envelope_error(body)
        if is_err:
            if code in _RATE_LIMIT_CODES:
                raise ZimaOSRateLimitError(msg)
            if code in _AUTH_ERROR_CODES:
                raise ZimaOSAuthError(msg)
            raise ZimaOSConnectionError(f"API error on {path}: {msg}")

        return _unwrap_data(body)

    async def _get_optional(
        self,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        force: bool = False,
        timeout: int = 10,
    ) -> Any:
        """Query an optional endpoint, soft-skipping 404/405/501/502/503 responses."""
        now = time.monotonic()
        if not force and now < self._optional_skip_until.get(path, 0.0):
            return None

        try:
            return await self.request("GET", path, params=params, timeout=timeout)
        except _HttpStatusError as err:
            if err.status in _OPTIONAL_SKIP_STATUSES:
                self._optional_skip_until[path] = now + OPTIONAL_ENDPOINT_SKIP_TTL
                return None
            if err.status in (400, 403):
                return None
            raise ZimaOSConnectionError(str(err)) from err
        except ZimaOSConnectionError as err:
            if isinstance(err, ZimaOSRateLimitError):
                raise
            return None

    async def _get_first_optional(
        self,
        paths: tuple[str, ...],
        *,
        params: dict[str, Any] | None = None,
        force: bool = False,
    ) -> Any:
        for path in paths:
            res = await self._get_optional(path, params=params, force=force)
            if res is not None:
                return res
        return None

    # ------------------------------------------------------------------
    # System & Hardware Getters
    # ------------------------------------------------------------------

    async def get_utilization(self) -> dict[str, Any]:
        """Fetch real-time CPU, memory, and network utilization."""
        try:
            res = await self.request("GET", "/v1/sys/utilization")
        except _HttpStatusError as err:
            raise ZimaOSConnectionError(str(err)) from err
        return res if isinstance(res, dict) else {}

    async def get_hardware_info(self) -> dict[str, Any]:
        """Fetch system drive model and CPU architecture."""
        res = await self._get_optional("/v1/sys/hardware")
        return res if isinstance(res, dict) else {}

    async def get_version_info(self) -> dict[str, Any]:
        """Fetch OS/CasaOS version metadata across v1 endpoints."""
        res = await self._get_optional("/v1/sys/version")
        if isinstance(res, dict):
            return res
        res2 = await self._get_optional("/v1/sys/version/check")
        if isinstance(res2, dict):
            return res2
        current = await self._get_optional("/v1/sys/version/current")
        if isinstance(current, str) and current.strip():
            return {"current_version": current.strip()}
        return {}

    async def get_device_info(self, *, force: bool = False) -> dict[str, Any]:
        """Fetch ZimaOS v2 device metadata if available."""
        res = await self._get_first_optional(
            ("/v2/zimaos/device/info", "/v2/zimaos/device"),
            force=force,
        )
        return res if isinstance(res, dict) else {}

    async def get_ota_info(self, *, force: bool = False) -> dict[str, Any]:
        """Fetch ZimaOS installer/OTA release and status info if available."""
        current = await self._get_first_optional(
            ("/v2/installer/release/current", "/v2/ota/release/current"),
            force=force,
        )
        latest = await self._get_first_optional(
            ("/v2/installer/release/latest", "/v2/installer/release", "/v2/ota/release/latest"),
            force=force,
        )
        status = await self._get_first_optional(
            ("/v2/installer/status", "/v2/ota/status"),
            force=force,
        )
        notice = await self._get_optional("/v2/installer/web/notice", force=force)
        out: dict[str, Any] = {}
        if isinstance(current, dict):
            out["current"] = current
        elif isinstance(current, str) and current.strip():
            out["current"] = {"version": current.strip()}
        if isinstance(latest, dict):
            out["latest"] = latest
        elif isinstance(latest, str) and latest.strip():
            out["latest"] = {"version": latest.strip()}
        if isinstance(status, dict):
            out["status"] = status
        if isinstance(notice, str) and notice.strip():
            out["notice"] = notice.strip()
        return out

    async def get_gpu_info(self, *, force: bool = False) -> Any:
        """Fetch GPU status if exposed by ZimaOS."""
        return await self._get_optional("/v2/zimaos/gpu", force=force)

    async def get_ups_info(self, *, force: bool = False) -> dict[str, Any]:
        """Fetch connected UPS devices and status if exposed."""
        status = await self._get_optional("/v2/zimaos/ups/status", force=force)
        devices = await self._get_optional("/v2/zimaos/ups/devices", force=force)
        if status is None and devices is None:
            return {}
        return {"status": status, "devices": devices}

    async def get_health_services(self, *, force: bool = False) -> Any:
        """Fetch ZimaOS / CasaOS internal daemon service health."""
        return await self._get_optional("/v2/casaos/health/services", force=force)

    async def get_vms(self, *, force: bool = False) -> Any:
        """Fetch ZVM virtual machine domains if available."""
        return await self._get_first_optional(
            ("/v2/virt_management/domain", "/v2/virt_management/domains"),
            force=force,
        )

    async def get_network_interfaces(self, *, force: bool = False) -> list[Any]:
        """Fetch physical/virtual network interfaces reported by ZimaOS v2."""
        res = await self._get_optional("/v2/zimaos/network/interfaces", force=force)
        return _extract_list(res, ("interfaces", "items", "data"))

    async def get_ssh_status(self, *, force: bool = False) -> Any:
        """Fetch ZimaOS Developer Mode SSH status if exposed."""
        return await self._get_optional("/v2/zimaos/ssh", force=force)

    # ------------------------------------------------------------------
    # Storage, Disks, RAID, USB & SMB Getters
    # ------------------------------------------------------------------

    async def get_disks(self, *, force: bool = False) -> list[Any]:
        """Fetch physical disks from v2 local storage or v1 fallback endpoints."""
        res = await self._get_first_optional(
            ("/v2/local_storage/disk", "/v2/local_storage/disks", "/v1/disks"),
            force=force,
        )
        return _extract_list(res, ("disks", "disk", "drive", "drives", "items", "data"))

    async def get_storages(self, *, force: bool = False) -> tuple[list[Any], list[Any], Any]:
        """Fetch storage volumes from v2 local_storage, v1 storage, and mergerfs."""
        v2 = await self._get_optional("/v2/local_storage/storages", params={"all": "true"}, force=force)
        v1 = await self._get_optional("/v1/storage", params={"system": "show"}, force=force)
        merges = await self._get_optional("/v2/local_storage/merge", force=force)
        v2_list = _extract_list(v2, ("storages", "storage", "pools", "volumes", "items", "data"))
        v1_list = _extract_list(v1, ("storages", "storage", "items", "data"))
        return v2_list, v1_list, merges

    async def get_raid(self, *, force: bool = False) -> Any:
        """Fetch software RAID arrays if available."""
        return await self._get_optional("/v2/local_storage/raid", params={"all": "true"}, force=force)

    async def get_usb_info(self, *, force: bool = False) -> dict[str, Any]:
        """Fetch USB storage drives and USB auto-mount setting across v2 and v1 endpoints."""
        usb_raw = await self._get_first_optional(
            ("/v2/local_storage/usb", "/v1/disks/usb"),
            force=force,
        )
        auto_mount = await self._get_optional("/v1/usb/usb-auto-mount", force=force)
        return {
            "disks": _extract_list(usb_raw, ("disks", "usb", "devices", "drives", "items", "data")),
            "auto_mount": auto_mount,
        }

    async def get_smb_info(self, *, force: bool = False) -> dict[str, Any]:
        """Fetch Samba shares and active client connections across v2 and v1 endpoints."""
        shares_raw = await self._get_first_optional(
            ("/v2/samba/shares", "/v1/samba/shares"),
            force=force,
        )
        if shares_raw is None:
            for root_path in ("/media", "/DATA"):
                shares_raw = await self._get_optional(
                    "/v2/share/list",
                    params={"path": root_path},
                    force=force,
                )
                if shares_raw is not None:
                    break
        conns_raw = await self._get_first_optional(
            ("/v2/samba/connections", "/v1/samba/connections"),
            force=force,
        )
        raw_shares = _extract_list(shares_raw, ("shares", "list", "items", "data"))
        shares = [
            s
            for s in raw_shares
            if not isinstance(s, dict)
            or (
                s.get("shared") is not False
                and s.get("is_shared") is not False
                and s.get("is_share") is not False
            )
        ]
        return {
            "shares": shares,
            "connections": _extract_list(conns_raw, ("connections", "clients", "list", "items", "data")),
        }

    # ------------------------------------------------------------------
    # Apps / Docker Compose Getters
    # ------------------------------------------------------------------

    async def get_apps_bundle(self, *, include_slow: bool = True, force: bool = False) -> dict[str, Any]:
        """Fetch app grid, compose map, upgradable apps, and container usage."""
        appgrid = await self._get_optional("/v2/app_management/web/appgrid", force=force)
        compose = await self._get_optional("/v2/app_management/compose", force=force)
        usage = await self._get_optional("/v1/container/usage", force=force)
        upgradable = (
            await self._get_optional("/v2/app_management/apps/upgradable", force=force)
            if include_slow
            else None
        )
        return {
            "appgrid": appgrid if isinstance(appgrid, list) else [],
            "compose": compose if isinstance(compose, dict) else {},
            "usage": usage,
            "upgradable": upgradable if isinstance(upgradable, list) else None,
        }

    # ------------------------------------------------------------------
    # Control Commands
    # ------------------------------------------------------------------

    async def set_compose_app_status(
        self,
        app_id: str,
        action: str,
        app_type: str = "v2app",
    ) -> Any:
        """Start, stop, or restart a compose app or legacy v1 container."""
        action_clean = str(action).strip().lower()
        if action_clean not in ("start", "stop", "restart"):
            raise ValueError(f"Unsupported app action: {action}")

        if str(app_type).lower() in ("v1app", "container"):
            try:
                return await self.request(
                    "PUT",
                    f"/v1/container/{app_id}/state",
                    json_body={"state": action_clean},
                    timeout=30,
                )
            except _HttpStatusError as err:
                raise ZimaOSConnectionError(str(err)) from err

        try:
            return await self.request(
                "PUT",
                f"/v2/app_management/compose/{app_id}/status",
                json_body=action_clean,
                timeout=30,
            )
        except _HttpStatusError as err:
            if err.status == 400:
                try:
                    return await self.request(
                        "PUT",
                        f"/v2/app_management/compose/{app_id}/status",
                        json_body={"status": action_clean},
                        timeout=30,
                    )
                except _HttpStatusError as err2:
                    raise ZimaOSConnectionError(str(err2)) from err2
            if err.status == 404:
                try:
                    return await self.request(
                        "PUT",
                        f"/v1/container/{app_id}/state",
                        json_body={"state": action_clean},
                        timeout=30,
                    )
                except _HttpStatusError as err3:
                    raise ZimaOSConnectionError(str(err3)) from err3
            raise ZimaOSConnectionError(str(err)) from err

    async def update_compose_app(self, app_id: str) -> Any:
        """Pull new container images and update a compose app."""
        try:
            return await self.request(
                "PATCH",
                f"/v2/app_management/compose/{app_id}",
                timeout=60,
            )
        except _HttpStatusError as err:
            raise ZimaOSConnectionError(str(err)) from err

    async def set_usb_auto_mount(self, enabled: bool) -> Any:
        """Enable or disable USB auto-mounting."""
        try:
            return await self.request(
                "PUT",
                "/v1/usb/usb-auto-mount",
                json_body={"state": "on" if enabled else "off"},
                timeout=15,
            )
        except _HttpStatusError as err:
            raise ZimaOSConnectionError(str(err)) from err

    async def set_ssh_status(self, enabled: bool) -> Any:
        """Enable or disable ZimaOS Developer Mode SSH access."""
        target = "enable" if enabled else "disable"
        try:
            return await self.request(
                "PUT",
                "/v2/zimaos/ssh",
                params={"status": target},
                timeout=15,
            )
        except _HttpStatusError as err:
            if err.status in (400, 422):
                try:
                    return await self.request(
                        "PUT",
                        "/v2/zimaos/ssh",
                        json_body={"status": target},
                        timeout=15,
                    )
                except _HttpStatusError as err2:
                    raise ZimaOSConnectionError(str(err2)) from err2
            raise ZimaOSConnectionError(str(err)) from err

    async def reboot(self) -> Any:
        """Trigger a ZimaOS system reboot."""
        try:
            return await self.request("PUT", "/v1/sys/state/restart", timeout=15)
        except _HttpStatusError as err:
            raise ZimaOSConnectionError(str(err)) from err

    async def shutdown(self) -> Any:
        """Trigger a ZimaOS system shutdown."""
        try:
            return await self.request("PUT", "/v1/sys/state/off", timeout=15)
        except _HttpStatusError as err:
            raise ZimaOSConnectionError(str(err)) from err

    async def deep_probe(self) -> dict[str, Any]:
        """Run a read-only sweep of v1 and v2 ZimaOS API endpoints with redaction."""
        base_url = await self.resolve_base_url()
        await self.ensure_authenticated()
        endpoints: tuple[tuple[str, dict[str, Any] | None], ...] = (
            ("/v2/zimaos/device/info", None),
            ("/v2/zimaos/network/interfaces", None),
            ("/v2/zimaos/ssh", None),
            ("/v2/installer/release/current", None),
            ("/v2/installer/release/latest", None),
            ("/v2/installer/status", None),
            ("/v2/installer/web/notice", None),
            ("/v2/local_storage/disk", None),
            ("/v2/local_storage/storages", {"all": "true"}),
            ("/v2/local_storage/raid", {"all": "true"}),
            ("/v2/local_storage/usb", None),
            ("/v2/app_management/web/appgrid", None),
            ("/v2/app_management/apps/upgradable", None),
            ("/v2/app_management/compose", None),
            ("/v2/zimaos/gpu", None),
            ("/v2/zimaos/ups/status", None),
            ("/v2/zimaos/ups/devices", None),
            ("/v2/virt_management/domain", None),
            ("/v2/mod_management/modules", None),
            ("/v2/share/list", {"path": "/media"}),
            ("/v2/samba/shares", None),
            ("/v2/samba/connections", None),
            ("/v1/users/status", None),
            ("/v1/sys/hardware", None),
            ("/v1/sys/utilization", None),
            ("/v1/container/usage", None),
            ("/v1/sys/version", None),
            ("/v1/disks", None),
            ("/v1/disks/usb", None),
            ("/v1/storage", {"system": "show"}),
            ("/v1/usb/usb-auto-mount", None),
            ("/v1/samba/shares", None),
            ("/v1/samba/connections", None),
        )
        results: dict[str, Any] = {}
        for path, params in endpoints:
            try:
                data = await self.request("GET", path, params=params, timeout=8)
                results[path] = {
                    "ok": True,
                    "status": 200,
                    "data": redact_sensitive(data),
                }
            except _HttpStatusError as err:
                results[path] = {
                    "ok": False,
                    "status": err.status,
                    "error": str(err)[:160],
                }
            except ZimaOSConnectionError as err:
                if isinstance(err, ZimaOSRateLimitError):
                    raise
                results[path] = {
                    "ok": False,
                    "status": None,
                    "error": str(err)[:160],
                }

        return {
            "base_url": base_url,
            "probed_at": int(time.time()),
            "results": results,
        }
