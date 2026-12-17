"""Constants for the ZimaOS integration."""
from __future__ import annotations

from homeassistant.const import Platform

DOMAIN = "zimaos"
MANUFACTURER = "IceWhale"
DEFAULT_MODEL = "ZimaOS NAS"
VERSION = "2.5.0"

CONF_HOST = "host"
CONF_PORT = "port"
CONF_USERNAME = "username"
CONF_PASSWORD = "password"
CONF_VERIFY_SSL = "verify_ssl"
CONF_MAC_ADDRESS = "mac_address"

CONF_SCAN_INTERVAL = "scan_interval"
CONF_ENABLE_APP_SWITCHES = "enable_app_switches"
CONF_ENABLE_DISK_SENSORS = "enable_disk_sensors"
CONF_WOL_BROADCAST = "wol_broadcast"

DEFAULT_HOST = "192.168.1.100"
DEFAULT_PORT = 80
DEFAULT_USERNAME = "admin"
DEFAULT_VERIFY_SSL = False
DEFAULT_SCAN_INTERVAL = 15
DEFAULT_ENABLE_APP_SWITCHES = True
DEFAULT_ENABLE_DISK_SENSORS = True
DEFAULT_WOL_BROADCAST = "255.255.255.255"

MIN_SCAN_INTERVAL = 5
MAX_SCAN_INTERVAL = 300
MIN_PORT = 1
MAX_PORT = 65535

SLOW_POLL_CYCLES = 4
OPTIONAL_ENDPOINT_SKIP_TTL = 1800
TOKEN_REFRESH_MARGIN_SECONDS = 300
DEFAULT_TOKEN_TTL_SECONDS = 10800

PLATFORMS: list[Platform] = [
    Platform.SENSOR,
    Platform.BINARY_SENSOR,
    Platform.SWITCH,
    Platform.BUTTON,
    Platform.UPDATE,
]

SERVICE_START_APP = "start_app"
SERVICE_STOP_APP = "stop_app"
SERVICE_RESTART_APP = "restart_app"
SERVICE_UPDATE_APP = "update_app"
SERVICE_REBOOT = "reboot"
SERVICE_SHUTDOWN = "shutdown"
SERVICE_DEEP_PROBE = "deep_probe"
SERVICE_WAKE = "wake"
