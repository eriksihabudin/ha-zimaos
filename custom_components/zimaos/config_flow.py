"""Config flow, reauth, reconfigure, and options flow for ZimaOS."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import (
    ZimaOSAuthError,
    ZimaOSClient,
    ZimaOSConnectionError,
    ZimaOSRateLimitError,
)
from .const import (
    CONF_DETECTED_MAC,
    CONF_ENABLE_APP_SWITCHES,
    CONF_ENABLE_DISK_SENSORS,
    CONF_HOST,
    CONF_MAC_ADDRESS,
    CONF_PASSWORD,
    CONF_PORT,
    CONF_SCAN_INTERVAL,
    CONF_USERNAME,
    CONF_VERIFY_SSL,
    CONF_WOL_BROADCAST,
    DEFAULT_ENABLE_APP_SWITCHES,
    DEFAULT_ENABLE_DISK_SENSORS,
    DEFAULT_HOST,
    DEFAULT_MODEL,
    DEFAULT_PORT,
    DEFAULT_SCAN_INTERVAL,
    DEFAULT_USERNAME,
    DEFAULT_VERIFY_SSL,
    DEFAULT_WOL_BROADCAST,
    DOMAIN,
    MAX_PORT,
    MAX_SCAN_INTERVAL,
    MIN_PORT,
    MIN_SCAN_INTERVAL,
)
from .coordinator import extract_primary_mac, normalize_mac, sanitize_hardware_model

_LOGGER = logging.getLogger(__name__)


async def _validate_connection(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    """Verify ZimaOS credentials via live login and hardware/device probes."""
    verify_ssl = bool(data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
    session = async_get_clientsession(hass, verify_ssl=verify_ssl)
    client = ZimaOSClient(
        host=data[CONF_HOST],
        port=int(data.get(CONF_PORT, DEFAULT_PORT)),
        username=data.get(CONF_USERNAME, DEFAULT_USERNAME),
        password=data[CONF_PASSWORD],
        session=session,
        verify_ssl=verify_ssl,
    )
    await client.login()
    device = await client.get_device_info()
    hardware = await client.get_hardware_info()
    version = await client.get_version_info()
    try:
        ifaces = await client.get_network_interfaces()
    except Exception:  # noqa: BLE001
        ifaces = []
    detected_mac, _ = extract_primary_mac(
        ifaces,
        host_ip=str(data.get(CONF_HOST) or client.display_host),
    )

    model = (
        sanitize_hardware_model(device.get("model"))
        or sanitize_hardware_model(device.get("device_model"))
        or sanitize_hardware_model(device.get("product_name"))
        or sanitize_hardware_model(device.get("hardware_model"))
        or sanitize_hardware_model(hardware.get("drive_model"))
        or DEFAULT_MODEL
    )
    hostname = str(device.get("hostname") or device.get("device_name") or "").strip()
    serial = str(device.get("serial_number") or "").strip()
    os_ver = str(
        device.get("os_version")
        or device.get("firmware_version")
        or version.get("current_version")
        or ""
    ).strip()

    return {
        "model": model,
        "hostname": hostname,
        "serial_number": serial,
        "os_version": os_ver,
        "display_host": client.display_host,
        "detected_mac": detected_mac,
    }


def _user_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    d = defaults or {}
    return vol.Schema(
        {
            vol.Required(CONF_HOST, default=d.get(CONF_HOST, DEFAULT_HOST)): str,
            vol.Required(CONF_PORT, default=int(d.get(CONF_PORT, DEFAULT_PORT))): vol.All(
                vol.Coerce(int), vol.Range(min=MIN_PORT, max=MAX_PORT)
            ),
            vol.Required(CONF_USERNAME, default=d.get(CONF_USERNAME, DEFAULT_USERNAME)): str,
            vol.Required(CONF_PASSWORD, default=d.get(CONF_PASSWORD, "")): str,
            vol.Optional(
                CONF_VERIFY_SSL, default=bool(d.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
            ): bool,
            vol.Optional(
                CONF_MAC_ADDRESS, default=str(d.get(CONF_MAC_ADDRESS, ""))
            ): str,
        }
    )


class ZimaOSConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle config flow for ZimaOS."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        """Handle the initial setup step."""
        errors: dict[str, str] = {}
        if user_input is not None:
            mac_norm = ""
            try:
                mac_norm = normalize_mac(str(user_input.get(CONF_MAC_ADDRESS) or ""))
            except ValueError:
                errors[CONF_MAC_ADDRESS] = "invalid_mac"

            cleaned = {
                CONF_HOST: user_input[CONF_HOST].strip(),
                CONF_PORT: int(user_input.get(CONF_PORT, DEFAULT_PORT)),
                CONF_USERNAME: user_input.get(CONF_USERNAME, DEFAULT_USERNAME).strip()
                or DEFAULT_USERNAME,
                CONF_PASSWORD: user_input[CONF_PASSWORD],
                CONF_VERIFY_SSL: bool(user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)),
            }
            if mac_norm:
                cleaned[CONF_MAC_ADDRESS] = mac_norm

            if not errors:
                try:
                    info = await _validate_connection(self.hass, cleaned)
                except ZimaOSAuthError:
                    errors["base"] = "invalid_auth"
                except ZimaOSRateLimitError:
                    errors["base"] = "rate_limited"
                except ZimaOSConnectionError:
                    errors["base"] = "cannot_connect"
                except Exception:  # noqa: BLE001
                    _LOGGER.exception("Unexpected error during ZimaOS setup")
                    errors["base"] = "unknown"
                else:
                    if info.get("detected_mac"):
                        cleaned[CONF_DETECTED_MAC] = info["detected_mac"]
                    unique_id = info.get("serial_number") or info.get("display_host") or cleaned[CONF_HOST]
                    await self.async_set_unique_id(str(unique_id))
                    self._abort_if_unique_id_configured()
                    label = info.get("hostname") or info["model"]
                    title = f"{label} ({info['display_host']})"
                    return self.async_create_entry(title=title, data=cleaned)

        return self.async_show_form(
            step_id="user",
            data_schema=_user_schema(user_input),
            errors=errors,
        )

    async def async_step_reauth(self, entry_data: dict[str, Any]) -> FlowResult:
        """Handle re-authentication when ZimaOS credentials change."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Confirm updated credentials during reauth."""
        errors: dict[str, str] = {}
        entry = self._get_reauth_entry()

        if user_input is not None:
            updated = {
                **entry.data,
                CONF_USERNAME: user_input.get(
                    CONF_USERNAME, entry.data.get(CONF_USERNAME, DEFAULT_USERNAME)
                ),
                CONF_PASSWORD: user_input[CONF_PASSWORD],
            }
            try:
                await _validate_connection(self.hass, updated)
            except ZimaOSAuthError:
                errors["base"] = "invalid_auth"
            except ZimaOSRateLimitError:
                errors["base"] = "rate_limited"
            except ZimaOSConnectionError:
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                errors["base"] = "unknown"
            else:
                return self.async_update_reload_and_abort(entry, data=updated)

        schema = vol.Schema(
            {
                vol.Required(
                    CONF_USERNAME,
                    default=entry.data.get(CONF_USERNAME, DEFAULT_USERNAME),
                ): str,
                vol.Required(CONF_PASSWORD): str,
            }
        )
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=schema,
            errors=errors,
            description_placeholders={"host": entry.data.get(CONF_HOST, "")},
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Allow modifying host, port, username, password, or SSL verification."""
        errors: dict[str, str] = {}
        entry = self._get_reconfigure_entry()

        if user_input is not None:
            mac_norm = ""
            try:
                mac_norm = normalize_mac(str(user_input.get(CONF_MAC_ADDRESS) or ""))
            except ValueError:
                errors[CONF_MAC_ADDRESS] = "invalid_mac"

            updated = {
                **entry.data,
                CONF_HOST: user_input[CONF_HOST].strip(),
                CONF_PORT: int(user_input.get(CONF_PORT, DEFAULT_PORT)),
                CONF_USERNAME: user_input.get(CONF_USERNAME, DEFAULT_USERNAME).strip()
                or DEFAULT_USERNAME,
                CONF_PASSWORD: user_input[CONF_PASSWORD],
                CONF_VERIFY_SSL: bool(user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)),
            }
            if mac_norm:
                updated[CONF_MAC_ADDRESS] = mac_norm
            else:
                updated.pop(CONF_MAC_ADDRESS, None)

            if not errors:
                try:
                    info = await _validate_connection(self.hass, updated)
                except ZimaOSAuthError:
                    errors["base"] = "invalid_auth"
                except ZimaOSRateLimitError:
                    errors["base"] = "rate_limited"
                except ZimaOSConnectionError:
                    errors["base"] = "cannot_connect"
                except Exception:  # noqa: BLE001
                    errors["base"] = "unknown"
                else:
                    if info.get("detected_mac"):
                        updated[CONF_DETECTED_MAC] = info["detected_mac"]
                    return self.async_update_reload_and_abort(entry, data=updated)

        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_user_schema(user_input or dict(entry.data)),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> ZimaOSOptionsFlowHandler:
        """Return the options flow handler."""
        return ZimaOSOptionsFlowHandler()


class ZimaOSOptionsFlowHandler(config_entries.OptionsFlow):
    """Handle options flow for polling interval and entity switches."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        """Manage polling interval, app switches, per-disk sensors, and Wake-on-LAN."""
        errors: dict[str, str] = {}
        opts = self.config_entry.options

        if user_input is not None:
            try:
                mac_norm = normalize_mac(str(user_input.get(CONF_MAC_ADDRESS) or ""))
            except ValueError:
                errors[CONF_MAC_ADDRESS] = "invalid_mac"
            else:
                out = dict(user_input)
                out[CONF_MAC_ADDRESS] = mac_norm
                out[CONF_WOL_BROADCAST] = (
                    str(user_input.get(CONF_WOL_BROADCAST) or "").strip() or DEFAULT_WOL_BROADCAST
                )
                return self.async_create_entry(title="", data=out)

        defaults = user_input or opts
        schema = vol.Schema(
            {
                vol.Required(
                    CONF_SCAN_INTERVAL,
                    default=int(defaults.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)),
                ): vol.All(vol.Coerce(int), vol.Range(min=MIN_SCAN_INTERVAL, max=MAX_SCAN_INTERVAL)),
                vol.Required(
                    CONF_ENABLE_APP_SWITCHES,
                    default=bool(defaults.get(CONF_ENABLE_APP_SWITCHES, DEFAULT_ENABLE_APP_SWITCHES)),
                ): bool,
                vol.Required(
                    CONF_ENABLE_DISK_SENSORS,
                    default=bool(defaults.get(CONF_ENABLE_DISK_SENSORS, DEFAULT_ENABLE_DISK_SENSORS)),
                ): bool,
                vol.Optional(
                    CONF_MAC_ADDRESS,
                    default=str(
                        defaults.get(CONF_MAC_ADDRESS)
                        or self.config_entry.data.get(CONF_MAC_ADDRESS, "")
                    ),
                ): str,
                vol.Optional(
                    CONF_WOL_BROADCAST,
                    default=str(defaults.get(CONF_WOL_BROADCAST, DEFAULT_WOL_BROADCAST)),
                ): str,
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)
