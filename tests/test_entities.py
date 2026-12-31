"""Unit tests for ZimaOS entities, services, config flow, and diagnostics."""
from __future__ import annotations

import unittest
from typing import Any

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from homeassistant.config_entries import ConfigEntry  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402

from custom_components.zimaos import (  # noqa: E402
    async_setup,
    async_setup_entry,
    async_unload_entry,
    binary_sensor,
    button,
    config_flow,
    coordinator as coord_mod,
    diagnostics,
    sensor,
    switch,
    update,
)
from custom_components.zimaos.const import DOMAIN  # noqa: E402
from custom_components.zimaos.coordinator import ZimaOSCoordinator  # noqa: E402
from tests.test_coordinator import _StubClient  # noqa: E402


class TestZimaOSEntitiesAndFlow(unittest.IsolatedAsyncioTestCase):
    async def test_platforms_and_dynamic_entity_discovery(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="zima_e1",
            domain=DOMAIN,
            data={"host": "192.168.1.100", "username": "admin", "password": "secret"},
        )
        client = _StubClient()
        coord = ZimaOSCoordinator(hass, entry, client)
        await coord.async_config_entry_first_refresh()
        entry.runtime_data = coord

        sensors: list[Any] = []
        bins: list[Any] = []
        switches: list[Any] = []
        buttons: list[Any] = []
        await sensor.async_setup_entry(hass, entry, lambda items: sensors.extend(items))
        await binary_sensor.async_setup_entry(hass, entry, lambda items: bins.extend(items))
        await switch.async_setup_entry(hass, entry, lambda items: switches.extend(items))
        await button.async_setup_entry(hass, entry, lambda items: buttons.extend(items))

        from homeassistant.components.sensor import SensorStateClass

        by_uid = {e._attr_unique_id: e for e in (*sensors, *bins, *switches, *buttons)}
        self.assertIn("zima_e1_cpu_usage", by_uid)
        self.assertIn("zima_e1_cpu_temperature", by_uid)
        self.assertIn("zima_e1_gpu_usage", by_uid)
        self.assertIn("zima_e1_ups_battery", by_uid)
        self.assertIn("zima_e1_vms_running", by_uid)
        self.assertIn("zima_e1_raid_dev_md0", by_uid)
        self.assertIn("zima_e1_raid_problem", by_uid)
        self.assertIn("zima_e1_app_immich", by_uid)
        self.assertIn("zima_e1_usb_auto_mount", by_uid)
        self.assertIn("zima_e1_shutdown_button", by_uid)

        for net_uid in ("zima_e1_net_download", "zima_e1_net_upload"):
            net_ent = by_uid[net_uid]
            self.assertEqual(net_ent._attr_native_unit_of_measurement, "Mb/s")
            self.assertIsNone(getattr(net_ent, "_attr_device_class", None))
            self.assertEqual(net_ent._attr_state_class, SensorStateClass.MEASUREMENT)
            self.assertEqual(net_ent._attr_suggested_display_precision, 2)

        # Verify dynamic discovery of newly installed app on refresh
        client.apps_extra.append(
            {"name": "syncthing", "store_app_id": "syncthing", "title": {"en_us": "Syncthing"}, "status": "running", "app_type": "v2app"}
        )
        await coord.async_request_refresh()
        self.assertTrue(any(s._attr_unique_id == "zima_e1_app_syncthing" for s in switches))

        # Test app switch toggle
        immich_sw = by_uid["zima_e1_app_immich"]
        self.assertTrue(immich_sw.is_on)
        await immich_sw.async_turn_off()
        self.assertIn("app:immich:stop:v2app", client.calls)

        # Verify diagnostics redacts sensitive credentials
        diag = await diagnostics.async_get_config_entry_diagnostics(hass, entry)
        self.assertEqual(diag["entry"]["password"], "**REDACTED**")
        self.assertEqual(diag["entry"]["username"], "**REDACTED**")

    async def test_optional_entities_hidden_when_absent(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(entry_id="zima_min", domain=DOMAIN, data={"host": "192.168.1.100"})
        client = _StubClient()

        async def util_no_temp() -> dict[str, Any]:
            return {"cpu": {"percent": 10.0, "num": 2, "temperature": 0}, "mem": {"usedPercent": 30.0}, "net": []}

        async def empty_list(*args: Any, **kwargs: Any) -> list[Any]:
            return []

        async def none_val(*args: Any, **kwargs: Any) -> Any:
            return None

        async def empty_dict(*args: Any, **kwargs: Any) -> dict[str, Any]:
            return {}

        client.get_utilization = util_no_temp  # type: ignore[method-assign]
        client.get_disks = empty_list  # type: ignore[method-assign]
        client.get_raid = none_val  # type: ignore[method-assign]
        client.get_gpu_info = none_val  # type: ignore[method-assign]
        client.get_ups_info = empty_dict  # type: ignore[method-assign]
        client.get_vms = empty_list  # type: ignore[method-assign]
        client.get_smb_info = empty_dict  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        await coord.async_config_entry_first_refresh()
        entry.runtime_data = coord

        sensors: list[Any] = []
        bins: list[Any] = []
        await sensor.async_setup_entry(hass, entry, lambda items: sensors.extend(items))
        await binary_sensor.async_setup_entry(hass, entry, lambda items: bins.extend(items))

        uids = {e._attr_unique_id for e in (*sensors, *bins)}
        self.assertNotIn("zima_min_cpu_temperature", uids)
        self.assertNotIn("zima_min_gpu_usage", uids)
        self.assertNotIn("zima_min_ups_battery", uids)
        self.assertNotIn("zima_min_vms_running", uids)
        self.assertNotIn("zima_min_raid_problem", uids)
        self.assertNotIn("zima_min_smb_shares", uids)

    async def test_no_false_positive_gpu_or_ups_on_empty_200_responses(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(entry_id="zima_empty200", domain=DOMAIN, data={"host": "192.168.1.100"})
        client = _StubClient()

        async def empty_gpu_list(*args: Any, **kwargs: Any) -> list[Any]:
            return []

        async def disconnected_ups(*args: Any, **kwargs: Any) -> dict[str, Any]:
            return {"status": {"connected": False}, "devices": []}

        client.get_gpu_info = empty_gpu_list  # type: ignore[method-assign]
        client.get_ups_info = disconnected_ups  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        await coord.async_config_entry_first_refresh()
        entry.runtime_data = coord

        sensors: list[Any] = []
        bins: list[Any] = []
        await sensor.async_setup_entry(hass, entry, lambda items: sensors.extend(items))
        await binary_sensor.async_setup_entry(hass, entry, lambda items: bins.extend(items))

        uids = {e._attr_unique_id for e in (*sensors, *bins)}
        self.assertNotIn("zima_empty200_gpu_usage", uids)
        self.assertNotIn("zima_empty200_ups_battery", uids)
        self.assertNotIn("zima_empty200_ups_online", uids)

    async def test_setup_services_unload_and_flows(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="zima_svc",
            domain=DOMAIN,
            data={"host": "192.168.1.100", "port": 80, "username": "admin", "password": "pw"},
        )
        hass.config_entries.entries.append(entry)

        orig_client_cls = __import__("custom_components.zimaos", fromlist=["ZimaOSClient"]).ZimaOSClient
        stub_client = _StubClient()

        import custom_components.zimaos as init_mod

        init_mod.ZimaOSClient = lambda **kwargs: stub_client  # type: ignore[assignment]
        try:
            self.assertTrue(await async_setup(hass, {}))
            self.assertTrue(await async_setup_entry(hass, entry))
            self.assertTrue(hass.services.has_service(DOMAIN, "restart_app"))
            await hass.services.async_call(DOMAIN, "restart_app", {"app_id": "immich"})
            self.assertIn("app:immich:restart:v2app", stub_client.calls)

            await hass.services.async_call(DOMAIN, "update_app", {"app_id": "plex"})
            self.assertIn("update:plex", stub_client.calls)

            await hass.services.async_call(DOMAIN, "reboot", {})
            self.assertIn("reboot", stub_client.calls)

            # Last entry unload removes services
            entry.runtime_data = None
            self.assertTrue(await async_unload_entry(hass, entry))
            self.assertFalse(hass.services.has_service(DOMAIN, "restart_app"))
        finally:
            init_mod.ZimaOSClient = orig_client_cls  # type: ignore[assignment]

        # Test ConfigFlow & OptionsFlow
        orig_val = config_flow._validate_connection

        async def fake_val(h: Any, d: dict[str, Any]) -> dict[str, Any]:
            return {"model": "ZimaCube", "hostname": "ZimaNAS", "serial_number": "ZM01", "display_host": d["host"]}

        config_flow._validate_connection = fake_val  # type: ignore[assignment]
        try:
            flow = config_flow.ZimaOSConfigFlow()
            flow.hass = hass
            res = await flow.async_step_user({"host": "192.168.1.100", "port": 80, "username": "admin", "password": "pw"})
            self.assertEqual(res["type"], "create_entry")
            self.assertEqual(res["title"], "ZimaNAS (192.168.1.100)")

            opt_flow = flow.async_get_options_flow(entry)
            opt_flow.config_entry = entry
            opt_res = await opt_flow.async_step_init({"scan_interval": 20, "enable_app_switches": True, "enable_disk_sensors": True})
            self.assertEqual(opt_res["type"], "create_entry")
        finally:
            config_flow._validate_connection = orig_val  # type: ignore[assignment]

    async def test_auto_heal_corrupted_legacy_entry_title_and_device_registry(self) -> None:
        from homeassistant.helpers import device_registry as dr  # noqa: E402
        from custom_components.zimaos.entity import build_zimaos_device_info  # noqa: E402

        hass = HomeAssistant()
        dirty_title = "cat: /proc/device-tree/model: No such file or directory (192.168.1.100)"
        entry = ConfigEntry(
            entry_id="zima_dirty",
            domain=DOMAIN,
            data={"host": "192.168.1.100", "port": 80, "username": "admin", "password": "pw"},
            title=dirty_title,
        )
        hass.config_entries.entries.append(entry)
        reg = dr.async_get(hass)
        dev = reg.async_get_or_create(identifiers={(DOMAIN, "zima_dirty")}, name=dirty_title)

        orig_client_cls = __import__("custom_components.zimaos", fromlist=["ZimaOSClient"]).ZimaOSClient
        stub_client = _StubClient()
        import custom_components.zimaos as init_mod

        init_mod.ZimaOSClient = lambda **kwargs: stub_client  # type: ignore[assignment]
        try:
            self.assertTrue(await async_setup_entry(hass, entry))
            self.assertEqual(entry.title, "ZimaCube Pro (192.168.1.100)")
            self.assertEqual(dev.name, "ZimaCube Pro (192.168.1.100)")

            dev_info = build_zimaos_device_info(entry.runtime_data, entry)
            self.assertEqual(dev_info["name"], "ZimaCube Pro (192.168.1.100)")

            # Direct fallback check even if entry.title somehow remains dirty
            dirty_entry = ConfigEntry(
                entry_id="zima_dirty2",
                domain=DOMAIN,
                data={"host": "192.168.1.100", "port": 80},
                title=dirty_title,
            )
            fallback_info = build_zimaos_device_info(entry.runtime_data, dirty_entry)
            self.assertNotIn("/proc/", str(fallback_info["name"]))
            self.assertEqual(fallback_info["name"], "ZimaCube Pro (192.168.1.100)")

            entry.runtime_data = None
            await async_unload_entry(hass, entry)
        finally:
            init_mod.ZimaOSClient = orig_client_cls  # type: ignore[assignment]

    async def test_v230_update_entities_cpu_power_wol_availability_and_redaction(self) -> None:
        from custom_components.zimaos.entity import build_zimaos_device_info  # noqa: E402

        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="zima_230",
            domain=DOMAIN,
            data={
                "host": "192.168.1.100",
                "username": "admin",
                "password": "secret",
                "mac_address": "aa:bb:cc:dd:ee:ff",
            },
        )
        client = _StubClient()
        sample_idx = 0

        async def util_power() -> dict[str, Any]:
            nonlocal sample_idx
            sample_idx += 1
            return {
                "cpu": {
                    "percent": 18.0,
                    "num": 4,
                    "temperature": 44,
                    "power": {
                        "timestamp": str(1000 + sample_idx * 10),
                        "value": str(sample_idx * 120_000_000),
                    },
                },
                "mem": {"total": 16 * 1024**3, "used": 4 * 1024**3, "available": 12 * 1024**3, "usedPercent": 25.0},
                "net": [{"name": "enp2s0", "bytesRecv": 1000, "bytesSent": 500, "state": "up", "time": 1000 + sample_idx * 10}],
            }

        async def apps_bundle_with_imgs(*, include_slow: bool = True, force: bool = False) -> dict[str, Any]:
            return {
                "appgrid": [
                    {
                        "name": "immich",
                        "store_app_id": "immich",
                        "title": {"en_US": "Immich"},
                        "status": "running",
                        "app_type": "v2app",
                        "image": "ghcr.io/immich-app/immich-server:v1.118.0",
                    },
                    {
                        "name": "plex",
                        "store_app_id": "plex",
                        "title": {"en_US": "Plex"},
                        "status": "exited",
                        "app_type": "v2app",
                        "image": "lscr.io/linuxserver/plex:1.41.0",
                    },
                ],
                "compose": {},
                "usage": [],
                "upgradable": [{"store_app_id": "plex"}] if include_slow else None,
            }

        async def ota_full() -> dict[str, Any]:
            return {
                "current": {"version": "1.8.1", "code": "Polaris"},
                "latest": {"version": "1.8.2", "has_update": True, "release_note": "## [1.8.2]\n- New features"},
            }

        async def dev_sensitive() -> dict[str, Any]:
            return {
                "hostname": "ZimaCube",
                "model": "ZimaCube Pro",
                "serial_number": "SER-999",
                "device_code": "dev-code-secret",
                "uuid": "00000000-0000-0000-0000-000000000099",
                "hash": "secret-hash",
                "os_version": "1.8.1",
            }

        client.get_utilization = util_power  # type: ignore[method-assign]
        client.get_apps_bundle = apps_bundle_with_imgs  # type: ignore[method-assign]
        client.get_ota_info = ota_full  # type: ignore[method-assign]
        client.get_device_info = dev_sensitive  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        await coord.async_config_entry_first_refresh()
        entry.runtime_data = coord

        sensors: list[Any] = []
        switches: list[Any] = []
        buttons: list[Any] = []
        updates: list[Any] = []
        await sensor.async_setup_entry(hass, entry, lambda items: sensors.extend(items))
        await switch.async_setup_entry(hass, entry, lambda items: switches.extend(items))
        await button.async_setup_entry(hass, entry, lambda items: buttons.extend(items))
        await update.async_setup_entry(hass, entry, lambda items: updates.extend(items))

        # Second refresh yields computed CPU power in Watts and discovers CPU Power sensor
        await coord.async_request_refresh()
        all_ents = (*sensors, *switches, *buttons, *updates)
        by_uid = {e._attr_unique_id: e for e in all_ents}

        self.assertIn("zima_230_cpu_power", by_uid)
        self.assertEqual(by_uid["zima_230_cpu_power"].native_value, 12.0)

        # Native Update entities: OS firmware + Docker apps
        os_upd = by_uid["zima_230_os_update_entity"]
        self.assertEqual(os_upd.installed_version, "1.8.1")
        self.assertEqual(os_upd.latest_version, "1.8.2")
        self.assertEqual(os_upd.release_notes(), "## [1.8.2]\n- New features")
        self.assertEqual(await os_upd.async_release_notes(), "## [1.8.2]\n- New features")
        self.assertIn("New features", os_upd.release_summary)

        plex_upd = by_uid["zima_230_app_update_plex"]
        self.assertEqual(plex_upd.installed_version, "1.41.0")
        self.assertEqual(plex_upd.latest_version, "1.41.0+update")
        await plex_upd.async_install(None, False)
        self.assertIn("update:plex", client.calls)
        self.assertFalse(plex_upd.in_progress)

        # Dynamic entities mark unavailable when removed from coordinator data
        immich_sw = by_uid["zima_230_app_immich"]
        vol_sensor = by_uid["zima_230_volume_data"]
        self.assertTrue(immich_sw.available)
        self.assertTrue(vol_sensor.available)
        coord.data["apps"] = []
        coord.data["storage"]["volumes"] = []
        self.assertFalse(immich_sw.available)
        self.assertFalse(plex_upd.available)
        self.assertFalse(vol_sensor.available)

        # Wake-on-LAN button stays available even when coordinator.data is None
        wake_btn = by_uid["zima_230_wake_button"]
        coord.data = None
        self.assertTrue(wake_btn.available)

        sent_wol: list[tuple[str, str]] = []
        orig_wol = coord_mod.send_wol_magic_packet
        coord_mod.send_wol_magic_packet = lambda mac, bcast="255.255.255.255", port=9: sent_wol.append((mac, bcast))
        try:
            await wake_btn.async_press()
            self.assertEqual(sent_wol, [("AA:BB:CC:DD:EE:FF", "255.255.255.255")])

            hass.config_entries.entries.append(entry)
            # Wake service test
            from custom_components.zimaos import _async_register_services  # noqa: E402

            await _async_register_services(hass)
            await hass.services.async_call(DOMAIN, "wake", {"entry_id": "zima_230", "broadcast_address": "192.168.1.255"})
            self.assertEqual(sent_wol[-1], ("AA:BB:CC:DD:EE:FF", "192.168.1.255"))
        finally:
            coord_mod.send_wol_magic_packet = orig_wol

        # DeviceInfo includes MAC connection
        dev_info = build_zimaos_device_info(coord, entry)
        self.assertIn(("mac", "AA:BB:CC:DD:EE:FF"), dev_info["connections"])

        # ConfigFlow / OptionsFlow reject invalid MAC
        flow = config_flow.ZimaOSConfigFlow()
        flow.hass = hass
        bad_res = await flow.async_step_user(
            {"host": "192.168.1.100", "port": 80, "username": "admin", "password": "pw", "mac_address": "bad-mac"}
        )
        self.assertEqual(bad_res["errors"]["mac_address"], "invalid_mac")

        opt_flow = flow.async_get_options_flow(entry)
        opt_flow.config_entry = entry
        bad_opt = await opt_flow.async_step_init({"scan_interval": 15, "enable_app_switches": True, "enable_disk_sensors": True, "mac_address": "123"})
        self.assertEqual(bad_opt["errors"]["mac_address"], "invalid_mac")

        # Diagnostics redacts mac_address & serial_number cleanly
        diag = await diagnostics.async_get_config_entry_diagnostics(hass, entry)
        self.assertEqual(diag["entry"]["mac_address"], "**REDACTED**")
        self.assertEqual(diag["entry"]["password"], "**REDACTED**")

    async def test_v260_ssh_switch_auto_wol_persistence_and_redaction(self) -> None:
        from custom_components.zimaos.const import CONF_DETECTED_MAC  # noqa: E402
        import custom_components.zimaos as init_mod  # noqa: E402

        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="zima_260",
            domain=DOMAIN,
            data={"host": "192.168.1.100", "port": 80, "username": "admin", "password": "secret"},
            options={"mac_address": "aa:bb:cc:dd:ee:ff"},
        )
        hass.config_entries.entries.append(entry)
        stub_client = _StubClient()
        orig_client_cls = init_mod.ZimaOSClient
        init_mod.ZimaOSClient = lambda **kwargs: stub_client  # type: ignore[assignment]
        try:
            self.assertTrue(await async_setup(hass, {}))
            self.assertTrue(await async_setup_entry(hass, entry))
            # Auto-detected MAC persisted cleanly without triggering entry reload
            self.assertEqual(entry.data.get(CONF_DETECTED_MAC), "10:20:30:40:50:60")
            self.assertEqual(hass.config_entries.reloaded, [])

            switches: list[Any] = []
            buttons: list[Any] = []
            await switch.async_setup_entry(hass, entry, lambda items: switches.extend(items))
            await button.async_setup_entry(hass, entry, lambda items: buttons.extend(items))
            by_uid = {e._attr_unique_id: e for e in (*switches, *buttons)}

            # SSH switch created and controllable
            ssh_sw = by_uid["zima_260_ssh_access"]
            self.assertTrue(ssh_sw.is_on)
            self.assertEqual(ssh_sw.extra_state_attributes["entity_role"], "ssh_access")
            self.assertEqual(ssh_sw.extra_state_attributes["ssh_command"], "ssh admin@192.168.1.100")
            self.assertEqual(ssh_sw.extra_state_attributes["web_terminal_url"], "http://192.168.1.100:7681")
            await ssh_sw.async_turn_off()
            self.assertIn("ssh:False", stub_client.calls)
            await ssh_sw.async_turn_on()
            self.assertIn("ssh:True", stub_client.calls)

            # set_ssh service registered and working
            self.assertTrue(hass.services.has_service(DOMAIN, "set_ssh"))
            await hass.services.async_call(DOMAIN, "set_ssh", {"entry_id": "zima_260", "enabled": False})
            self.assertEqual([c for c in stub_client.calls if c.startswith("ssh:")], ["ssh:False", "ssh:True", "ssh:False"])

            # Wake button always present, remains available offline
            wake_btn = by_uid["zima_260_wake_button"]
            self.assertTrue(wake_btn.extra_state_attributes["wol_configured"])
            self.assertEqual(wake_btn.extra_state_attributes["mac_source"], "configured")
            entry.runtime_data.data = None
            self.assertTrue(wake_btn.available)

            # Diagnostics redacts detected_mac, options mac_address, and ssh_user/ssh_command
            entry.runtime_data.data = {
                "ssh": {
                    "enabled": True,
                    "port": 22,
                    "ssh_user": "admin",
                    "ssh_command": "ssh admin@192.168.1.100",
                }
            }
            diag = await diagnostics.async_get_config_entry_diagnostics(hass, entry)
            self.assertEqual(diag["entry"]["detected_mac"], "**REDACTED**")
            self.assertEqual(diag["options"]["mac_address"], "**REDACTED**")
            self.assertEqual(diag["zimaos_data"]["ssh"]["ssh_user"], "**REDACTED**")
            self.assertEqual(diag["zimaos_data"]["ssh"]["ssh_command"], "**REDACTED**")

            entry.runtime_data = None
            self.assertTrue(await async_unload_entry(hass, entry))
            self.assertFalse(hass.services.has_service(DOMAIN, "set_ssh"))
        finally:
            init_mod.ZimaOSClient = orig_client_cls  # type: ignore[assignment]

    async def test_v260_ssh_switch_hidden_and_wake_unavailable_when_absent(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(entry_id="zima_noss", domain=DOMAIN, data={"host": "192.168.1.100"})
        client = _StubClient()

        async def no_ifaces() -> list[Any]:
            return []

        async def no_ssh() -> Any:
            return None

        client.get_network_interfaces = no_ifaces  # type: ignore[method-assign]
        client.get_ssh_status = no_ssh  # type: ignore[method-assign]

        coord = ZimaOSCoordinator(hass, entry, client)
        await coord.async_config_entry_first_refresh()
        entry.runtime_data = coord

        switches: list[Any] = []
        buttons: list[Any] = []
        await switch.async_setup_entry(hass, entry, lambda items: switches.extend(items))
        await button.async_setup_entry(hass, entry, lambda items: buttons.extend(items))
        uids = {e._attr_unique_id for e in (*switches, *buttons)}
        self.assertNotIn("zima_noss_ssh_access", uids)
        self.assertIn("zima_noss_wake_button", uids)
        wake_btn = next(b for b in buttons if b._attr_unique_id == "zima_noss_wake_button")
        self.assertFalse(wake_btn.available)
        self.assertEqual(wake_btn.extra_state_attributes["mac_source"], "none")


if __name__ == "__main__":
    unittest.main()
