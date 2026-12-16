"""Unit tests for ZimaOS coordinator normalization and polling behavior."""
from __future__ import annotations

import json
import unittest
from typing import Any

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from homeassistant.components import persistent_notification as pn  # noqa: E402
from homeassistant.config_entries import ConfigEntry  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402
from homeassistant.exceptions import ConfigEntryAuthFailed  # noqa: E402
from homeassistant.helpers.update_coordinator import UpdateFailed  # noqa: E402

from custom_components.zimaos.api import ZimaOSAuthError, ZimaOSRateLimitError  # noqa: E402
from custom_components.zimaos.const import DOMAIN  # noqa: E402
from custom_components.zimaos.coordinator import (  # noqa: E402
    ZimaOSCoordinator,
    compute_network_rates,
    extract_localized_title,
    normalize_apps,
    normalize_disks,
    normalize_raids,
    normalize_storages,
    normalize_utilization,
)


class _StubClient:
    def __init__(self) -> None:
        self.display_host = "192.168.1.100"
        self.base_url = "http://192.168.1.100"
        self.calls: list[str] = []
        self.net_rx = 1_000_000
        self.net_tx = 500_000
        self.net_ts = 1000
        self.apps_extra: list[dict[str, Any]] = []

    async def get_utilization(self) -> dict[str, Any]:
        self.calls.append("utilization")
        return {
            "cpu": {"percent": 22.5, "num": 8, "temperature": 46, "model": "intel"},
            "mem": {"total": 16 * 1024**3, "used": 6 * 1024**3, "available": 10 * 1024**3, "usedPercent": 37.5},
            "net": [
                {"name": "lo", "bytesRecv": 999999999, "bytesSent": 999999999, "state": "up", "time": self.net_ts},
                {"name": "docker0", "bytesRecv": 8888888, "bytesSent": 8888888, "state": "up", "time": self.net_ts},
                {"name": "enp2s0", "bytesRecv": self.net_rx, "bytesSent": self.net_tx, "state": "up", "time": self.net_ts},
            ],
        }

    async def get_disks(self) -> list[Any]:
        return [
            {"name": "nvme0n1", "path": "/dev/nvme0n1", "model": "WD Black", "size": 1000 * 1024**3, "disk_type": "NVMe", "temperature": 42, "health": "true"},
            {"name": "sda", "path": "/dev/sda", "model": "IronWolf", "size": 4000 * 1024**3, "disk_type": "HDD", "temperature": 37, "health": True},
        ]

    async def get_storages(self) -> tuple[list[Any], list[Any], Any]:
        v2 = [
            {"name": "ZimaOS-HD", "mount_point": "/DATA", "fs_type": "ext4", "total_size": 4000 * 1024**3, "used_size": 1000 * 1024**3, "free_size": 3000 * 1024**3, "is_system": False, "health": True},
        ]
        return v2, [], []

    async def get_raid(self) -> Any:
        return {"arrays": [{"device": "/dev/md0", "level": "raid1", "state": "clean", "size": 4000 * 1024**3, "raid_devices": 2, "active_devices": 2, "devices": [{"name": "sda"}, {"name": "sdb"}]}]}

    async def get_apps_bundle(self, *, include_slow: bool = True, force: bool = False) -> dict[str, Any]:
        grid = [
            {"name": "immich", "store_app_id": "immich", "title": {"en_us": "Immich"}, "status": "running", "app_type": "v2app", "port": "2283"},
            {"name": "plex", "store_app_id": "plex", "title": {"en_us": "Plex"}, "status": "exited", "app_type": "v2app", "port": "32400"},
            *self.apps_extra,
        ]
        return {
            "appgrid": grid,
            "compose": {},
            "usage": [{"name": "immich", "cpu": 3.4, "mem": 512 * 1024**2}],
            "upgradable": [{"store_app_id": "plex"}] if include_slow else None,
        }

    async def get_usb_info(self) -> dict[str, Any]:
        return {"disks": [], "auto_mount": {"state": "on"}}

    async def get_hardware_info(self) -> dict[str, Any]:
        self.calls.append("hardware")
        return {"drive_model": "ZimaCube", "arch": "amd64"}

    async def get_version_info(self) -> dict[str, Any]:
        return {"current_version": "1.8.0"}

    async def get_device_info(self) -> dict[str, Any]:
        return {"hostname": "ZimaCube", "model": "ZimaCube Pro", "firmware_version": "1.8.1", "uptime": 86400}

    async def get_ota_info(self) -> dict[str, Any]:
        return {"current": {"version": "1.8.1"}, "latest": {"version": "1.8.2", "has_update": True}}

    async def get_gpu_info(self) -> Any:
        return {"name": "Intel Arc", "utilization": 15, "temperature": 45}

    async def get_ups_info(self) -> dict[str, Any]:
        return {"status": {"status": "OL", "battery_charge": 98, "load": 20}, "devices": [{"name": "APC"}]}

    async def get_vms(self) -> Any:
        return {"domains": [{"name": "haos", "uuid": "u1", "state": "running", "cpu_cores": 2, "memory_mb": 4096}]}

    async def get_smb_info(self) -> dict[str, Any]:
        return {"shares": [{"name": "Media"}], "connections": []}

    async def get_health_services(self) -> Any:
        return [{"name": "zimaos", "state": "active"}]

    async def set_compose_app_status(self, app_id: str, action: str, app_type: str = "v2app") -> None:
        self.calls.append(f"app:{app_id}:{action}:{app_type}")

    async def update_compose_app(self, app_id: str) -> None:
        self.calls.append(f"update:{app_id}")

    async def set_usb_auto_mount(self, enabled: bool) -> None:
        self.calls.append(f"usb:{enabled}")

    async def reboot(self) -> None:
        self.calls.append("reboot")

    async def shutdown(self) -> None:
        self.calls.append("shutdown")

    async def deep_probe(self) -> dict[str, Any]:
        return {
            "base_url": "http://192.168.1.100",
            "results": {
                "/v1/sys/version": {"ok": True, "status": 200, "data": {"version": "1.8.1", "token": "raw_tok"}},
            },
        }


class TestZimaOSCoordinatorAndHelpers(unittest.IsolatedAsyncioTestCase):
    def test_stringified_utilization_and_network_rate_math(self) -> None:
        raw = {
            "sys_cpu": json.dumps({"model": "amd", "num": 4, "percent": 19.4, "temperature": 0}),
            "sys_mem": json.dumps({"total": 8 * 1024**3, "used": 2 * 1024**3, "available": 6 * 1024**3, "usedPercent": 25.0}),
            "sys_net": json.dumps([
                {"name": "veth123", "bytesRecv": 9000000, "bytesSent": 9000000, "state": "up", "time": 100},
                {"name": "eth0", "bytesRecv": 1000, "bytesSent": 1000, "state": "up", "time": 100},
            ]),
        }
        norm = normalize_utilization(raw)
        self.assertEqual(norm["cpu"]["percent"], 19.4)
        self.assertIsNone(norm["cpu"]["temperature"])
        self.assertEqual(norm["memory"]["used_pct"], 25.0)
        self.assertEqual(norm["memory"]["used_gb"], 2.0)

        d0, u0, _, _, counters, _ = compute_network_rates(norm["net"], None, 100.0)
        self.assertEqual((d0, u0), (0.0, 0.0))

        # 10 seconds later, +12.5 MB RX (= 10 Mbps), +2.5 MB TX (= 2 Mbps) on eth0
        net2 = [
            {"name": "veth123", "bytesRecv": 99999999, "bytesSent": 99999999, "state": "up", "time": 110},
            {"name": "eth0", "bytesRecv": 1000 + 12_500_000, "bytesSent": 1000 + 2_500_000, "state": "up", "time": 110},
        ]
        d1, u1, _, _, _, active = compute_network_rates(net2, counters, 110.0)
        self.assertEqual(d1, 10.0)
        self.assertEqual(u1, 2.0)
        self.assertEqual([i["name"] for i in active], ["eth0"])

    def test_storage_raid_disk_and_app_normalizers(self) -> None:
        self.assertEqual(extract_localized_title('{"en_us":"Nextcloud"}'), "Nextcloud")
        self.assertEqual(extract_localized_title('{en_US:"Syncthing"}'), "Syncthing")

        disks = normalize_disks([
            {"name": "sda", "path": "/dev/sda", "size": 2000 * 1024**3, "health": "false", "temperature": 52, "rota": True, "tran": "sata"}
        ])
        self.assertFalse(disks[0]["healthy"])
        self.assertEqual(disks[0]["disk_type"], "HDD")

        vols, summary = normalize_storages(
            None,
            [{"disk_name": "Data", "children": [{"mount_point": "/DATA", "size": 1000 * 1024**3, "used": 250 * 1024**3, "avail": 750 * 1024**3, "type": "ext4"}]}],
        )
        self.assertEqual(len(vols), 1)
        self.assertEqual(summary["used_pct"], 25.0)

        raids = normalize_raids([{"device": "/dev/md0", "level": "raid5", "state": "degraded, recovering", "sync_progress": 42.5}])
        self.assertFalse(raids[0]["healthy"])
        self.assertEqual(raids[0]["sync_progress"], 42.5)

        apps = normalize_apps(
            {
                "appgrid": [{"name": "jellyfin", "title": {"en_us": "Jellyfin"}, "status": "running", "app_type": "v2app", "port": "8096"}],
                "upgradable": [{"store_app_id": "jellyfin"}],
            },
            "192.168.1.100:80",
        )
        self.assertTrue(apps[0]["update_available"])
        self.assertEqual(apps[0]["web_url"], "http://192.168.1.100:8096")

    async def test_coordinator_polling_slow_cache_and_deep_probe(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100"})
        client = _StubClient()
        coord = ZimaOSCoordinator(hass, entry, client)

        d1 = await coord._async_update_data()
        self.assertEqual(d1["system"]["model"], "ZimaCube Pro")
        self.assertTrue(d1["system"]["update_available"])
        self.assertEqual(d1["apps_running"], 1)
        self.assertEqual(d1["apps_upgradable"], 1)
        self.assertEqual(client.calls.count("hardware"), 1)

        # Second poll skips slow cache but advances network delta
        client.net_rx += 6_250_000
        client.net_tx += 1_250_000
        client.net_ts += 5
        coord.data = d1
        d2 = await coord._async_update_data()
        self.assertEqual(client.calls.count("hardware"), 1)
        self.assertEqual(d2["network"]["download_mbps"], 10.0)
        self.assertEqual(d2["network"]["upload_mbps"], 2.0)
        self.assertEqual(d2["apps_upgradable"], 1)

        pn.notifications.clear()
        await coord.async_deep_probe(hass)
        self.assertEqual(len(pn.notifications), 1)
        self.assertIn("***REDACTED***", pn.notifications[0]["message"])

    async def test_coordinator_error_mapping(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100"})
        client = _StubClient()

        async def fail_auth() -> dict[str, Any]:
            raise ZimaOSAuthError("bad creds")

        client.get_utilization = fail_auth  # type: ignore[method-assign]
        coord = ZimaOSCoordinator(hass, entry, client)
        with self.assertRaises(ConfigEntryAuthFailed):
            await coord._async_update_data()

        async def fail_rate() -> dict[str, Any]:
            raise ZimaOSRateLimitError("slow down")

        client.get_utilization = fail_rate  # type: ignore[method-assign]
        with self.assertRaises(UpdateFailed):
            await coord._async_update_data()


if __name__ == "__main__":
    unittest.main()
