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
    _summarize_probe_value,
    compute_cpu_power_watts,
    compute_network_rates,
    extract_clean_host,
    extract_localized_title,
    extract_primary_mac,
    normalize_apps,
    normalize_disks,
    normalize_gpu,
    normalize_mac,
    normalize_raids,
    normalize_ssh_status,
    normalize_storages,
    normalize_ups,
    normalize_utilization,
    sanitize_hardware_model,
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

    async def get_network_interfaces(self) -> list[Any]:
        return [
            {"name": "", "mac": "11:22:33:44:55:66"},
            {"name": "docker0", "mac": "02:42:ac:11:00:01", "ip": "172.17.0.1"},
            {"name": "enp2s0", "mac": "10:20:30:40:50:60", "ip": "192.168.1.100", "negotiated_speed": 1000},
        ]

    async def get_ssh_status(self) -> Any:
        return {"status": "enable"}

    async def set_ssh_status(self, enabled: bool) -> None:
        self.calls.append(f"ssh:{enabled}")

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

    async def test_v103_sanitization_empty_200_guards_and_deep_probe_filter(self) -> None:
        # Hardware model shell stderr & OEM placeholder filtering
        self.assertEqual(
            sanitize_hardware_model("cat: /proc/device-tree/model: No such file or directory\n"),
            "",
        )
        self.assertEqual(sanitize_hardware_model("To Be Filled By O.E.M."), "")
        self.assertEqual(sanitize_hardware_model("ZimaCube Pro\n"), "ZimaCube Pro")

        # Empty/disconnected 200 OK GPU & UPS responses must return None
        for empty_gpu in ([], {}, {"gpus": []}, {"devices": []}, {"count": 0}, {"gpuCount": 0, "name": "none"}):
            self.assertIsNone(normalize_gpu(empty_gpu))
        real_gpu = normalize_gpu({"name": "Intel iGPU", "utilization": 0})
        self.assertIsNotNone(real_gpu)
        assert real_gpu is not None
        self.assertEqual(real_gpu["name"], "Intel iGPU")
        self.assertEqual(real_gpu["usage_pct"], 0.0)

        for empty_ups in (
            {"status": {"connected": False}, "devices": []},
            {"status": {"status": "disconnected"}, "devices": []},
            {"status": {}, "devices": {"devices": []}},
        ):
            self.assertIsNone(normalize_ups(empty_ups))
        real_ups = normalize_ups({"status": {"status": "OL", "battery_charge": 100}, "devices": [{"name": "CyberPower"}]})
        self.assertIsNotNone(real_ups)
        assert real_ups is not None
        self.assertTrue(real_ups["online"])
        self.assertEqual(real_ups["battery_pct"], 100.0)

        # sys_usb empty dict normalizes cleanly to []
        norm_usb = normalize_utilization({"cpu": {"percent": 5.0, "num": 4}, "mem": {"usedPercent": 20.0}, "sys_usb": {}})
        self.assertEqual(norm_usb["sys_usb"], [])

        # Nested storage disk fallback + phantom 0-byte volume skipping
        vols, _ = normalize_storages(
            [{"name": "Phantom", "mount_point": "/mnt/empty", "total_size": 0}],
            None,
            sys_disk={"size": 100 * 1024**3, "used": 20 * 1024**3, "avail": 80 * 1024**3, "health": True},
        )
        self.assertEqual(len(vols), 1)
        self.assertEqual(vols[0]["mount_point"], "/")

        # Coordinator handles x86 stderr drive_model, enriches CPU model, normalizes v prefix & deep probe filter
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100"})
        client = _StubClient()

        async def util_minimal() -> dict[str, Any]:
            return {
                "cpu": {"percent": 5.5, "num": 0, "model": "intel", "temperature": 48},
                "mem": {"total": 8 * 1024**3, "used": 2 * 1024**3, "available": 6 * 1024**3, "usedPercent": 25.0},
                "net": [{"name": "eth0", "bytesRecv": 1000, "bytesSent": 500, "state": "up", "time": 100}],
                "sys_disk": {"size": 200 * 1024**3, "used": 50 * 1024**3, "avail": 150 * 1024**3, "health": True},
                "sys_usb": {},
            }

        async def hw_stderr() -> dict[str, Any]:
            return {"arch": "amd64", "drive_model": "cat: /proc/device-tree/model: No such file or directory\n"}

        async def dev_x86() -> dict[str, Any]:
            return {"cpu": {"model": "Intel Core N100", "cores": 4}, "os_version": "v1.4.2"}

        async def ota_same_ver() -> dict[str, Any]:
            return {"current": {"version": "1.4.2"}, "latest": {"version": "v1.4.2"}, "notice": "no-update"}

        async def storages_with_disks() -> tuple[list[Any], list[Any], Any]:
            return (
                [
                    {
                        "name": "ZimaOS-HD",
                        "mount_point": "/DATA",
                        "total_size": 500 * 1024**3,
                        "used_size": 100 * 1024**3,
                        "free_size": 400 * 1024**3,
                        "disks": [{"path": "/dev/nvme0n1", "model": "NVMe SSD", "size": 500 * 1024**3}],
                    }
                ],
                [],
                None,
            )

        async def empty_disks() -> list[Any]:
            return []

        async def probe_mixed() -> dict[str, Any]:
            return {
                "base_url": "http://192.168.1.100",
                "results": {
                    "/v1/sys/version": {"ok": False, "status": 404, "error": "Not Found"},
                    "/v2/zimaos/device/info": {
                        "ok": True,
                        "status": 200,
                        "data": {"os_version": "1.4.2", "token": "secret", "items": [1, 2, 3, 4, 5]},
                    },
                },
            }

        client.get_utilization = util_minimal  # type: ignore[method-assign]
        client.get_hardware_info = hw_stderr  # type: ignore[method-assign]
        client.get_device_info = dev_x86  # type: ignore[method-assign]
        client.get_ota_info = ota_same_ver  # type: ignore[method-assign]
        client.get_storages = storages_with_disks  # type: ignore[method-assign]
        client.get_disks = empty_disks  # type: ignore[method-assign]
        client.deep_probe = probe_mixed  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        d = await coord._async_update_data()
        self.assertEqual(d["system"]["model"], "ZimaOS NAS")
        self.assertEqual(d["cpu"]["model"], "Intel Core N100")
        self.assertEqual(d["cpu"]["cores"], 4)
        self.assertFalse(d["system"]["update_available"])
        self.assertEqual(d["system"]["os_version"], "1.4.2")
        self.assertEqual(len(d["storage"]["disks"]), 1)
        self.assertEqual(d["storage"]["disks"][0]["name"], "nvme0n1")

        pn.notifications.clear()
        await coord.async_deep_probe(hass)
        msg = pn.notifications[0]["message"]
        json_block = msg.split("```json\n", 1)[1].split("\n```", 1)[0]
        self.assertNotIn("/v1/sys/version", json_block)
        self.assertIn("/v2/zimaos/device/info", json_block)
        self.assertIn("... (+2 more)", json_block)
        self.assertIn("***REDACTED***", json_block)

    async def test_v2_storages_extensions_nvme_smart_and_device_hardware_specs(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100"})
        client = _StubClient()

        async def util_ok() -> dict[str, Any]:
            return {
                "cpu": {"percent": 8.0, "num": 6, "model": "intel", "temperature": 45},
                "mem": {
                    "total": 16 * 1024**3,
                    "used": 4 * 1024**3,
                    "available": 12 * 1024**3,
                    "usedPercent": 25.0,
                },
                "net": [{"name": "eth0", "bytesRecv": 2000, "bytesSent": 1000, "state": "up", "time": 200}],
                "sys_disk": {"size": 500 * 1024**3, "used": 120 * 1024**3, "avail": 380 * 1024**3, "health": True},
                "sys_usb": {},
            }

        async def storages_extensions() -> tuple[list[Any], list[Any], Any]:
            return (
                [
                    {
                        "name": "ZimaOS-HD",
                        "path": "/media/ZimaOS-HD",
                        "type": "SYSTEM",
                        "extensions": {"health": True, "size": 500 * 1024**3, "used": 125 * 1024**3},
                    },
                    {
                        "name": "Data-HDD",
                        "path": "/media/Data-HDD",
                        "type": "HDD",
                        "extensions": {"health": True, "size": 2000 * 1024**3, "used": 0},
                    },
                ],
                [],
                None,
            )

        async def disks_nvme_and_hdd() -> list[Any]:
            return [
                {
                    "name": "nvme0n1",
                    "path": "/dev/nvme0n1",
                    "model": "System",
                    "vendor": "Crucial",
                    "disk_type": "SSD",
                    "disk_interface": "NVMe M.2",
                    "fs_type": "Mixed",
                    "size": 500 * 1024**3,
                    "temperature": 42,
                    "health": True,
                    "power_on_hours": 1200,
                    "percentage_used": 2,
                },
                {
                    "name": "sda",
                    "path": "/dev/sda",
                    "model": "IronWolf 2TB",
                    "vendor": "SEAGATE",
                    "disk_type": "HDD",
                    "fs_type": "BTRFS",
                    "size": 2000 * 1024**3,
                    "temperature": 35,
                    "health": True,
                    "power_on_hours": 3400,
                    "percentage_used": 0,
                },
            ]

        async def dev_full() -> dict[str, Any]:
            return {
                "arch": "amd64",
                "device_model": "Nova-X1",
                "device_name": "ZimaOS",
                "os_version": "v1.8.1",
                "cpu": {"cores": 6, "threads": 12, "frequency": "4.40", "model": "Intel Core i5-12400"},
                "memory": {"type": "DDR5", "frequency": "4800 MT/s", "slots_used": "2"},
                "gpu": ["Intel UHD 730"],
            }

        async def ota_polar() -> dict[str, Any]:
            return {"current": {"version": "1.8.1", "code": "Polaris"}, "latest": {"version": "1.8.1"}}

        async def empty_gpu() -> list[Any]:
            return []

        client.get_utilization = util_ok  # type: ignore[method-assign]
        client.get_storages = storages_extensions  # type: ignore[method-assign]
        client.get_disks = disks_nvme_and_hdd  # type: ignore[method-assign]
        client.get_device_info = dev_full  # type: ignore[method-assign]
        client.get_ota_info = ota_polar  # type: ignore[method-assign]
        client.get_gpu_info = empty_gpu  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        d = await coord._async_update_data()

        vols = d["storage"]["volumes"]
        self.assertEqual(len(vols), 2)
        self.assertEqual(vols[0]["name"], "ZimaOS-HD")
        self.assertEqual(vols[0]["used_gb"], 125.0)
        self.assertEqual(vols[1]["name"], "Data-HDD")
        self.assertEqual(vols[1]["used_pct"], 0.0)
        self.assertEqual(vols[1]["free_gb"], 2000.0)
        self.assertEqual(d["storage"]["summary"]["total_gb"], 2500.0)
        self.assertEqual(d["storage"]["summary"]["used_gb"], 125.0)
        self.assertEqual(d["storage"]["summary"]["used_pct"], 5.0)

        nvme = d["storage"]["disks"][0]
        self.assertEqual(nvme["disk_type"], "NVME")
        self.assertEqual(nvme["model"], "Crucial NVMe M.2")
        self.assertEqual(nvme["vendor"], "Crucial")
        self.assertEqual(nvme["power_on_hours"], 1200)
        self.assertEqual(nvme["percentage_used"], 2)

        self.assertEqual(d["cpu"]["threads"], 12)
        self.assertEqual(d["cpu"]["frequency_ghz"], "4.40")
        self.assertEqual(d["memory"]["type"], "DDR5")
        self.assertEqual(d["memory"]["frequency"], "4800 MT/s")
        self.assertEqual(d["memory"]["slots_used"], 2)
        self.assertEqual(d["system"]["os_codename"], "Polaris")
        self.assertEqual(d["system"]["gpu_models"], ["Intel UHD 730"])
        self.assertIsNone(d["gpu"])

    async def test_v221_custom_title_serial_fallback_probe_compaction_and_usb_interface(self) -> None:
        self.assertEqual(
            extract_localized_title({"custom": "My Custom App", "en_US": "DefaultApp"}),
            "My Custom App",
        )
        self.assertEqual(
            extract_localized_title('{custom:"Pinned Tool", en_US:"Default Tool"}'),
            "Pinned Tool",
        )

        # Generic, all-zero, or redacted serial numbers must fall back to unique path/name IDs
        disks = normalize_disks(
            [
                {"name": "nvme0n1", "path": "/dev/nvme0n1", "serial": "***REDACTED***", "size": 500 * 1024**3},
                {"name": "sda", "path": "/dev/sda", "serial": "unknown", "size": 2000 * 1024**3},
                {"name": "sdb", "path": "/dev/sdb", "serial": "00000000", "size": 1000 * 1024**3},
                {"name": "sdc", "path": "/dev/sdc", "serial": "ZM-ABC-123", "size": 1000 * 1024**3},
            ]
        )
        self.assertEqual(disks[0]["id"], "dev_nvme0n1")
        self.assertEqual(disks[1]["id"], "dev_sda")
        self.assertEqual(disks[2]["id"], "dev_sdb")
        self.assertEqual(disks[3]["id"], "zm_abc_123")

        # _summarize_probe_value preserves all top-level endpoints while compacting large locale dicts
        raw_probe = {f"/v2/ep/{i}": {"title": {f"lang_{k}": f"Val {k}" for k in range(20)}} for i in range(22)}
        summarized = _summarize_probe_value(raw_probe)
        self.assertEqual(len(summarized), 22)
        sample_titles = summarized["/v2/ep/0"]["title"]
        self.assertEqual(sample_titles["_more_keys"], "+12 keys")
        self.assertEqual(len(sample_titles), 9)  # 8 keys + _more_keys

        # Derive USB drives from physical disks when USB endpoint returns []
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100"})
        client = _StubClient()

        async def disks_with_usb() -> list[Any]:
            return [
                {"name": "nvme0n1", "path": "/dev/nvme0n1", "disk_interface": "NVMe M.2", "size": 500 * 1024**3},
                {"name": "sdb", "path": "/dev/sdb", "disk_interface": "USB 3.0", "model": "Passport USB", "size": 1000 * 1024**3},
            ]

        client.get_disks = disks_with_usb  # type: ignore[method-assign]
        coord = ZimaOSCoordinator(hass, entry, client)
        d = await coord._async_update_data()
        self.assertEqual(len(d["usb"]["disks"]), 1)
        self.assertEqual(d["usb"]["disks"][0]["name"], "sdb")

    async def test_v230_cpu_power_delta_mac_normalization_and_parallel_release_note(self) -> None:
        # Direct numeric watts
        self.assertEqual(compute_cpu_power_watts(18.44, None, 100.0), (18.4, None))

        # RAPL microjoule counter delta: +125,000,000 uJ over 10s = 12.5 W
        w1, s1 = compute_cpu_power_watts({"timestamp": "1000", "value": "500000000"}, None, 100.0)
        self.assertIsNone(w1)
        self.assertEqual(s1, (1000.0, 500_000_000.0))

        w2, s2 = compute_cpu_power_watts({"timestamp": "1010", "value": "625000000"}, s1, 110.0)
        self.assertEqual(w2, 12.5)
        self.assertEqual(s2, (1010.0, 625_000_000.0))

        # Counter wraparound resets cleanly
        w3, _ = compute_cpu_power_watts({"timestamp": "1020", "value": "1000"}, s2, 120.0)
        self.assertIsNone(w3)

        # MAC address normalization & validation
        self.assertEqual(normalize_mac("aa-bb-cc-dd-ee-ff"), "AA:BB:CC:DD:EE:FF")
        self.assertEqual(normalize_mac("001122334455"), "00:11:22:33:44:55")
        self.assertEqual(normalize_mac(""), "")
        with self.assertRaises(ValueError):
            normalize_mac("not-a-valid-mac")

        # Coordinator parallel polling computes RAPL power across two polls and preserves OTA release_note
        hass = HomeAssistant()
        entry = ConfigEntry(data={"host": "192.168.1.100", "mac_address": "aa:bb:cc:dd:ee:ff"})
        client = _StubClient()
        poll_idx = 0

        async def util_rapl() -> dict[str, Any]:
            nonlocal poll_idx
            poll_idx += 1
            return {
                "cpu": {
                    "percent": 15.0,
                    "num": 4,
                    "model": "intel",
                    "power": {
                        "timestamp": str(2000 + poll_idx * 10),
                        "value": str(1_000_000_000 + poll_idx * 140_000_000),
                    },
                },
                "mem": {"total": 8 * 1024**3, "used": 2 * 1024**3, "available": 6 * 1024**3, "usedPercent": 25.0},
                "net": [{"name": "eth0", "bytesRecv": 1000, "bytesSent": 500, "state": "up", "time": 2000 + poll_idx * 10}],
            }

        async def ota_notes() -> dict[str, Any]:
            return {
                "current": {"version": "1.8.1", "code": "Polaris"},
                "latest": {"version": "1.8.2", "has_update": True, "release_note": "## [1.8.2]\n- Improved reliability"},
            }

        client.get_utilization = util_rapl  # type: ignore[method-assign]
        client.get_ota_info = ota_notes  # type: ignore[method-assign]
        coord = ZimaOSCoordinator(hass, entry, client)

        d1 = await coord._async_update_data()
        self.assertIsNone(d1["cpu"]["power_watts"])
        self.assertEqual(d1["system"]["release_note"], "## [1.8.2]\n- Improved reliability")
        self.assertEqual(coord.wol_mac, "AA:BB:CC:DD:EE:FF")

        d2 = await coord._async_update_data()
        self.assertEqual(d2["cpu"]["power_watts"], 14.0)

    async def test_v260_extract_primary_mac_ssh_normalization_and_controls(self) -> None:
        self.assertEqual(extract_clean_host("http://192.168.1.100:8080/path"), "192.168.1.100")
        self.assertEqual(extract_clean_host("192.168.1.100:100"), "192.168.1.100")
        self.assertEqual(extract_clean_host("[fe80::1]:8080"), "fe80::1")

        ifaces = [
            {"name": "", "mac": "aa:bb:cc:dd:ee:01"},
            {"name": "lo", "mac": "00:00:00:00:00:00", "ip": "127.0.0.1"},
            {"name": "docker0", "mac": "02:42:aa:bb:cc:dd", "ip": "172.17.0.1"},
            {"name": "veth123", "mac": "aa:bb:cc:dd:ee:02"},
            {"name": "zt0", "connect_type": "Virtual Network (Remote)", "mac": "aa:bb:cc:dd:ee:03", "ip": "192.168.1.100"},
            {"name": "eth9", "mac": "01:00:5e:00:00:01"},  # multicast rejected
            {"name": "enp1s0", "mac": "00:11:22:33:44:55", "ip": "192.168.1.50/24", "negotiated_speed": 1000},
            {"name": "enp2s0", "mac": "10:20:30:40:50:60", "ip": "192.168.1.100/24", "negotiated_speed": 1000},
        ]
        self.assertEqual(
            extract_primary_mac(ifaces, host_ip="http://192.168.1.100:80"),
            ("10:20:30:40:50:60", "enp2s0"),
        )
        self.assertEqual(extract_primary_mac([], host_ip="192.168.1.100"), ("", ""))

        for raw, expected in (
            (True, True),
            (False, False),
            (1, True),
            (0, False),
            ("enable", True),
            ("enabled", True),
            ("on", True),
            ("disable", False),
            ("disabled", False),
            ("off", False),
            ({"status": "enable"}, True),
            ({"enabled": False}, False),
            ({"data": {"state": "active"}}, True),
            (None, None),
            ("mystery", None),
        ):
            self.assertEqual(normalize_ssh_status(raw), expected)

        # Auto-discovered MAC used when manual MAC is absent
        hass = HomeAssistant()
        entry_auto = ConfigEntry(data={"host": "192.168.1.100", "username": "admin"})
        client = _StubClient()
        coord = ZimaOSCoordinator(hass, entry_auto, client)
        data = await coord._async_update_data()
        self.assertEqual(coord.wol_mac, "10:20:30:40:50:60")
        self.assertEqual(coord.wol_mac_source, "auto_detected")
        self.assertEqual(coord.wol_interface_name, "enp2s0")
        self.assertTrue(data["ssh"]["enabled"])
        self.assertEqual(data["ssh"]["ssh_command"], "ssh admin@192.168.1.100")
        self.assertEqual(data["ssh"]["web_terminal_url"], "http://192.168.1.100:7681")
        self.assertTrue(data["wol"]["configured"])
        self.assertEqual(data["wol"]["mac_source"], "auto_detected")

        await coord.async_set_ssh(False)
        self.assertIn("ssh:False", client.calls)

        # Manual MAC overrides auto-detected MAC
        entry_manual = ConfigEntry(data={"host": "192.168.1.100", "mac_address": "aa:bb:cc:dd:ee:ff"})
        coord_manual = ZimaOSCoordinator(hass, entry_manual, client)
        await coord_manual._async_update_data()
        self.assertEqual(coord_manual.wol_mac, "AA:BB:CC:DD:EE:FF")
        self.assertEqual(coord_manual.wol_mac_source, "configured")


if __name__ == "__main__":
    unittest.main()
