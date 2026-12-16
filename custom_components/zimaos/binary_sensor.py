"""Binary sensor platform for ZimaOS connectivity, health, and update flags."""
from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import ZimaOSCoordinator
from .entity import ZimaOSDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up ZimaOS binary sensors."""
    coordinator: ZimaOSCoordinator = entry.runtime_data

    async_add_entities(
        [
            ZimaOSOnlineBinarySensor(coordinator, entry),
            ZimaOSStorageProblemBinarySensor(coordinator, entry),
            ZimaOSOsUpdateBinarySensor(coordinator, entry),
            ZimaOSAppsUpdateBinarySensor(coordinator, entry),
        ]
    )

    seen_conditional: set[str] = set()

    @callback
    def _add_dynamic() -> None:
        data = coordinator.data or {}
        new_entities: list[BinarySensorEntity] = []

        raids = (data.get("storage") or {}).get("raids", [])
        if "raid_health" not in seen_conditional and raids:
            seen_conditional.add("raid_health")
            new_entities.append(ZimaOSRaidProblemBinarySensor(coordinator, entry))

        if "ups_online" not in seen_conditional and data.get("ups") is not None:
            seen_conditional.add("ups_online")
            new_entities.append(ZimaOSUpsOnlineBinarySensor(coordinator, entry))

        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class ZimaOSOnlineBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """ZimaOS API reachability / online status."""

    _attr_name = "System: Online"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "system_online")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("online"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {
            "entity_role": "system_online",
            "base_url": (self.coordinator.data or {}).get("base_url"),
        }


class ZimaOSStorageProblemBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """True when any physical disk or storage volume reports a problem."""

    _attr_name = "Storage: Problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "storage_problem")

    @property
    def is_on(self) -> bool:
        st = (self.coordinator.data or {}).get("storage", {})
        disks_ok = all(d.get("healthy", True) for d in st.get("disks", []))
        vols_ok = st.get("summary", {}).get("healthy", True)
        return not (disks_ok and vols_ok)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        st = (self.coordinator.data or {}).get("storage", {})
        unhealthy = [d.get("name") for d in st.get("disks", []) if not d.get("healthy", True)]
        return {"entity_role": "storage_problem", "unhealthy_disks": unhealthy}


class ZimaOSRaidProblemBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """True when any RAID array is degraded or faulted."""

    _attr_name = "RAID: Problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "raid_problem")

    @property
    def is_on(self) -> bool:
        return not bool((self.coordinator.data or {}).get("storage", {}).get("raid_healthy", True))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        raids = (self.coordinator.data or {}).get("storage", {}).get("raids", [])
        degraded = [r.get("name") for r in raids if not r.get("healthy", True)]
        return {"entity_role": "raid_problem", "degraded_arrays": degraded}


class ZimaOSOsUpdateBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """True when a ZimaOS OTA update is available."""

    _attr_name = "System: Update Available"
    _attr_device_class = BinarySensorDeviceClass.UPDATE
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "os_update")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("system", {}).get("update_available"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "os_update",
            "installed_version": sys_info.get("os_version"),
            "latest_version": sys_info.get("latest_version"),
        }


class ZimaOSAppsUpdateBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """True when one or more installed ZimaOS apps have updates."""

    _attr_name = "Apps: Updates Available"
    _attr_device_class = BinarySensorDeviceClass.UPDATE
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "apps_update")

    @property
    def is_on(self) -> bool:
        return int((self.coordinator.data or {}).get("apps_upgradable", 0)) > 0

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {
            "entity_role": "apps_update",
            "count": (self.coordinator.data or {}).get("apps_upgradable", 0),
        }


class ZimaOSUpsOnlineBinarySensor(ZimaOSDeviceEntity, BinarySensorEntity):
    """True when UPS reports AC power / online."""

    _attr_name = "UPS: Power"
    _attr_device_class = BinarySensorDeviceClass.POWER

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "ups_online")

    @property
    def is_on(self) -> bool:
        ups = (self.coordinator.data or {}).get("ups")
        return bool(ups.get("online")) if ups else False

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ups = (self.coordinator.data or {}).get("ups") or {}
        return {"entity_role": "ups_online", "status": ups.get("status")}
