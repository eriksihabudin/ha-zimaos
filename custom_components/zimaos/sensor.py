"""Sensor platform for ZimaOS telemetry, storage, apps, and hardware."""
from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    PERCENTAGE,
    EntityCategory,
    UnitOfInformation,
    UnitOfPower,
    UnitOfTemperature,
    UnitOfTime,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import CONF_ENABLE_DISK_SENSORS, DEFAULT_ENABLE_DISK_SENSORS
from .coordinator import ZimaOSCoordinator
from .entity import ZimaOSDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up ZimaOS sensor entities."""
    coordinator: ZimaOSCoordinator = entry.runtime_data
    enable_disks = bool(entry.options.get(CONF_ENABLE_DISK_SENSORS, DEFAULT_ENABLE_DISK_SENSORS))

    async_add_entities(
        [
            ZimaOSCpuUsageSensor(coordinator, entry),
            ZimaOSMemoryUsageSensor(coordinator, entry),
            ZimaOSStorageUsageSensor(coordinator, entry),
            ZimaOSStorageFreeSensor(coordinator, entry),
            ZimaOSNetDownloadSensor(coordinator, entry),
            ZimaOSNetUploadSensor(coordinator, entry),
            ZimaOSAppsRunningSensor(coordinator, entry),
            ZimaOSAppsUpgradableSensor(coordinator, entry),
            ZimaOSSystemInfoSensor(coordinator, entry),
            ZimaOSOsVersionSensor(coordinator, entry),
            ZimaOSUsbDrivesSensor(coordinator, entry),
        ]
    )

    seen_singletons: set[str] = set()
    seen_volumes: set[str] = set()
    seen_disks: set[str] = set()
    seen_raids: set[str] = set()

    @callback
    def _add_dynamic() -> None:
        data = coordinator.data or {}
        new_entities: list[SensorEntity] = []

        if "cpu_temp" not in seen_singletons and (data.get("cpu") or {}).get("temperature") is not None:
            seen_singletons.add("cpu_temp")
            new_entities.append(ZimaOSCpuTempSensor(coordinator, entry))

        if "cpu_power" not in seen_singletons and (data.get("cpu") or {}).get("power_watts") is not None:
            seen_singletons.add("cpu_power")
            new_entities.append(ZimaOSCpuPowerSensor(coordinator, entry))

        storage = data.get("storage", {})
        if "disk_max_temp" not in seen_singletons and storage.get("disk_max_temp") is not None:
            seen_singletons.add("disk_max_temp")
            new_entities.append(ZimaOSDiskMaxTempSensor(coordinator, entry))

        if "uptime" not in seen_singletons and (data.get("system") or {}).get("uptime_sec") is not None:
            seen_singletons.add("uptime")
            new_entities.append(ZimaOSUptimeSensor(coordinator, entry))

        if "gpu" not in seen_singletons and data.get("gpu") is not None:
            seen_singletons.add("gpu")
            new_entities.append(ZimaOSGpuUsageSensor(coordinator, entry))

        ups = data.get("ups")
        if "ups_battery" not in seen_singletons and ups and ups.get("battery_pct") is not None:
            seen_singletons.add("ups_battery")
            new_entities.append(ZimaOSUpsBatterySensor(coordinator, entry))

        if "vms_running" not in seen_singletons and data.get("vms"):
            seen_singletons.add("vms_running")
            new_entities.append(ZimaOSVmsRunningSensor(coordinator, entry))

        smb = data.get("smb", {})
        if "smb_shares" not in seen_singletons and (smb.get("shares") or smb.get("connections")):
            seen_singletons.add("smb_shares")
            new_entities.append(ZimaOSSmbSharesSensor(coordinator, entry))

        if enable_disks:
            for vol in storage.get("volumes", []):
                vid = vol.get("id")
                if vid and vid not in seen_volumes:
                    seen_volumes.add(vid)
                    new_entities.append(ZimaOSVolumeUsageSensor(coordinator, entry, vid))

            for disk in storage.get("disks", []):
                did = disk.get("id")
                if did and did not in seen_disks:
                    seen_disks.add(did)
                    new_entities.append(ZimaOSDiskHealthSensor(coordinator, entry, did))

            for raid in storage.get("raids", []):
                rid = raid.get("id")
                if rid and rid not in seen_raids:
                    seen_raids.add(rid)
                    new_entities.append(ZimaOSRaidStateSensor(coordinator, entry, rid))

        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class ZimaOSCpuUsageSensor(ZimaOSDeviceEntity, SensorEntity):
    """Aggregate CPU utilization percentage."""

    _attr_name = "CPU: Usage"
    _attr_icon = "mdi:cpu-64-bit"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "cpu_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("cpu", {}).get("percent")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        cpu = (self.coordinator.data or {}).get("cpu", {})
        return {
            "entity_role": "cpu_usage",
            "cores": cpu.get("cores"),
            "threads": cpu.get("threads"),
            "frequency_ghz": cpu.get("frequency_ghz"),
            "model": cpu.get("model"),
            "temperature": cpu.get("temperature"),
            "power_watts": cpu.get("power_watts"),
        }


class ZimaOSCpuTempSensor(ZimaOSDeviceEntity, SensorEntity):
    """CPU package temperature when exposed by ZimaOS."""

    _attr_name = "CPU: Temperature"
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "cpu_temperature")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("cpu", {}).get("temperature")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "cpu_temperature"}


class ZimaOSCpuPowerSensor(ZimaOSDeviceEntity, SensorEntity):
    """Live CPU package power draw in Watts derived from RAPL energy counters."""

    _attr_name = "CPU: Power"
    _attr_icon = "mdi:flash"
    _attr_device_class = SensorDeviceClass.POWER
    _attr_native_unit_of_measurement = UnitOfPower.WATT
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "cpu_power")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("cpu", {}).get("power_watts")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "cpu_power"}


class ZimaOSMemoryUsageSensor(ZimaOSDeviceEntity, SensorEntity):
    """Host RAM utilization percentage."""

    _attr_name = "Memory: Usage"
    _attr_icon = "mdi:memory"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "memory_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("memory", {}).get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        mem = (self.coordinator.data or {}).get("memory", {})
        return {
            "entity_role": "memory_usage",
            "used_gb": mem.get("used_gb"),
            "total_gb": mem.get("total_gb"),
            "available_gb": mem.get("available_gb"),
            "type": mem.get("type"),
            "frequency": mem.get("frequency"),
            "slots_used": mem.get("slots_used"),
        }


class ZimaOSStorageUsageSensor(ZimaOSDeviceEntity, SensorEntity):
    """Aggregate NAS storage utilization percentage and volume/disk metadata."""

    _attr_name = "Storage: Usage"
    _attr_icon = "mdi:harddisk"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "storage_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("storage", {}).get("summary", {}).get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        st = data.get("storage", {})
        summary = st.get("summary", {})
        return {
            "entity_role": "storage_usage",
            "used_gb": summary.get("used_gb"),
            "total_gb": summary.get("total_gb"),
            "free_gb": summary.get("free_gb"),
            "volumes": [
                {
                    "id": v.get("id"),
                    "name": v.get("name"),
                    "mount_point": v.get("mount_point"),
                    "fs_type": v.get("fs_type"),
                    "used_gb": v.get("used_gb"),
                    "total_gb": v.get("total_gb"),
                    "free_gb": v.get("free_gb"),
                    "used_pct": v.get("used_pct"),
                    "healthy": v.get("healthy"),
                    "is_system": v.get("is_system"),
                }
                for v in st.get("volumes", [])[:16]
            ],
            "disks": [
                {
                    "id": d.get("id"),
                    "name": d.get("name"),
                    "path": d.get("path"),
                    "model": d.get("model"),
                    "vendor": d.get("vendor"),
                    "disk_type": d.get("disk_type"),
                    "disk_interface": d.get("disk_interface"),
                    "size_gb": d.get("size_gb"),
                    "temperature": d.get("temperature"),
                    "healthy": d.get("healthy"),
                    "power_on_hours": d.get("power_on_hours"),
                    "percentage_used": d.get("percentage_used"),
                }
                for d in st.get("disks", [])[:24]
            ],
            "raids": st.get("raids", [])[:8],
            "usb_disks": (data.get("usb") or {}).get("disks", [])[:8],
        }


class ZimaOSStorageFreeSensor(ZimaOSDeviceEntity, SensorEntity):
    """Total free storage capacity in gigabytes."""

    _attr_name = "Storage: Free Space"
    _attr_icon = "mdi:database-check"
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.GIGABYTES
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "storage_free")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("storage", {}).get("summary", {}).get("free_gb")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "storage_free"}


class ZimaOSDiskMaxTempSensor(ZimaOSDeviceEntity, SensorEntity):
    """Maximum disk temperature across physical drives."""

    _attr_name = "Disk: Max Temperature"
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "disk_max_temp")

    @property
    def native_value(self) -> int | None:
        return (self.coordinator.data or {}).get("storage", {}).get("disk_max_temp")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "disk_max_temp"}


class ZimaOSNetDownloadSensor(ZimaOSDeviceEntity, SensorEntity):
    """Live network receive throughput in Mb/s."""

    _attr_name = "Network: Download"
    _attr_icon = "mdi:download-network"
    _attr_native_unit_of_measurement = "Mb/s"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_suggested_display_precision = 2

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "net_download")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("network", {}).get("download_mbps")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        net = (self.coordinator.data or {}).get("network", {})
        return {
            "entity_role": "net_download",
            "raw_bytes_per_sec": net.get("rx_bytes_per_sec"),
            "interfaces": [i.get("name") for i in net.get("interfaces", [])],
        }


class ZimaOSNetUploadSensor(ZimaOSDeviceEntity, SensorEntity):
    """Live network transmit throughput in Mb/s."""

    _attr_name = "Network: Upload"
    _attr_icon = "mdi:upload-network"
    _attr_native_unit_of_measurement = "Mb/s"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_suggested_display_precision = 2

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "net_upload")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("network", {}).get("upload_mbps")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        net = (self.coordinator.data or {}).get("network", {})
        return {
            "entity_role": "net_upload",
            "raw_bytes_per_sec": net.get("tx_bytes_per_sec"),
            "interfaces": [i.get("name") for i in net.get("interfaces", [])],
        }


class ZimaOSAppsRunningSensor(ZimaOSDeviceEntity, SensorEntity):
    """Number of running ZimaOS apps with concise app roster attributes."""

    _attr_name = "Apps: Running"
    _attr_icon = "mdi:docker"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "apps_running")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("apps_running", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        apps = data.get("apps", [])
        return {
            "entity_role": "apps_running",
            "total": data.get("apps_total", len(apps)),
            "running": data.get("apps_running", 0),
            "stopped": max(0, data.get("apps_total", len(apps)) - data.get("apps_running", 0)),
            "upgradable": data.get("apps_upgradable", 0),
            "apps": [
                {
                    "id": a.get("id"),
                    "title": a.get("title"),
                    "app_type": a.get("app_type"),
                    "controllable": a.get("controllable"),
                    "status": a.get("status"),
                    "running": a.get("running"),
                    "icon": a.get("icon"),
                    "port": a.get("port"),
                    "web_url": a.get("web_url"),
                    "update_available": a.get("update_available"),
                    "cpu_pct": a.get("cpu_pct"),
                    "mem_mb": a.get("mem_mb"),
                }
                for a in apps[:60]
            ],
        }


class ZimaOSAppsUpgradableSensor(ZimaOSDeviceEntity, SensorEntity):
    """Number of ZimaOS apps with available image updates."""

    _attr_name = "Apps: Updates Available"
    _attr_icon = "mdi:package-up"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "apps_upgradable")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("apps_upgradable", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        apps = [a.get("id") for a in (self.coordinator.data or {}).get("apps", []) if a.get("update_available")]
        return {"entity_role": "apps_upgradable", "app_ids": apps}


class ZimaOSGpuUsageSensor(ZimaOSDeviceEntity, SensorEntity):
    """GPU utilization percentage when ZimaOS exposes GPU metrics."""

    _attr_name = "GPU: Usage"
    _attr_icon = "mdi:expansion-card"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "gpu_usage")

    @property
    def native_value(self) -> float | None:
        gpu = (self.coordinator.data or {}).get("gpu")
        return gpu.get("usage_pct") if gpu else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        gpu = (self.coordinator.data or {}).get("gpu") or {}
        return {
            "entity_role": "gpu_usage",
            "name": gpu.get("name"),
            "temperature": gpu.get("temperature"),
            "memory_used_mb": gpu.get("memory_used_mb"),
            "memory_total_mb": gpu.get("memory_total_mb"),
        }


class ZimaOSUpsBatterySensor(ZimaOSDeviceEntity, SensorEntity):
    """UPS battery charge percentage when connected."""

    _attr_name = "UPS: Battery"
    _attr_device_class = SensorDeviceClass.BATTERY
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "ups_battery")

    @property
    def native_value(self) -> float | None:
        ups = (self.coordinator.data or {}).get("ups")
        return ups.get("battery_pct") if ups else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ups = (self.coordinator.data or {}).get("ups") or {}
        return {
            "entity_role": "ups_battery",
            "name": ups.get("name"),
            "status": ups.get("status"),
            "load_pct": ups.get("load_pct"),
            "runtime_sec": ups.get("runtime_sec"),
        }


class ZimaOSVmsRunningSensor(ZimaOSDeviceEntity, SensorEntity):
    """Running ZVM virtual machines count."""

    _attr_name = "VMs: Running"
    _attr_icon = "mdi:monitor-multiple"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "vms_running")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("vms_running", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        vms = (self.coordinator.data or {}).get("vms", [])
        return {"entity_role": "vms_running", "total": len(vms), "vms": vms[:16]}


class ZimaOSSystemInfoSensor(ZimaOSDeviceEntity, SensorEntity):
    """Primary system descriptor carrying entry_id and device metadata for the card."""

    _attr_name = "Info: System"
    _attr_icon = "mdi:nas"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "system_info")

    @property
    def native_value(self) -> str:
        return (self.coordinator.data or {}).get("system", {}).get("model") or "ZimaOS NAS"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        sys_info = data.get("system", {})
        cpu = data.get("cpu", {})
        mem = data.get("memory", {})
        smb = data.get("smb", {})
        ssh = data.get("ssh", {})
        return {
            "entity_role": "system_info",
            "entry_id": self.entry.entry_id,
            "hostname": sys_info.get("hostname"),
            "model": sys_info.get("model"),
            "arch": sys_info.get("arch"),
            "os_version": sys_info.get("os_version"),
            "latest_version": sys_info.get("latest_version"),
            "os_codename": sys_info.get("os_codename"),
            "update_available": sys_info.get("update_available"),
            "kernel_version": sys_info.get("kernel_version"),
            "cpu_model": cpu.get("model"),
            "cpu_cores": cpu.get("cores"),
            "cpu_threads": cpu.get("threads"),
            "cpu_frequency_ghz": cpu.get("frequency_ghz"),
            "memory_type": mem.get("type"),
            "memory_frequency": mem.get("frequency"),
            "memory_slots_used": mem.get("slots_used"),
            "gpu_models": sys_info.get("gpu_models"),
            "base_url": data.get("base_url"),
            "smb_shares_count": len(smb.get("shares", [])),
            "smb_connections_count": len(smb.get("connections", [])),
            "services": data.get("health_services"),
            "gpu": data.get("gpu"),
            "ups": data.get("ups"),
            "vms": data.get("vms", [])[:16],
            "ssh_enabled": ssh.get("enabled"),
            "ssh_host": ssh.get("host"),
            "ssh_port": ssh.get("port"),
            "ssh_command": ssh.get("ssh_command"),
            "web_terminal_url": ssh.get("web_terminal_url"),
            "wol_configured": bool(getattr(self.coordinator, "wol_mac", "")),
            "wol_mac_source": getattr(self.coordinator, "wol_mac_source", "none"),
            "wol_interface": getattr(self.coordinator, "wol_interface_name", None),
            "wol_broadcast": getattr(self.coordinator, "wol_broadcast", None),
        }


class ZimaOSOsVersionSensor(ZimaOSDeviceEntity, SensorEntity):
    """Current ZimaOS / CasaOS version."""

    _attr_name = "Info: OS Version"
    _attr_icon = "mdi:tag-outline"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "os_version")

    @property
    def native_value(self) -> str | None:
        return (self.coordinator.data or {}).get("system", {}).get("os_version")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "os_version",
            "latest_version": sys_info.get("latest_version"),
            "update_available": sys_info.get("update_available"),
        }


class ZimaOSUptimeSensor(ZimaOSDeviceEntity, SensorEntity):
    """Host uptime in seconds when reported by ZimaOS."""

    _attr_name = "System: Uptime"
    _attr_icon = "mdi:timer-outline"
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.SECONDS
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "uptime")

    @property
    def native_value(self) -> int | None:
        return (self.coordinator.data or {}).get("system", {}).get("uptime_sec")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "uptime"}


class ZimaOSUsbDrivesSensor(ZimaOSDeviceEntity, SensorEntity):
    """Count of connected external USB drives."""

    _attr_name = "Storage: USB Drives"
    _attr_icon = "mdi:usb-flash-drive"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "usb_drives")

    @property
    def native_value(self) -> int:
        return len((self.coordinator.data or {}).get("usb", {}).get("disks", []))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        disks = (self.coordinator.data or {}).get("usb", {}).get("disks", [])
        return {
            "entity_role": "usb_drives",
            "drives": [
                {
                    "name": d.get("name"),
                    "model": d.get("model"),
                    "size_gb": d.get("size_gb"),
                    "path": d.get("path"),
                }
                for d in disks[:12]
            ],
        }


class ZimaOSSmbSharesSensor(ZimaOSDeviceEntity, SensorEntity):
    """Count of active Samba (SMB) shares."""

    _attr_name = "Network: SMB Shares"
    _attr_icon = "mdi:folder-network"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "smb_shares")

    @property
    def native_value(self) -> int:
        return len((self.coordinator.data or {}).get("smb", {}).get("shares", []))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        smb = (self.coordinator.data or {}).get("smb", {})
        return {
            "entity_role": "smb_shares",
            "connections": len(smb.get("connections", [])),
        }


class ZimaOSVolumeUsageSensor(ZimaOSDeviceEntity, SensorEntity):
    """Dynamic per-volume storage usage percentage sensor."""

    _attr_icon = "mdi:folder-drive"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, volume_id: str) -> None:
        super().__init__(coordinator, entry, f"volume_{volume_id}")
        self._volume_id = volume_id

    def _vol(self) -> dict[str, Any]:
        for vol in (self.coordinator.data or {}).get("storage", {}).get("volumes", []):
            if vol.get("id") == self._volume_id:
                return vol
        return {}

    @property
    def available(self) -> bool:
        """Return True while the storage volume still exists."""
        return super().available and bool(self._vol())

    @property
    def name(self) -> str:
        vol = self._vol()
        label = vol.get("name") or vol.get("mount_point") or self._volume_id
        return f"Volume: {label}"

    @property
    def native_value(self) -> float | None:
        return self._vol().get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        vol = self._vol()
        return {
            "entity_role": "volume_usage",
            "volume_id": self._volume_id,
            "mount_point": vol.get("mount_point"),
            "fs_type": vol.get("fs_type"),
            "used_gb": vol.get("used_gb"),
            "total_gb": vol.get("total_gb"),
            "free_gb": vol.get("free_gb"),
            "healthy": vol.get("healthy"),
        }


class ZimaOSDiskHealthSensor(ZimaOSDeviceEntity, SensorEntity):
    """Dynamic per-physical-disk health and temperature sensor."""

    _attr_icon = "mdi:harddisk"

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, disk_id: str) -> None:
        super().__init__(coordinator, entry, f"disk_{disk_id}")
        self._disk_id = disk_id

    def _disk(self) -> dict[str, Any]:
        for disk in (self.coordinator.data or {}).get("storage", {}).get("disks", []):
            if disk.get("id") == self._disk_id:
                return disk
        return {}

    @property
    def available(self) -> bool:
        """Return True while the physical disk is present."""
        return super().available and bool(self._disk())

    @property
    def name(self) -> str:
        disk = self._disk()
        label = disk.get("name") or disk.get("model") or self._disk_id
        return f"Disk: {label}"

    @property
    def native_value(self) -> str | None:
        return self._disk().get("health_status")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        disk = self._disk()
        return {
            "entity_role": "disk_status",
            "disk_id": self._disk_id,
            "path": disk.get("path"),
            "model": disk.get("model"),
            "vendor": disk.get("vendor"),
            "disk_type": disk.get("disk_type"),
            "disk_interface": disk.get("disk_interface"),
            "fs_type": disk.get("fs_type"),
            "size_gb": disk.get("size_gb"),
            "temperature": disk.get("temperature"),
            "healthy": disk.get("healthy"),
            "power_on_hours": disk.get("power_on_hours"),
            "percentage_used": disk.get("percentage_used"),
        }


class ZimaOSRaidStateSensor(ZimaOSDeviceEntity, SensorEntity):
    """Dynamic per-RAID array state sensor."""

    _attr_icon = "mdi:server-security"

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, raid_id: str) -> None:
        super().__init__(coordinator, entry, f"raid_{raid_id}")
        self._raid_id = raid_id

    def _raid(self) -> dict[str, Any]:
        for raid in (self.coordinator.data or {}).get("storage", {}).get("raids", []):
            if raid.get("id") == self._raid_id:
                return raid
        return {}

    @property
    def available(self) -> bool:
        """Return True while the RAID array exists."""
        return super().available and bool(self._raid())

    @property
    def name(self) -> str:
        raid = self._raid()
        label = raid.get("name") or raid.get("device") or self._raid_id
        return f"RAID: {label}"

    @property
    def native_value(self) -> str | None:
        return self._raid().get("state")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        raid = self._raid()
        return {
            "entity_role": "raid_status",
            "raid_id": self._raid_id,
            "device": raid.get("device"),
            "level": raid.get("level"),
            "healthy": raid.get("healthy"),
            "size_gb": raid.get("size_gb"),
            "raid_devices": raid.get("raid_devices"),
            "active_devices": raid.get("active_devices"),
            "sync_progress": raid.get("sync_progress"),
        }
