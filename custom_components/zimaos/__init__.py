"""ZimaOS integration entry point and Home Assistant services."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv, device_registry as dr
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import ZimaOSClient
from .const import (
    CONF_DETECTED_MAC,
    CONF_HOST,
    CONF_PASSWORD,
    CONF_PORT,
    CONF_USERNAME,
    CONF_VERIFY_SSL,
    DEFAULT_MODEL,
    DEFAULT_PORT,
    DEFAULT_USERNAME,
    DEFAULT_VERIFY_SSL,
    DOMAIN,
    PLATFORMS,
    SERVICE_DEEP_PROBE,
    SERVICE_REBOOT,
    SERVICE_RESTART_APP,
    SERVICE_SET_SSH,
    SERVICE_SHUTDOWN,
    SERVICE_START_APP,
    SERVICE_STOP_APP,
    SERVICE_UPDATE_APP,
    SERVICE_WAKE,
)
from .coordinator import ZimaOSCoordinator, is_corrupted_title, sanitize_hardware_model
from .frontend import (
    async_register_frontend,
    async_register_static_path,
    async_unregister_extra_js,
)

_LOGGER = logging.getLogger(__name__)

_SERVICE_NAMES = (
    SERVICE_START_APP,
    SERVICE_STOP_APP,
    SERVICE_RESTART_APP,
    SERVICE_UPDATE_APP,
    SERVICE_REBOOT,
    SERVICE_SHUTDOWN,
    SERVICE_DEEP_PROBE,
    SERVICE_WAKE,
    SERVICE_SET_SSH,
)


def _pick_coordinator(hass: HomeAssistant, entry_id: str | None = None) -> ZimaOSCoordinator:
    entries = hass.config_entries.async_entries(DOMAIN)
    loaded = [e for e in entries if getattr(e, "runtime_data", None) is not None]
    if not loaded:
        raise HomeAssistantError("No active ZimaOS integration entry found")
    if entry_id:
        for entry in loaded:
            if entry.entry_id == entry_id:
                return entry.runtime_data
        raise HomeAssistantError(f"ZimaOS entry {entry_id} not loaded")
    return loaded[0].runtime_data


async def _async_register_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, SERVICE_START_APP):
        return

    async def handle_start_app(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_start_app(call.data["app_id"])

    async def handle_stop_app(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_stop_app(call.data["app_id"])

    async def handle_restart_app(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_restart_app(call.data["app_id"])

    async def handle_update_app(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_update_app(call.data["app_id"])

    async def handle_reboot(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_reboot()

    async def handle_shutdown(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_shutdown()

    async def handle_deep_probe(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_deep_probe(hass)

    async def handle_wake(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        try:
            await coord.async_wake(call.data.get("mac_address"), call.data.get("broadcast_address"))
        except ValueError as err:
            raise HomeAssistantError(str(err)) from err

    async def handle_set_ssh(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_set_ssh(bool(call.data["enabled"]))

    app_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("app_id"): cv.string,
        }
    )
    entry_schema = vol.Schema({vol.Optional("entry_id"): cv.string})
    wake_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Optional("mac_address"): cv.string,
            vol.Optional("broadcast_address"): cv.string,
        }
    )
    ssh_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("enabled"): cv.boolean,
        }
    )

    hass.services.async_register(DOMAIN, SERVICE_START_APP, handle_start_app, schema=app_schema)
    hass.services.async_register(DOMAIN, SERVICE_STOP_APP, handle_stop_app, schema=app_schema)
    hass.services.async_register(DOMAIN, SERVICE_RESTART_APP, handle_restart_app, schema=app_schema)
    hass.services.async_register(DOMAIN, SERVICE_UPDATE_APP, handle_update_app, schema=app_schema)
    hass.services.async_register(DOMAIN, SERVICE_REBOOT, handle_reboot, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_SHUTDOWN, handle_shutdown, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_DEEP_PROBE, handle_deep_probe, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_WAKE, handle_wake, schema=wake_schema)
    hass.services.async_register(DOMAIN, SERVICE_SET_SSH, handle_set_ssh, schema=ssh_schema)


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    """Set up the ZimaOS component and serve its bundled card static path."""
    await async_register_static_path(hass)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up ZimaOS from a config entry."""
    await async_register_frontend(hass)
    verify_ssl = bool(entry.data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
    session = async_get_clientsession(hass, verify_ssl=verify_ssl)
    client = ZimaOSClient(
        host=entry.data[CONF_HOST],
        port=int(entry.data.get(CONF_PORT, DEFAULT_PORT)),
        username=entry.data.get(CONF_USERNAME, DEFAULT_USERNAME),
        password=entry.data[CONF_PASSWORD],
        session=session,
        verify_ssl=verify_ssl,
    )
    coordinator = ZimaOSCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()

    if is_corrupted_title(entry.title):
        sys_info = (coordinator.data or {}).get("system", {}) if coordinator.data else {}
        clean_label = sanitize_hardware_model(sys_info.get("model")) or DEFAULT_MODEL
        clean_title = f"{clean_label} ({client.display_host})"
        hass.config_entries.async_update_entry(entry, title=clean_title)
        try:
            dev_reg = dr.async_get(hass)
            device = dev_reg.async_get_device(identifiers={(DOMAIN, entry.entry_id)})
            if device is not None and is_corrupted_title(device.name):
                dev_reg.async_update_device(device.id, name=clean_title)
        except Exception:  # pragma: no cover - defensive across HA versions
            pass

    if coordinator._detected_mac and entry.data.get(CONF_DETECTED_MAC) != coordinator._detected_mac:
        hass.config_entries.async_update_entry(
            entry,
            data={**entry.data, CONF_DETECTED_MAC: coordinator._detected_mac},
        )

    entry.runtime_data = coordinator
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await _async_register_services(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a ZimaOS config entry."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        remaining = [
            e
            for e in hass.config_entries.async_entries(DOMAIN)
            if e.entry_id != entry.entry_id and getattr(e, "runtime_data", None) is not None
        ]
        if not remaining:
            async_unregister_extra_js(hass)
            for name in _SERVICE_NAMES:
                if hass.services.has_service(DOMAIN, name):
                    hass.services.async_remove(DOMAIN, name)
    return unload_ok
