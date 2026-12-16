"""Shared entity base class and DeviceInfo helpers for ZimaOS."""
from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import CONF_HOST, DEFAULT_MODEL, DOMAIN, MANUFACTURER
from .coordinator import ZimaOSCoordinator, is_corrupted_title


def build_zimaos_device_info(coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> DeviceInfo:
    """Build Home Assistant DeviceInfo for the ZimaOS NAS host."""
    sys_info = (coordinator.data or {}).get("system", {}) if coordinator.data else {}
    host = entry.data.get(CONF_HOST, coordinator.client.display_host)
    host_disp = coordinator.client.display_host or host
    model = sys_info.get("model") or DEFAULT_MODEL
    os_ver = sys_info.get("os_version")
    serial = sys_info.get("serial_number") or None
    arch = sys_info.get("arch") or None
    raw_title = (entry.title or "").strip()
    dev_name = (
        f"{model} ({host_disp})"
        if not raw_title or is_corrupted_title(raw_title)
        else raw_title
    )

    kwargs: dict[str, object] = {
        "identifiers": {(DOMAIN, entry.entry_id)},
        "manufacturer": MANUFACTURER,
        "name": dev_name,
        "model": model,
        "sw_version": os_ver if os_ver and os_ver != "Unknown" else None,
        "hw_version": arch,
        "serial_number": serial,
        "configuration_url": (coordinator.data or {}).get("base_url")
        or coordinator.client.base_url
        or f"http://{host}",
    }
    if getattr(coordinator, "wol_mac", ""):
        kwargs["connections"] = {(dr.CONNECTION_NETWORK_MAC, coordinator.wol_mac)}
    return DeviceInfo(**kwargs)


class ZimaOSDeviceEntity(CoordinatorEntity[ZimaOSCoordinator]):
    """Base entity attached to the primary ZimaOS NAS device."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, suffix: str) -> None:
        super().__init__(coordinator)
        self.entry = entry
        self._attr_unique_id = f"{entry.entry_id}_{suffix}"

    @property
    def device_info(self) -> DeviceInfo:
        """Return dynamic DeviceInfo so OS updates reflect automatically."""
        return build_zimaos_device_info(self.coordinator, self.entry)
