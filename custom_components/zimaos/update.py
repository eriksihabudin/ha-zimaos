"""Update platform for ZimaOS OS firmware and Docker Compose application updates."""
from __future__ import annotations

from typing import Any

from homeassistant.components.update import (
    UpdateDeviceClass,
    UpdateEntity,
    UpdateEntityFeature,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import CONF_ENABLE_APP_SWITCHES, DEFAULT_ENABLE_APP_SWITCHES
from .coordinator import ZimaOSCoordinator, slugify_id
from .entity import ZimaOSDeviceEntity


def _extract_image_tag(image: str) -> str:
    """Extract a readable container tag from a Docker image reference."""
    raw = str(image or "").split("@", 1)[0].strip()
    if not raw:
        return "installed"
    last_segment = raw.rsplit("/", 1)[-1]
    if ":" in last_segment:
        tag = last_segment.split(":", 1)[1].strip()
        if tag:
            return tag
    return "installed"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up ZimaOS update entities."""
    coordinator: ZimaOSCoordinator = entry.runtime_data
    enable_apps = bool(entry.options.get(CONF_ENABLE_APP_SWITCHES, DEFAULT_ENABLE_APP_SWITCHES))

    async_add_entities([ZimaOSOsUpdateEntity(coordinator, entry)])

    seen_apps: set[str] = set()

    @callback
    def _add_dynamic() -> None:
        if not enable_apps:
            return
        data = coordinator.data or {}
        new_entities: list[UpdateEntity] = []
        for app in data.get("apps", []):
            if not app.get("controllable", True):
                continue
            app_type = str(app.get("app_type") or "v2app").lower()
            if app_type in ("v1app", "container"):
                continue
            app_id = app.get("id")
            if app_id and app_id not in seen_apps:
                seen_apps.add(app_id)
                new_entities.append(ZimaOSAppUpdateEntity(coordinator, entry, app_id))
        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class ZimaOSOsUpdateEntity(ZimaOSDeviceEntity, UpdateEntity):
    """Update entity representing ZimaOS host firmware / OS releases."""

    _attr_name = "System: Firmware Update"
    _attr_title = "ZimaOS"
    _attr_device_class = UpdateDeviceClass.FIRMWARE
    _attr_supported_features = UpdateEntityFeature.RELEASE_NOTES
    _attr_release_url = "https://github.com/IceWhaleTech/ZimaOS/releases"

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "os_update_entity")

    @property
    def installed_version(self) -> str | None:
        ver = str((self.coordinator.data or {}).get("system", {}).get("os_version") or "").strip()
        if not ver or ver == "Unknown":
            return None
        return ver

    @property
    def latest_version(self) -> str | None:
        sys_info = (self.coordinator.data or {}).get("system", {})
        lat = str(sys_info.get("latest_version") or "").strip()
        if lat and lat != "Unknown":
            return lat
        return self.installed_version

    @property
    def release_summary(self) -> str | None:
        note = str((self.coordinator.data or {}).get("system", {}).get("release_note") or "").strip()
        if not note:
            return None
        return (note[:237] + "...") if len(note) > 240 else note

    def release_notes(self) -> str | None:
        """Return full Markdown release notes from ZimaOS OTA metadata."""
        note = (self.coordinator.data or {}).get("system", {}).get("release_note")
        return str(note).strip() if note else None

    async def async_release_notes(self) -> str | None:
        """Async wrapper returning full Markdown release notes for Home Assistant UI."""
        return self.release_notes()

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "os_update_entity",
            "codename": sys_info.get("os_codename"),
        }


class ZimaOSAppUpdateEntity(ZimaOSDeviceEntity, UpdateEntity):
    """Update entity allowing 1-click Compose image pulls for an installed ZimaOS app."""

    _attr_supported_features = UpdateEntityFeature.INSTALL

    def __init__(self, coordinator: ZimaOSCoordinator, entry: ConfigEntry, app_id: str) -> None:
        super().__init__(coordinator, entry, f"app_update_{slugify_id(app_id)}")
        self._app_id = app_id
        self._in_progress = False

    def _app(self) -> dict[str, Any]:
        for app in (self.coordinator.data or {}).get("apps", []):
            if app.get("id") == self._app_id:
                return app
        return {}

    @property
    def available(self) -> bool:
        """Return True while the Compose app still exists on ZimaOS."""
        return super().available and bool(self._app())

    @property
    def name(self) -> str:
        app = self._app()
        return f"App Update: {app.get('title') or self._app_id}"

    @property
    def title(self) -> str | None:
        app = self._app()
        return str(app.get("title") or self._app_id)

    @property
    def installed_version(self) -> str | None:
        return _extract_image_tag(str(self._app().get("image") or ""))

    @property
    def latest_version(self) -> str | None:
        installed = self.installed_version or "installed"
        if self._app().get("update_available"):
            return f"{installed}+update" if installed != "installed" else "latest"
        return installed

    @property
    def in_progress(self) -> bool:
        return self._in_progress

    async def async_install(
        self, version: str | None, backup: bool, **kwargs: Any
    ) -> None:
        """Pull new container images and recreate the ZimaOS Compose app."""
        self._in_progress = True
        try:
            await self.coordinator.async_update_app(self._app_id)
        finally:
            self._in_progress = False

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        app = self._app()
        return {
            "entity_role": "app_update_entity",
            "app_id": self._app_id,
            "image": app.get("image"),
        }
