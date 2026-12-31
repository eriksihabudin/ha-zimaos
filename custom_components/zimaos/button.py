"""Button platform for ZimaOS system actions and diagnostics."""
from __future__ import annotations

from homeassistant.components.button import ButtonDeviceClass, ButtonEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DEFAULT_WOL_BROADCAST
from .coordinator import ZimaOSCoordinator
from .entity import ZimaOSDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up ZimaOS action buttons."""
    coordinator: ZimaOSCoordinator = entry.runtime_data
    entities: list[ButtonEntity] = [
        ZimaOSRefreshButton(coordinator, entry),
        ZimaOSDeepProbeButton(coordinator, entry),
        ZimaOSRebootButton(coordinator, entry),
        ZimaOSShutdownButton(coordinator, entry),
        ZimaOSWakeButton(coordinator, entry),
    ]
    async_add_entities(entities)


class ZimaOSRefreshButton(ZimaOSDeviceEntity, ButtonEntity):
    """Trigger immediate refresh of all ZimaOS telemetry."""

    _attr_name = "Debug: Refresh Data"
    _attr_icon = "mdi:refresh"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_extra_state_attributes = {"entity_role": "refresh"}

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "refresh_button")

    async def async_press(self) -> None:
        self.coordinator.invalidate_slow_cache()
        await self.coordinator.async_request_refresh()


class ZimaOSDeepProbeButton(ZimaOSDeviceEntity, ButtonEntity):
    """Diagnostic button to sweep ZimaOS v1/v2 endpoints into a notification."""

    _attr_name = "Debug: Deep API Probe"
    _attr_icon = "mdi:magnify-scan"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_extra_state_attributes = {"entity_role": "deep_probe"}

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "deep_probe_button")

    async def async_press(self) -> None:
        await self.coordinator.async_deep_probe(self.hass)


class ZimaOSRebootButton(ZimaOSDeviceEntity, ButtonEntity):
    """Reboot the ZimaOS NAS."""

    _attr_name = "System: Reboot"
    _attr_device_class = ButtonDeviceClass.RESTART
    _attr_icon = "mdi:restart"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "reboot"}

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "reboot_button")

    async def async_press(self) -> None:
        await self.coordinator.async_reboot()


class ZimaOSShutdownButton(ZimaOSDeviceEntity, ButtonEntity):
    """Shut down the ZimaOS NAS."""

    _attr_name = "System: Shutdown"
    _attr_icon = "mdi:power"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "shutdown"}

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "shutdown_button")

    async def async_press(self) -> None:
        await self.coordinator.async_shutdown()


class ZimaOSWakeButton(ZimaOSDeviceEntity, ButtonEntity):
    """Send a Wake-on-LAN magic packet to boot the ZimaOS NAS."""

    _attr_name = "System: Wake (WoL)"
    _attr_icon = "mdi:power-on"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "wake_button")

    @property
    def available(self) -> bool:
        """Remain available while NAS is powered off so WoL can wake it."""
        return bool(getattr(self.coordinator, "wol_mac", ""))

    @property
    def extra_state_attributes(self) -> dict[str, object]:
        return {
            "entity_role": "wake",
            "wol_configured": bool(getattr(self.coordinator, "wol_mac", "")),
            "mac_source": getattr(self.coordinator, "wol_mac_source", "none"),
            "interface": getattr(self.coordinator, "wol_interface_name", None),
            "broadcast_address": getattr(self.coordinator, "wol_broadcast", DEFAULT_WOL_BROADCAST),
        }

    async def async_press(self) -> None:
        await self.coordinator.async_wake()
