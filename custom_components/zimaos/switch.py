"""Switch platform for ZimaOS app lifecycle and USB auto-mount controls."""
from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import CONF_ENABLE_APP_SWITCHES, DEFAULT_ENABLE_APP_SWITCHES
from .coordinator import ZimaOSCoordinator, slugify_id
from .entity import ZimaOSDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up ZimaOS switch entities."""
    coordinator: ZimaOSCoordinator = entry.runtime_data
    enable_apps = bool(entry.options.get(CONF_ENABLE_APP_SWITCHES, DEFAULT_ENABLE_APP_SWITCHES))

    seen_apps: set[str] = set()
    usb_added = False
    ssh_added = False

    @callback
    def _add_dynamic() -> None:
        nonlocal usb_added, ssh_added
        data = coordinator.data or {}
        new_entities: list[SwitchEntity] = []

        if enable_apps:
            for app in data.get("apps", []):
                if not app.get("controllable", True):
                    continue
                app_id = app.get("id")
                if app_id and app_id not in seen_apps:
                    seen_apps.add(app_id)
                    new_entities.append(ZimaOSAppSwitch(coordinator, entry, app_id))

        usb_auto = (data.get("usb") or {}).get("auto_mount")
        if not usb_added and usb_auto is not None:
            usb_added = True
            new_entities.append(ZimaOSUsbAutoMountSwitch(coordinator, entry))

        ssh_enabled = (data.get("ssh") or {}).get("enabled")
        if not ssh_added and ssh_enabled is not None:
            ssh_added = True
            new_entities.append(ZimaOSSshSwitch(coordinator, entry))

        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class ZimaOSAppSwitch(ZimaOSDeviceEntity, SwitchEntity):
    """Switch to start or stop a ZimaOS Docker Compose app."""

    _attr_icon = "mdi:application-cog"

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, app_id: str) -> None:
        super().__init__(coordinator, entry, f"app_{slugify_id(app_id)}")
        self._app_id = app_id

    def _app(self) -> dict[str, Any]:
        for app in (self.coordinator.data or {}).get("apps", []):
            if app.get("id") == self._app_id:
                return app
        return {}

    @property
    def available(self) -> bool:
        """Return True while the app still exists on ZimaOS."""
        return super().available and bool(self._app())

    @property
    def name(self) -> str:
        app = self._app()
        return f"App: {app.get('title') or self._app_id}"

    @property
    def is_on(self) -> bool:
        return bool(self._app().get("running"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        app = self._app()
        return {
            "entity_role": "app_switch",
            "app_id": self._app_id,
            "app_title": app.get("title") or self._app_id,
            "app_type": app.get("app_type"),
            "status": app.get("status"),
            "port": app.get("port"),
            "web_url": app.get("web_url"),
            "update_available": app.get("update_available"),
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_start_app(self._app_id)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_stop_app(self._app_id)


class ZimaOSUsbAutoMountSwitch(ZimaOSDeviceEntity, SwitchEntity):
    """Toggle USB auto-mount on ZimaOS."""

    _attr_name = "USB: Auto-Mount"
    _attr_icon = "mdi:usb-port"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "usb_auto_mount")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("usb", {}).get("auto_mount"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "usb_auto_mount"}

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_usb_auto_mount(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_usb_auto_mount(False)


class ZimaOSSshSwitch(ZimaOSDeviceEntity, SwitchEntity):
    """Toggle Developer Mode SSH access on ZimaOS."""

    _attr_name = "System: SSH Access"
    _attr_icon = "mdi:console-network"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "ssh_access")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("ssh", {}).get("enabled"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ssh = (self.coordinator.data or {}).get("ssh", {})
        return {
            "entity_role": "ssh_access",
            "ssh_port": ssh.get("port", 22),
            "ssh_host": ssh.get("host"),
            "ssh_command": ssh.get("ssh_command"),
            "web_terminal_url": ssh.get("web_terminal_url"),
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_ssh(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_ssh(False)
