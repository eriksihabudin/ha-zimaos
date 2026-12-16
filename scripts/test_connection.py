#!/usr/bin/env python3
"""Standalone CLI tester for ZimaOS / CasaOS local REST API.

Uses only the Python standard library (zero external dependencies).
"""
from __future__ import annotations

import argparse
import json
import ssl
import sys
import urllib.error
import urllib.request
from typing import Any

SENSITIVE_KEYS = {
    "password",
    "token",
    "access_token",
    "refresh_token",
    "authorization",
    "secret",
    "serial",
    "serial_number",
    "mac",
}


def redact(obj: Any) -> Any:
    """Redact sensitive tokens, passwords, serials, and MACs from CLI output."""
    if isinstance(obj, dict):
        return {
            k: ("***REDACTED***" if str(k).lower() in SENSITIVE_KEYS else redact(v))
            for k, v in obj.items()
        }
    if isinstance(obj, list):
        return [redact(x) for x in obj]
    return obj


def _http_json(
    method: str,
    url: str,
    *,
    payload: Any = None,
    headers: dict[str, str] | None = None,
    ctx: ssl.SSLContext | None = None,
    timeout: int = 8,
) -> tuple[int, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req_headers = {"Accept": "application/json"}
    if payload is not None:
        req_headers["Content-Type"] = "application/json"
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                return resp.status, json.loads(raw)
            except json.JSONDecodeError:
                return resp.status, raw
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        try:
            return err.code, json.loads(raw)
        except json.JSONDecodeError:
            return err.code, raw


def main() -> int:
    parser = argparse.ArgumentParser(description="Test ZimaOS local REST API connectivity")
    parser.add_argument("--host", required=True, help="ZimaOS IP or hostname (e.g. 192.168.1.100)")
    parser.add_argument("--port", type=int, default=80, help="HTTP/HTTPS port (default: 80)")
    parser.add_argument("--username", default="admin", help="ZimaOS username (default: admin)")
    parser.add_argument("--password", required=True, help="ZimaOS password")
    parser.add_argument("--verify-ssl", action="store_true", help="Verify TLS certificates")
    args = parser.parse_args()

    ctx = None if args.verify_ssl else ssl._create_unverified_context()
    host = args.host.strip().rstrip("/")
    if host.startswith(("http://", "https://")):
        candidates = [host]
    elif args.port == 443:
        candidates = [f"https://{host}", f"http://{host}:443"]
    elif args.port == 80:
        candidates = [f"http://{host}", f"https://{host}:80"]
    else:
        candidates = [f"http://{host}:{args.port}", f"https://{host}:{args.port}"]

    base_url = None
    for cand in candidates:
        for probe in ("/v1/users/status", "/ping"):
            try:
                status, _ = _http_json("GET", f"{cand}{probe}", ctx=ctx, timeout=5)
                if status < 500:
                    base_url = cand
                    break
            except Exception:
                continue
        if base_url:
            break

    if not base_url:
        print(f"Error: Cannot reach ZimaOS at {candidates}", file=sys.stderr)
        return 1

    print(f"Resolved ZimaOS base URL: {base_url}")
    status, login_body = _http_json(
        "POST",
        f"{base_url}/v1/users/login",
        payload={"username": args.username, "password": args.password},
        ctx=ctx,
    )
    if status >= 400 or not isinstance(login_body, dict):
        print(f"Login failed (HTTP {status}): {login_body}", file=sys.stderr)
        return 1

    data = login_body.get("data") or {}
    token_obj = data.get("token") if isinstance(data.get("token"), dict) else data
    token = token_obj.get("access_token")
    if not token:
        print(f"Login failed (missing access_token): {redact(login_body)}", file=sys.stderr)
        return 1

    print("Login succeeded! Probing endpoints...\n")
    headers = {"Authorization": str(token)}
    probes = [
        "/v1/sys/version",
        "/v1/sys/hardware",
        "/v1/sys/utilization",
        "/v1/disks",
        "/v1/disks/usb",
        "/v1/storage?system=show",
        "/v1/usb/usb-auto-mount",
        "/v1/samba/shares",
        "/v2/zimaos/device/info",
        "/v2/installer/release/current",
        "/v2/installer/release/latest",
        "/v2/ota/release/current",
        "/v2/ota/release/latest",
        "/v2/local_storage/disk",
        "/v2/local_storage/storages?all=true",
        "/v2/local_storage/raid?all=true",
        "/v2/app_management/web/appgrid",
        "/v2/app_management/apps/upgradable",
        "/v2/zimaos/gpu",
        "/v2/zimaos/ups/status",
        "/v2/virt_management/domain",
    ]
    summary: dict[str, Any] = {}
    for path in probes:
        try:
            st, body = _http_json("GET", f"{base_url}{path}", headers=headers, ctx=ctx)
            summary[path] = {"status": st, "body": redact(body)}
            print(f"[{st}] {path}")
        except Exception as err:
            summary[path] = {"status": None, "error": str(err)}
            print(f"[ERR] {path}: {err}")

    print("\n--- Redacted Probe Output ---")
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
