"""Diagnostics support for ZimaOS."""
from __future__ import annotations

from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import CONF_DETECTED_MAC, CONF_MAC_ADDRESS, CONF_PASSWORD, CONF_USERNAME

TO_REDACT = {
    CONF_PASSWORD,
    CONF_USERNAME,
    CONF_MAC_ADDRESS,
    CONF_DETECTED_MAC,
    "password",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "authorization",
    "cookie",
    "serial",
    "serial_number",
    "device_code",
    "uuid",
    "machine_id",
    "hash",
    "mac",
    "mac_address",
    "detected_mac",
    "ssh_user",
    "ssh_command",
}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ConfigEntry
) -> dict[str, Any]:
    """Return diagnostics for a config entry with sensitive fields redacted."""
    coordinator = getattr(entry, "runtime_data", None)
    data = coordinator.data if coordinator else {}
    return {
        "entry": async_redact_data(dict(entry.data), TO_REDACT),
        "options": async_redact_data(dict(entry.options), TO_REDACT),
        "zimaos_data": async_redact_data(data, TO_REDACT),
    }
