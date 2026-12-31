"""Unit tests for ZimaOS REST API client, auth lifecycle, and compose controls."""
from __future__ import annotations

import time
import unittest
from typing import Any

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from custom_components.zimaos.api import (  # noqa: E402
    ZimaOSAuthError,
    ZimaOSClient,
    ZimaOSConnectionError,
    ZimaOSRateLimitError,
    normalize_host_candidates,
    redact_sensitive,
)


class _FakeResponse:
    def __init__(self, body: Any, status: int = 200) -> None:
        self._body = body
        self.status = status

    async def __aenter__(self) -> _FakeResponse:
        return self

    async def __aexit__(self, *args: Any) -> None:
        return None

    async def json(self, content_type: Any = None) -> Any:
        if isinstance(self._body, str):
            raise ValueError("not json")
        return self._body

    async def text(self) -> str:
        return str(self._body)

    async def read(self) -> bytes:
        return str(self._body).encode("utf-8")


class _FakeSession:
    def __init__(self, handler: Any) -> None:
        self.handler = handler
        self.calls: list[dict[str, Any]] = []

    def request(self, method: str, url: str, **kwargs: Any) -> _FakeResponse:
        self.calls.append({"method": method, "url": url, **kwargs})
        return self.handler(method, url, kwargs)


class TestZimaOSApiClient(unittest.IsolatedAsyncioTestCase):
    def test_normalize_host_candidates_and_redaction(self) -> None:
        disp, cands = normalize_host_candidates("192.168.1.100", 80)
        self.assertEqual(disp, "192.168.1.100")
        self.assertEqual(cands, ["http://192.168.1.100", "https://192.168.1.100:80"])

        disp2, cands2 = normalize_host_candidates("nas.local", 8080)
        self.assertEqual(disp2, "nas.local:8080")
        self.assertEqual(cands2, ["http://nas.local:8080", "https://nas.local:8080"])

        disp3, cands3 = normalize_host_candidates("https://zima.lan:8443", 80)
        self.assertEqual(disp3, "zima.lan:8443")
        self.assertEqual(cands3, ["https://zima.lan:8443"])

        redacted = redact_sensitive(
            {
                "password": "secret",
                "access_token": "jwt.1.2",
                "serial_number": "ZM999",
                "device_code": "dev-code-001",
                "uuid": "00000000-0000-0000-0000-000000000001",
                "machine_id": "mid-999",
                "hash": "abc123",
                "nested": [{"mac": "aa:bb:cc:dd:ee:ff", "name": "sda"}],
            }
        )
        self.assertEqual(redacted["password"], "***REDACTED***")
        self.assertEqual(redacted["access_token"], "***REDACTED***")
        self.assertEqual(redacted["serial_number"], "***REDACTED***")
        self.assertEqual(redacted["device_code"], "***REDACTED***")
        self.assertEqual(redacted["uuid"], "***REDACTED***")
        self.assertEqual(redacted["machine_id"], "***REDACTED***")
        self.assertEqual(redacted["hash"], "***REDACTED***")
        self.assertEqual(redacted["nested"][0]["mac"], "***REDACTED***")
        self.assertEqual(redacted["nested"][0]["name"], "sda")

    async def test_login_raw_authorization_header_and_refresh(self) -> None:
        issued = 0

        def handler(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            nonlocal issued
            if url.endswith("/v1/users/status"):
                return _FakeResponse({"success": 200, "data": {"initialized": True}})
            if url.endswith("/v1/users/login"):
                issued += 1
                return _FakeResponse(
                    {
                        "success": 200,
                        "data": {
                            "token": {
                                "access_token": "tok_1",
                                "refresh_token": "ref_1",
                                "expires_at": time.time() + 3600,
                            },
                            "user": {"username": "admin"},
                        },
                    }
                )
            if url.endswith("/v1/users/refresh"):
                return _FakeResponse(
                    {
                        "success": 200,
                        "data": {
                            "access_token": "tok_2",
                            "refresh_token": "ref_2",
                            "expires_at": time.time() + 3600,
                        },
                    }
                )
            if url.endswith("/v1/sys/utilization"):
                auth_hdr = kwargs.get("headers", {}).get("Authorization", "")
                self.assertFalse(auth_hdr.startswith("Bearer "))
                if auth_hdr == "tok_1":
                    return _FakeResponse({"message": "expired"}, status=401)
                return _FakeResponse({"success": 200, "data": {"cpu": {"percent": 12.5}}})
            return _FakeResponse({}, status=404)

        session = _FakeSession(handler)
        client = ZimaOSClient("192.168.1.100", "admin", "pw", session)
        util = await client.get_utilization()
        self.assertEqual(util["cpu"]["percent"], 12.5)
        self.assertEqual(issued, 1)
        # Verify refresh occurred when 401 happened and tok_2 was used raw
        util_calls = [c for c in session.calls if c["url"].endswith("/v1/sys/utilization")]
        self.assertEqual(util_calls[0]["headers"]["Authorization"], "tok_1")
        self.assertEqual(util_calls[1]["headers"]["Authorization"], "tok_2")

    async def test_rate_limit_vs_auth_error(self) -> None:
        def handler_429(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            if url.endswith("/v1/users/status"):
                return _FakeResponse({"success": 200})
            return _FakeResponse({"success": 10006, "message": "too many login requests"}, status=429)

        client_rl = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler_429))
        with self.assertRaises(ZimaOSRateLimitError):
            await client_rl.login()

        def handler_401(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            if url.endswith("/v1/users/status"):
                return _FakeResponse({"success": 200})
            return _FakeResponse({"success": 10003, "message": "wrong password"}, status=400)

        client_auth = ZimaOSClient("http://192.168.1.100", "admin", "bad", _FakeSession(handler_401))
        with self.assertRaises(ZimaOSAuthError):
            await client_auth.login()

    async def test_compose_status_raw_string_and_fallbacks(self) -> None:
        seen_bodies: list[tuple[str, Any]] = []

        def handler(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            if url.endswith("/v1/users/login"):
                return _FakeResponse({"success": 200, "data": {"access_token": "tok", "refresh_token": "ref"}})
            if "/v2/app_management/compose/plex/status" in url:
                seen_bodies.append((url, kwargs.get("json")))
                if kwargs.get("json") == "restart":
                    return _FakeResponse({"message": "ok"})
            if "/v2/app_management/compose/legacy/status" in url:
                seen_bodies.append((url, kwargs.get("json")))
                if kwargs.get("json") == "stop":
                    return _FakeResponse({"message": "expected object"}, status=400)
                return _FakeResponse({"message": "ok"})
            if "/v2/app_management/compose/v1only/status" in url:
                return _FakeResponse({"message": "not found"}, status=404)
            if "/v1/container/v1only/state" in url:
                seen_bodies.append((url, kwargs.get("json")))
                return _FakeResponse({"success": 200})
            return _FakeResponse({}, status=404)

        client = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler))
        await client.set_compose_app_status("plex", "restart")
        await client.set_compose_app_status("legacy", "stop")
        await client.set_compose_app_status("v1only", "start")

        self.assertEqual(seen_bodies[0][1], "restart")
        self.assertEqual(seen_bodies[1][1], "stop")
        self.assertEqual(seen_bodies[2][1], {"status": "stop"})
        self.assertEqual(seen_bodies[3][1], {"state": "start"})

    async def test_optional_endpoint_skip_and_deep_probe(self) -> None:
        hits: dict[str, int] = {}
        seen_params: dict[str, Any] = {}

        def handler(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            hits[path] = hits.get(path, 0) + 1
            seen_params[path] = kwargs.get("params")
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if path == "/v2/zimaos/gpu":
                return _FakeResponse({"message": "not found"}, status=404)
            if path == "/v1/sys/version":
                return _FakeResponse({"success": 200, "data": {"current_version": "1.8.1", "password": "leak"}})
            return _FakeResponse({"success": 200, "data": {}})

        client = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler))
        self.assertIsNone(await client.get_gpu_info())
        self.assertIsNone(await client.get_gpu_info())
        # Second call should be soft-skipped without hitting HTTP
        self.assertEqual(hits.get("/v2/zimaos/gpu"), 1)

        # deep_probe forces fresh checks and redacts sensitive fields
        report = await client.deep_probe()
        self.assertEqual(hits.get("/v2/zimaos/gpu"), 2)
        self.assertEqual(seen_params.get("/v2/share/list"), {"path": "/media"})
        self.assertEqual(report["results"]["/v1/sys/version"]["data"]["password"], "***REDACTED***")

    async def test_v2_installer_ota_and_singular_disk_endpoints_and_fallbacks(self) -> None:
        calls_v2: list[str] = []

        def handler_v2(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            calls_v2.append(path)
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if path == "/v2/installer/release/current":
                return _FakeResponse({"data": {"version": "1.4.2", "release_note": "Initial"}})
            if path == "/v2/installer/release/latest":
                return _FakeResponse({"data": {"version": "1.4.2", "release_note": "Latest"}})
            if path == "/v2/installer/status":
                return _FakeResponse({"data": {"status": "idle"}})
            if path == "/v2/installer/web/notice":
                return _FakeResponse({"data": "no-update"})
            if path == "/v2/local_storage/disk":
                return _FakeResponse({"data": [{"name": "nvme0n1", "path": "/dev/nvme0n1", "size": 500_000_000_000}]})
            return _FakeResponse({}, status=404)

        client_v2 = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler_v2))
        ota = await client_v2.get_ota_info()
        disks = await client_v2.get_disks()
        self.assertEqual(ota["current"]["version"], "1.4.2")
        self.assertEqual(ota["latest"]["version"], "1.4.2")
        self.assertEqual(ota["status"]["status"], "idle")
        self.assertEqual(ota["notice"], "no-update")
        self.assertEqual(len(disks), 1)
        self.assertEqual(disks[0]["name"], "nvme0n1")
        # Ensure /v2/installer/* and /v2/local_storage/disk were hit without falling back
        self.assertNotIn("/v2/ota/release/current", calls_v2)
        self.assertNotIn("/v2/local_storage/disks", calls_v2)
        self.assertNotIn("/v1/disks", calls_v2)

        calls_fb: list[str] = []

        def handler_fb(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            calls_fb.append(path)
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if path == "/v2/ota/release/current":
                return _FakeResponse({"data": {"version": "1.3.0"}})
            if path == "/v2/ota/release/latest":
                return _FakeResponse({"data": {"version": "1.3.1"}})
            if path == "/v1/disks":
                return _FakeResponse({"data": [{"name": "sda", "path": "/dev/sda", "size": 1_000_000_000}]})
            return _FakeResponse({}, status=404)

        client_fb = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler_fb))
        ota_fb = await client_fb.get_ota_info()
        disks_fb = await client_fb.get_disks()
        self.assertEqual(ota_fb["current"]["version"], "1.3.0")
        self.assertEqual(ota_fb["latest"]["version"], "1.3.1")
        self.assertEqual(disks_fb[0]["name"], "sda")
        self.assertLess(calls_fb.index("/v2/local_storage/disk"), calls_fb.index("/v2/local_storage/disks"))
        self.assertLess(calls_fb.index("/v2/local_storage/disks"), calls_fb.index("/v1/disks"))

    async def test_smb_share_400_fallback_and_v2_usb_order(self) -> None:
        calls: list[tuple[str, Any]] = []

        def handler(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            params = kwargs.get("params")
            calls.append((path, params))
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if path == "/v2/share/list" and params == {"path": "/media"}:
                return _FakeResponse(
                    {"detail": "invalid path", "message_code": "files.error.security"},
                    status=400,
                )
            if path == "/v2/share/list" and params == {"path": "/DATA"}:
                return _FakeResponse(
                    {
                        "data": [
                            {"name": "MediaShare", "shared": True},
                            {"name": "PrivateDir", "shared": False},
                            {"name": "Backups", "is_shared": True},
                        ]
                    }
                )
            if path == "/v1/disks/usb":
                return _FakeResponse({"data": [{"name": "sdb", "path": "/dev/sdb", "disk_type": "USB"}]})
            return _FakeResponse({}, status=404)

        client = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler))
        smb = await client.get_smb_info()
        self.assertEqual([s["name"] for s in smb["shares"]], ["MediaShare", "Backups"])
        self.assertEqual(smb["connections"], [])
        self.assertIn(("/v2/share/list", {"path": "/media"}), calls)
        self.assertIn(("/v2/share/list", {"path": "/DATA"}), calls)

        usb = await client.get_usb_info()
        self.assertEqual(len(usb["disks"]), 1)
        self.assertEqual(usb["disks"][0]["name"], "sdb")
        usb_paths = [c[0] for c in calls]
        self.assertLess(usb_paths.index("/v2/local_storage/usb"), usb_paths.index("/v1/disks/usb"))

    async def test_v260_network_interfaces_ssh_status_and_redaction(self) -> None:
        puts: list[tuple[str, Any, Any]] = []

        def handler(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if path == "/v2/zimaos/network/interfaces":
                return _FakeResponse(
                    [
                        {
                            "name": "enp2s0",
                            "ip": "192.168.1.100",
                            "mac": "aa:bb:cc:dd:ee:ff",
                            "negotiated_speed": 1000,
                        }
                    ]
                )
            if method == "GET" and path == "/v2/zimaos/ssh":
                return _FakeResponse({"status": "enable"})
            if method == "PUT" and path == "/v2/zimaos/ssh":
                puts.append((path, kwargs.get("params"), kwargs.get("json")))
                return _FakeResponse({"status": "disable"})
            return _FakeResponse({}, status=404)

        client = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler))
        ifaces = await client.get_network_interfaces()
        self.assertEqual(len(ifaces), 1)
        self.assertEqual(ifaces[0]["name"], "enp2s0")

        self.assertEqual(await client.get_ssh_status(), {"status": "enable"})
        await client.set_ssh_status(True)
        await client.set_ssh_status(False)
        self.assertEqual(puts[0], ("/v2/zimaos/ssh", {"status": "enable"}, None))
        self.assertEqual(puts[1], ("/v2/zimaos/ssh", {"status": "disable"}, None))

        report = await client.deep_probe()
        self.assertIn("/v2/zimaos/network/interfaces", report["results"])
        self.assertIn("/v2/zimaos/ssh", report["results"])
        self.assertEqual(
            report["results"]["/v2/zimaos/network/interfaces"]["data"][0]["mac"],
            "***REDACTED***",
        )

        # Verify HTTP 400 fallback sends JSON body
        fb_puts: list[tuple[Any, Any]] = []

        def handler_fb(method: str, url: str, kwargs: dict[str, Any]) -> _FakeResponse:
            path = url.split("192.168.1.100", 1)[1]
            if path == "/v1/users/login":
                return _FakeResponse({"success": 200, "data": {"access_token": "tok"}})
            if method == "PUT" and path == "/v2/zimaos/ssh":
                fb_puts.append((kwargs.get("params"), kwargs.get("json")))
                if kwargs.get("params") is not None:
                    return _FakeResponse({"message": "bad request"}, status=400)
                return _FakeResponse({"status": "enable"})
            return _FakeResponse({}, status=404)

        client_fb = ZimaOSClient("http://192.168.1.100", "admin", "pw", _FakeSession(handler_fb))
        await client_fb.set_ssh_status(True)
        self.assertEqual(fb_puts[0], ({"status": "enable"}, None))
        self.assertEqual(fb_puts[1], (None, {"status": "enable"}))


if __name__ == "__main__":
    unittest.main()
