"""DataUpdateCoordinator and pure normalization helpers for ZimaOS."""
from __future__ import annotations

from datetime import timedelta
import asyncio
import json
import logging
import re
import socket
import time
from typing import Any
from urllib.parse import urlsplit

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import (
    ZimaOSAuthError,
    ZimaOSClient,
    ZimaOSConnectionError,
    ZimaOSRateLimitError,
    redact_sensitive,
)
from .const import (
    CONF_DETECTED_MAC,
    CONF_HOST,
    CONF_MAC_ADDRESS,
    CONF_SCAN_INTERVAL,
    CONF_USERNAME,
    CONF_WOL_BROADCAST,
    DEFAULT_MODEL,
    DEFAULT_SCAN_INTERVAL,
    DEFAULT_SSH_PORT,
    DEFAULT_USERNAME,
    DEFAULT_WEB_TERMINAL_PORT,
    DEFAULT_WOL_BROADCAST,
    DOMAIN,
    SLOW_POLL_CYCLES,
)

_LOGGER = logging.getLogger(__name__)

_VIRTUAL_IFACE_PREFIXES = (
    "lo",
    "docker",
    "veth",
    "br-",
    "virbr",
    "tun",
    "tap",
    "wg",
    "zt",
    "tailscale",
    "cni",
    "flannel",
    "kube",
)
_BYTES_PER_GB = 1024**3
_BYTES_PER_MB = 1024**2


def slugify_id(value: str) -> str:
    """Convert an arbitrary identifier into a stable lowercase slug."""
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", str(value or "").strip().lower()).strip("_")
    return cleaned or "unknown"


def normalize_mac(raw_mac: str) -> str:
    """Validate and normalize a MAC address to uppercase AA:BB:CC:DD:EE:FF."""
    text = str(raw_mac or "").strip()
    if not text:
        return ""
    hex_digits = re.sub(r"[:\-.]", "", text)
    if not re.fullmatch(r"[0-9a-fA-F]{12}", hex_digits):
        raise ValueError(f"Invalid MAC address: {raw_mac}")
    upper = hex_digits.upper()
    return ":".join(upper[i : i + 2] for i in range(0, 12, 2))


def extract_clean_host(raw_host: str) -> str:
    """Return bare hostname or IP without scheme, path, or port."""
    text = str(raw_host or "").strip()
    if not text:
        return ""
    candidate = text if text.startswith(("http://", "https://")) else f"http://{text}"
    parsed = urlsplit(candidate)
    host = (parsed.hostname or "").strip()
    if host:
        return host
    return text.split("/")[0].strip()


def extract_primary_mac(
    raw_interfaces: Any,
    host_ip: str = "",
    active_ifaces: list[str] | None = None,
) -> tuple[str, str]:
    """Select the best physical NIC MAC and name from /v2/zimaos/network/interfaces."""
    if not isinstance(raw_interfaces, list):
        return "", ""
    target_host = extract_clean_host(host_ip).lower()
    active_set = {str(name or "").strip().lower() for name in (active_ifaces or []) if name}

    best_score = -1
    best_mac = ""
    best_name = ""

    for item in raw_interfaces:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        low_name = name.lower()
        if low_name.startswith(_VIRTUAL_IFACE_PREFIXES):
            continue
        conn_type = str(item.get("connect_type") or "").strip().lower()
        if "virtual" in conn_type or "remote" in conn_type:
            continue
        try:
            mac = normalize_mac(str(item.get("mac") or ""))
        except ValueError:
            continue
        if not mac or mac in ("00:00:00:00:00:00", "FF:FF:FF:FF:FF:FF"):
            continue
        # Skip multicast MAC addresses (least-significant bit of first octet is 1)
        if int(mac[:2], 16) & 1:
            continue

        raw_ip = item.get("ip")
        ip_list: list[str] = []
        if isinstance(raw_ip, str) and raw_ip.strip():
            ip_list = [part.split("/", 1)[0].strip() for part in raw_ip.split(",") if part.strip()]
        elif isinstance(raw_ip, list):
            ip_list = [str(part).split("/", 1)[0].strip() for part in raw_ip if str(part).strip()]

        score = 0
        if target_host and any(ip.lower() == target_host for ip in ip_list):
            score += 100
        if low_name in active_set:
            score += 40
        if any(re.fullmatch(r"\d{1,3}(?:\.\d{1,3}){3}", ip) for ip in ip_list):
            score += 25
        if low_name.startswith(("eth", "en")):
            score += 15
        if _to_int(item.get("negotiated_speed"), 0) > 0:
            score += 5

        if score > best_score:
            best_score = score
            best_mac = mac
            best_name = name

    return best_mac, best_name


def normalize_ssh_status(raw: Any) -> bool | None:
    """Parse ZimaOS /v2/zimaos/ssh payload across bool, string, int, or dict formats."""
    if raw is None:
        return None
    if isinstance(raw, bool):
        return raw
    if isinstance(raw, (int, float)):
        if raw == 1:
            return True
        if raw == 0:
            return False
        return None
    if isinstance(raw, str):
        low = raw.strip().lower()
        if low in ("enable", "enabled", "on", "active", "running", "true", "1"):
            return True
        if low in ("disable", "disabled", "off", "inactive", "stopped", "false", "0"):
            return False
        return None
    if isinstance(raw, dict):
        for key in ("status", "state", "enabled", "enable", "ssh", "open", "value", "data"):
            if key in raw:
                parsed = normalize_ssh_status(raw.get(key))
                if parsed is not None:
                    return parsed
    return None


def send_wol_magic_packet(
    mac: str,
    broadcast: str = DEFAULT_WOL_BROADCAST,
    port: int = 9,
) -> None:
    """Send a Wake-on-LAN UDP magic packet without external dependencies."""
    norm_mac = normalize_mac(mac)
    if not norm_mac:
        raise ValueError("Wake-on-LAN MAC address is required")
    target_ip = str(broadcast or "").strip() or DEFAULT_WOL_BROADCAST
    payload = bytes.fromhex("FF" * 6 + norm_mac.replace(":", "") * 16)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        sock.sendto(payload, (target_ip, port))


def compute_cpu_power_watts(
    raw_power: Any,
    prev_sample: tuple[float, float] | None,
    now_ts: float,
) -> tuple[float | None, tuple[float, float] | None]:
    """Compute CPU power draw in Watts from Intel RAPL microjoule counter deltas."""
    if isinstance(raw_power, (int, float)) and not isinstance(raw_power, bool):
        watts = round(float(raw_power), 1)
        if 0.0 <= watts <= 1000.0:
            return watts, None
        return None, None

    if isinstance(raw_power, dict) and "value" in raw_power:
        energy_uj = _to_float(raw_power.get("value"), -1.0)
        if energy_uj < 0:
            return None, prev_sample
        ts = _to_float(raw_power.get("timestamp"), now_ts)
        if ts <= 0:
            ts = now_ts
        sample = (ts, energy_uj)
        if prev_sample is None:
            return None, sample
        prev_ts, prev_uj = prev_sample
        dt = ts - prev_ts
        if dt < 0.5:
            dt = now_ts - prev_ts
        d_uj = energy_uj - prev_uj
        if dt >= 0.5 and d_uj >= 0:
            watts = round(d_uj / (dt * 1_000_000.0), 1)
            if 0.0 <= watts <= 1000.0:
                return watts, sample
        return None, sample

    return None, prev_sample


def maybe_json(value: Any) -> Any:
    """Decode JSON-encoded strings safely; return original value otherwise."""
    if isinstance(value, str):
        stripped = value.strip()
        if stripped.startswith(("{", "[")):
            try:
                return json.loads(stripped)
            except json.JSONDecodeError:
                return value
    return value


def _to_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _to_int(val: Any, default: int = 0) -> int:
    if val is None or val == "":
        return default
    try:
        return int(float(val))
    except (TypeError, ValueError):
        return default


def _first_present(*values: Any) -> Any:
    """Return the first value that is not None and not an empty string."""
    for val in values:
        if val is not None and val != "":
            return val
    return None


def sanitize_hardware_model(value: Any) -> str:
    """Validate and clean a hardware model string, rejecting shell stderr or OEM placeholders."""
    if not isinstance(value, str):
        return ""
    text = value.strip()
    if not text or "\n" in text or "\r" in text:
        return ""
    low = text.lower()
    if any(
        err in low
        for err in (
            "cat:",
            "no such file",
            "/proc/",
            "/sys/",
            "permission denied",
            "command not found",
            "error:",
            "not found",
        )
    ):
        return ""
    if low in (
        "unknown",
        "none",
        "n/a",
        "default string",
        "to be filled by o.e.m.",
        "system product name",
    ):
        return ""
    return text


def is_corrupted_title(value: Any) -> bool:
    """Return True if a stored title contains shell stderr noise (e.g. legacy /proc errors)."""
    if not isinstance(value, str):
        return False
    text = value.strip()
    if not text:
        return False
    if "\n" in text or "\r" in text:
        return True
    low = text.lower()
    return any(
        err in low
        for err in (
            "cat:",
            "no such file",
            "/proc/",
            "/sys/",
            "permission denied",
            "command not found",
        )
    )


def _clean_version(value: Any) -> str:
    """Extract and clean a version string from scalar or dict responses."""
    if isinstance(value, dict):
        value = value.get("version") or value.get("current_version") or ""
    if value is None:
        return ""
    text = str(value).strip()
    if text.lower() in ("", "unknown", "none", "null", "n/a"):
        return ""
    return text


def extract_localized_title(raw_title: Any, fallback: str = "") -> str:
    """Extract a human-readable localized title from CasaOS/ZimaOS app metadata."""
    val = maybe_json(raw_title)
    if isinstance(val, dict):
        for key in ("custom", "en_us", "en_US", "id_id", "id_ID", "default"):
            item = val.get(key)
            if isinstance(item, str) and item.strip():
                return item.strip()
        for item in val.values():
            if isinstance(item, str) and item.strip():
                return item.strip()
        return fallback
    if isinstance(val, str):
        text = val.strip()
        if text.startswith("{") and ":" in text:
            m = re.search(r'(?:custom|en_us|en_US|id_id|id_ID)\s*:\s*"([^"]+)"', text)
            if m:
                return m.group(1).strip()
            m2 = re.search(r':\s*"([^"]+)"', text)
            if m2:
                return m2.group(1).strip()
        return text or fallback
    return fallback


def normalize_utilization(raw: dict[str, Any] | None) -> dict[str, Any]:
    """Normalize `/v1/sys/utilization` payload (dict or JSON-stringified fields)."""
    raw = raw or {}
    cpu_raw = maybe_json(raw.get("cpu") if "cpu" in raw else raw.get("sys_cpu"))
    mem_raw = maybe_json(raw.get("mem") if "mem" in raw else raw.get("sys_mem"))
    net_raw = maybe_json(raw.get("net") if "net" in raw else raw.get("sys_net"))
    disk_raw = maybe_json(raw.get("sys_disk") if "sys_disk" in raw else raw.get("disk"))
    usb_raw = maybe_json(raw.get("sys_usb") if "sys_usb" in raw else raw.get("usb"))
    gpu_raw = maybe_json(raw.get("gpu"))

    cpu: dict[str, Any] = cpu_raw if isinstance(cpu_raw, dict) else {}
    pct_val = cpu.get("percent")
    if isinstance(pct_val, list):
        nums = [_to_float(x) for x in pct_val]
        cpu_pct = round(sum(nums) / len(nums), 1) if nums else 0.0
    else:
        cpu_pct = round(_to_float(pct_val), 1)

    temp_raw = _to_float(cpu.get("temperature"), 0.0)
    cpu_temp = round(temp_raw, 1) if temp_raw > 0 else None

    mem: dict[str, Any] = mem_raw if isinstance(mem_raw, dict) else {}
    mem_total = _to_float(mem.get("total"))
    mem_used = _to_float(mem.get("used"))
    mem_avail = _to_float(mem.get("available") or mem.get("free"))
    mem_pct = _to_float(mem.get("usedPercent"))
    if mem_pct <= 0 and mem_total > 0 and mem_used > 0:
        mem_pct = (mem_used / mem_total) * 100.0

    sys_usb_norm: list[Any]
    if isinstance(usb_raw, list):
        sys_usb_norm = usb_raw
    elif isinstance(usb_raw, dict):
        nested_usb = usb_raw.get("devices") if isinstance(usb_raw.get("devices"), list) else usb_raw.get("disks")
        if isinstance(nested_usb, list):
            sys_usb_norm = nested_usb
        elif usb_raw and all(isinstance(v, dict) for v in usb_raw.values()):
            sys_usb_norm = list(usb_raw.values())
        else:
            sys_usb_norm = []
    else:
        sys_usb_norm = []

    return {
        "cpu": {
            "percent": cpu_pct,
            "cores": _to_int(cpu.get("num"), 0),
            "model": str(cpu.get("model") or ""),
            "temperature": cpu_temp,
            "power": cpu.get("power"),
        },
        "memory": {
            "used_pct": round(mem_pct, 1),
            "total_bytes": int(mem_total),
            "used_bytes": int(mem_used),
            "available_bytes": int(mem_avail),
            "total_gb": round(mem_total / _BYTES_PER_GB, 2) if mem_total > 0 else 0.0,
            "used_gb": round(mem_used / _BYTES_PER_GB, 2) if mem_used > 0 else 0.0,
            "available_gb": round(mem_avail / _BYTES_PER_GB, 2) if mem_avail > 0 else 0.0,
        },
        "net": net_raw if isinstance(net_raw, list) else [],
        "sys_disk": disk_raw if isinstance(disk_raw, dict) else {},
        "sys_usb": sys_usb_norm,
        "gpu": gpu_raw,
    }


def _is_physical_iface(name: str) -> bool:
    low = name.strip().lower()
    if not low:
        return False
    return not any(low == p or low.startswith(p) for p in _VIRTUAL_IFACE_PREFIXES)


def compute_network_rates(
    net_list: list[Any],
    prev_counters: dict[str, tuple[float, int, int]] | None,
    now_ts: float,
) -> tuple[float, float, float, float, dict[str, tuple[float, int, int]], list[dict[str, Any]]]:
    """Compute live RX/TX rates in Mb/s across physical network interfaces."""
    prev = prev_counters or {}
    parsed: list[dict[str, Any]] = []
    for item in net_list:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        rx_total = _to_int(item.get("bytesRecv") or item.get("bytes_recv"))
        tx_total = _to_int(item.get("bytesSent") or item.get("bytes_sent"))
        state = str(item.get("state") or "").strip().lower()
        sample_ts = _to_float(item.get("time"), now_ts)
        if sample_ts <= 0:
            sample_ts = now_ts
        parsed.append(
            {
                "name": name,
                "state": state or "unknown",
                "rx_bytes": rx_total,
                "tx_bytes": tx_total,
                "physical": _is_physical_iface(name),
                "ts": sample_ts,
            }
        )

    candidates = [i for i in parsed if i["physical"]]
    if not candidates:
        candidates = [i for i in parsed if i["name"].lower() != "lo"]

    active = [i for i in candidates if i["state"] in ("up", "unknown", "")]
    if not active:
        active = candidates

    new_counters: dict[str, tuple[float, int, int]] = {}
    total_rx_bps = 0.0
    total_tx_bps = 0.0

    for item in active:
        name = item["name"]
        ts = item["ts"]
        rx = item["rx_bytes"]
        tx = item["tx_bytes"]
        new_counters[name] = (ts, rx, tx)
        if name in prev:
            prev_ts, prev_rx, prev_tx = prev[name]
            dt = ts - prev_ts
            if dt < 0.5:
                dt = now_ts - prev_ts
            if dt >= 0.5:
                d_rx = rx - prev_rx
                d_tx = tx - prev_tx
                if d_rx >= 0:
                    total_rx_bps += d_rx / dt
                if d_tx >= 0:
                    total_tx_bps += d_tx / dt

    down_mbps = round((total_rx_bps * 8.0) / 1_000_000.0, 2)
    up_mbps = round((total_tx_bps * 8.0) / 1_000_000.0, 2)
    return down_mbps, up_mbps, round(total_rx_bps, 1), round(total_tx_bps, 1), new_counters, active


def _parse_disk_health(val: Any) -> bool:
    if isinstance(val, bool):
        return val
    low = str(val or "").strip().lower()
    if not low:
        return True
    if low in ("false", "fail", "failed", "unhealthy", "bad", "error", "0"):
        return False
    return True


def normalize_disks(raw_disks: Any) -> list[dict[str, Any]]:
    """Normalize physical disk telemetry from `/v2/local_storage/disk` or `/v1/disks`."""
    if isinstance(raw_disks, dict):
        items: list[Any] = []
        for key in ("disks", "disk", "drives", "drive", "items", "data"):
            if isinstance(raw_disks.get(key), list):
                items = raw_disks[key]
                break
    elif isinstance(raw_disks, list):
        items = raw_disks
    else:
        items = []

    disks: list[dict[str, Any]] = []
    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            continue
        raw_path = str(item.get("path") or item.get("device") or "").strip()
        raw_name = str(item.get("name") or item.get("disk_name") or "").strip()
        name = raw_name or (raw_path.rsplit("/", 1)[-1] if "/" in raw_path else "") or f"disk{idx}"
        path = raw_path or f"/dev/{name}"
        size_bytes = _to_int(item.get("size") or item.get("total_size") or item.get("capacity"))
        smart = item.get("smart") if isinstance(item.get("smart"), dict) else {}
        temp_val = _to_float(item.get("temperature") or item.get("temp") or smart.get("temperature"), 0.0)
        temp = int(round(temp_val)) if temp_val > 0 else None
        if "health" in item:
            health_raw = item["health"]
        elif "smart_status" in item:
            health_raw = item["smart_status"]
        else:
            health_raw = item.get("healthy", smart.get("health"))
        healthy = _parse_disk_health(health_raw)
        disk_type = str(
            item.get("disk_type") or item.get("tran") or item.get("bus") or item.get("type") or "Disk"
        ).upper()
        if disk_type == "SATA" and item.get("rota") is False:
            disk_type = "SSD"
        elif disk_type == "SATA" and item.get("rota") is True:
            disk_type = "HDD"
        disk_interface = str(item.get("disk_interface") or "").strip()
        vendor = str(item.get("vendor") or "").strip()
        fs_type = str(item.get("fs_type") or "").strip()
        if (
            "nvme" in disk_interface.lower()
            or "/dev/nvme" in path.lower()
            or name.lower().startswith("nvme")
        ):
            disk_type = "NVME"

        raw_model = str(item.get("model") or "").strip()
        if raw_model.lower() in ("", "system") and vendor:
            model = f"{vendor} {disk_interface or disk_type}".strip()
        else:
            model = raw_model or name

        power_on_hours = _to_int(item.get("power_on_hours"), 0) or None
        pct_used_raw = item.get("percentage_used")
        percentage_used = (
            _to_int(pct_used_raw, -1)
            if pct_used_raw is not None and pct_used_raw != ""
            else None
        )
        if percentage_used is not None and percentage_used < 0:
            percentage_used = None

        serial_clean = str(item.get("serial") or "").strip()
        serial_low = serial_clean.lower()
        use_serial = (
            bool(serial_clean)
            and serial_low not in ("unknown", "none", "n/a", "na", "null", "0", "***redacted***")
            and not all(ch == "0" for ch in serial_clean)
        )
        uid = slugify_id(serial_clean if use_serial else (path or name))
        disks.append(
            {
                "id": uid,
                "name": name,
                "path": path,
                "model": model,
                "vendor": vendor,
                "serial": serial_clean,
                "disk_type": disk_type,
                "disk_interface": disk_interface,
                "fs_type": fs_type,
                "size_bytes": size_bytes,
                "size_gb": round(size_bytes / _BYTES_PER_GB, 1) if size_bytes > 0 else 0.0,
                "temperature": temp,
                "healthy": healthy,
                "health_status": "Healthy" if healthy else "Unhealthy",
                "need_format": bool(item.get("need_format", False)),
                "power_on_hours": power_on_hours,
                "percentage_used": percentage_used,
            }
        )
    return disks


def _extract_disks_from_storages(v2_storages: list[Any] | None) -> list[dict[str, Any]]:
    """Fallback to extract member disks nested under `/v2/local_storage/storages`."""
    candidates: list[dict[str, Any]] = []
    seen_keys: set[str] = set()
    for pool in v2_storages or []:
        if not isinstance(pool, dict):
            continue
        for key in ("disks", "devices"):
            nested = pool.get(key)
            if not isinstance(nested, list):
                continue
            for item in nested:
                if not isinstance(item, dict):
                    continue
                path_str = str(item.get("path") or item.get("device") or "").strip()
                has_disk_meta = path_str.startswith("/dev/") or bool(item.get("serial") or item.get("model"))
                if not has_disk_meta:
                    continue
                dedupe_key = path_str or str(item.get("serial") or item.get("name") or "")
                if dedupe_key and dedupe_key in seen_keys:
                    continue
                if dedupe_key:
                    seen_keys.add(dedupe_key)
                candidates.append(item)
    return normalize_disks(candidates)


def normalize_storages(
    v2_list: list[Any] | None,
    v1_list: list[Any] | None,
    merges: Any = None,
    sys_disk: dict[str, Any] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Normalize mounted storage pools/volumes and compute aggregate storage totals."""
    volumes: list[dict[str, Any]] = []
    seen_mounts: set[str] = set()

    def _add_volume(
        name: str,
        mount_point: str,
        path: str,
        fs_type: str,
        total_b: float,
        used_b: float,
        free_b: float,
        pct: float,
        healthy: bool,
        is_system: bool,
    ) -> None:
        key = mount_point or path or name
        if not key or key in seen_mounts:
            return
        seen_mounts.add(key)
        if total_b <= 0 and (used_b + free_b) > 0:
            total_b = used_b + free_b
        if free_b <= 0 and total_b > used_b:
            free_b = max(0.0, total_b - used_b)
        if used_b <= 0 and total_b > free_b:
            used_b = max(0.0, total_b - free_b)
        if pct <= 0 and total_b > 0:
            pct = (used_b / total_b) * 100.0
        volumes.append(
            {
                "id": slugify_id(key),
                "name": name or mount_point or path,
                "mount_point": mount_point,
                "path": path,
                "fs_type": fs_type,
                "total_bytes": int(total_b),
                "used_bytes": int(used_b),
                "free_bytes": int(free_b),
                "total_gb": round(total_b / _BYTES_PER_GB, 2) if total_b > 0 else 0.0,
                "used_gb": round(used_b / _BYTES_PER_GB, 2) if used_b > 0 else 0.0,
                "free_gb": round(free_b / _BYTES_PER_GB, 2) if free_b > 0 else 0.0,
                "used_pct": round(pct, 1),
                "healthy": healthy,
                "is_system": is_system,
            }
        )

    for item in v2_list or []:
        if not isinstance(item, dict):
            continue
        ext = item.get("extensions") if isinstance(item.get("extensions"), dict) else {}
        mount = str(item.get("mount_point") or item.get("path") or "")
        name = str(item.get("name") or item.get("label") or mount or "Storage")
        path = str(item.get("path") or mount)
        fs_type = str(item.get("fs_type") or item.get("type") or "")
        total_b = _to_float(
            _first_present(
                item.get("total_size"),
                item.get("size"),
                item.get("total"),
                item.get("capacity"),
                ext.get("total_size"),
                ext.get("size"),
                ext.get("total"),
                ext.get("capacity"),
            )
        )
        used_b = _to_float(
            _first_present(
                item.get("used_size"),
                item.get("used"),
                ext.get("used_size"),
                ext.get("used"),
            )
        )
        free_b = _to_float(
            _first_present(
                item.get("free_size"),
                item.get("avail"),
                item.get("available"),
                item.get("free"),
                ext.get("free_size"),
                ext.get("avail"),
                ext.get("available"),
                ext.get("free"),
            )
        )
        pct = _to_float(
            _first_present(
                item.get("usage_percentage"),
                item.get("used_percent"),
                item.get("percent"),
                ext.get("usage_percentage"),
                ext.get("used_percent"),
                ext.get("percent"),
            )
        )
        health_raw = item["health"] if "health" in item else ext.get("health", True)
        healthy = _parse_disk_health(health_raw)
        is_sys = bool(item.get("is_system", mount == "/"))
        if total_b <= 0 and used_b <= 0 and free_b <= 0:
            children = item.get("children")
            if isinstance(children, list) and children:
                for child in children:
                    if not isinstance(child, dict):
                        continue
                    c_mount = str(child.get("mount_point") or child.get("path") or "")
                    c_name = str(child.get("label") or child.get("name") or name or c_mount or "Storage")
                    c_path = str(child.get("path") or c_mount)
                    c_fs = str(child.get("fs_type") or child.get("type") or fs_type)
                    c_tot = _to_float(
                        child.get("total_size") or child.get("size") or child.get("total") or child.get("capacity")
                    )
                    c_used = _to_float(child.get("used_size") or child.get("used"))
                    c_free = _to_float(
                        child.get("free_size") or child.get("avail") or child.get("available") or child.get("free")
                    )
                    c_pct = _to_float(child.get("usage_percentage") or child.get("used_percent") or child.get("percent"))
                    if c_tot <= 0 and c_used <= 0 and c_free <= 0:
                        continue
                    _add_volume(
                        c_name,
                        c_mount,
                        c_path,
                        c_fs,
                        c_tot,
                        c_used,
                        c_free,
                        c_pct,
                        _parse_disk_health(child.get("health", healthy)),
                        bool(child.get("is_system", c_mount == "/")),
                    )
            continue
        _add_volume(name, mount, path, fs_type, total_b, used_b, free_b, pct, healthy, is_sys)

    for item in v1_list or []:
        if not isinstance(item, dict):
            continue
        children = item.get("children")
        if isinstance(children, list) and children:
            parent_name = str(item.get("disk_name") or "")
            for child in children:
                if not isinstance(child, dict):
                    continue
                mount = str(child.get("mount_point") or child.get("path") or "")
                label = str(child.get("label") or child.get("drive_name") or parent_name or mount)
                path = str(child.get("path") or mount)
                fs_type = str(child.get("type") or "")
                total_b = _to_float(child.get("size"))
                used_b = _to_float(child.get("used"))
                free_b = _to_float(child.get("avail"))
                _add_volume(label, mount, path, fs_type, total_b, used_b, free_b, 0.0, True, mount == "/")
        else:
            mount = str(item.get("mount_point") or item.get("path") or "")
            label = str(item.get("label") or item.get("disk_name") or mount)
            path = str(item.get("path") or mount)
            fs_type = str(item.get("type") or "")
            total_b = _to_float(item.get("size"))
            used_b = _to_float(item.get("used"))
            free_b = _to_float(item.get("avail"))
            _add_volume(label, mount, path, fs_type, total_b, used_b, free_b, 0.0, True, mount == "/")

    if not volumes and isinstance(sys_disk, dict) and sys_disk:
        total_b = _to_float(sys_disk.get("size"))
        used_b = _to_float(sys_disk.get("used"))
        free_b = _to_float(sys_disk.get("avail"))
        healthy = _parse_disk_health(sys_disk.get("health", True))
        if total_b > 0:
            _add_volume("System", "/", "/", "", total_b, used_b, free_b, 0.0, healthy, True)

    # Aggregate summary: prefer non-system / /DATA pools when both system & data pools exist
    data_vols = [v for v in volumes if not v["is_system"] or v["mount_point"] == "/DATA"]
    summary_pool = data_vols if data_vols else volumes

    # Avoid double-counting MergerFS (/DATA) + underlying /media/* branches if both are listed
    merge_sources: set[str] = set()
    if isinstance(merges, list):
        for m in merges:
            if isinstance(m, dict):
                for src in m.get("source_volume_uuids") or m.get("source_base_paths") or []:
                    merge_sources.add(str(src))
    if any(v["mount_point"] == "/DATA" for v in summary_pool) and len(summary_pool) > 1 and merge_sources:
        filtered = [v for v in summary_pool if v["mount_point"] == "/DATA" or v["mount_point"] not in merge_sources]
        if filtered:
            summary_pool = filtered

    total_bytes = sum(v["total_bytes"] for v in summary_pool)
    used_bytes = sum(v["used_bytes"] for v in summary_pool)
    free_bytes = sum(v["free_bytes"] for v in summary_pool)
    used_pct = round((used_bytes / total_bytes) * 100.0, 1) if total_bytes > 0 else 0.0

    summary = {
        "total_bytes": total_bytes,
        "used_bytes": used_bytes,
        "free_bytes": free_bytes,
        "total_gb": round(total_bytes / _BYTES_PER_GB, 2) if total_bytes > 0 else 0.0,
        "used_gb": round(used_bytes / _BYTES_PER_GB, 2) if used_bytes > 0 else 0.0,
        "free_gb": round(free_bytes / _BYTES_PER_GB, 2) if free_bytes > 0 else 0.0,
        "used_pct": used_pct,
        "healthy": all(v["healthy"] for v in volumes) if volumes else True,
        "volume_count": len(volumes),
    }
    return volumes, summary


def normalize_raids(raw_raid: Any) -> list[dict[str, Any]]:
    """Normalize `/v2/local_storage/raid` response."""
    if isinstance(raw_raid, dict):
        arrays = raw_raid.get("arrays") or raw_raid.get("raids") or raw_raid.get("data") or []
    elif isinstance(raw_raid, list):
        arrays = raw_raid
    else:
        arrays = []

    raids: list[dict[str, Any]] = []
    for idx, item in enumerate(arrays):
        if not isinstance(item, dict):
            continue
        device = str(item.get("device") or item.get("name") or f"md{idx}")
        name = str(item.get("name") or device.rsplit("/", 1)[-1] or f"RAID {idx}")
        level = str(item.get("level") or item.get("raid_level") or "raid").lower()
        state = str(item.get("state") or item.get("status") or "unknown").lower()
        healthy = not any(bad in state for bad in ("degraded", "fail", "fault", "error", "inactive"))
        size_b = _to_int(item.get("size") or item.get("total_size"))
        sync_raw = item.get("sync_progress") or item.get("resync_progress") or item.get("progress")
        sync_progress = round(_to_float(sync_raw), 1) if sync_raw is not None else None

        members: list[dict[str, str]] = []
        for dev in item.get("devices") or []:
            if isinstance(dev, dict):
                members.append(
                    {
                        "name": str(dev.get("name") or dev.get("path") or ""),
                        "path": str(dev.get("path") or ""),
                        "state": str(dev.get("state") or ""),
                    }
                )
            elif isinstance(dev, str):
                members.append({"name": dev, "path": dev, "state": ""})

        raids.append(
            {
                "id": slugify_id(device),
                "name": name,
                "device": device,
                "level": level.upper(),
                "state": state,
                "healthy": healthy,
                "size_gb": round(size_b / _BYTES_PER_GB, 1) if size_b > 0 else 0.0,
                "raid_devices": _to_int(item.get("raid_devices"), len(members)),
                "active_devices": _to_int(item.get("active_devices"), len(members)),
                "spare_devices": _to_int(item.get("spare_devices"), 0),
                "sync_progress": sync_progress,
                "members": members,
            }
        )
    return raids


def _build_app_web_url(
    scheme: str,
    hostname: str,
    port: str,
    index: str,
    display_host: str,
) -> str | None:
    host = hostname.strip() or display_host.split(":")[0]
    p = str(port or "").strip()
    if not p:
        return None
    sch = scheme.strip() or "http"
    idx = str(index or "").strip().lstrip("/")
    base = f"{sch}://{host}:{p}"
    return f"{base}/{idx}" if idx else base


def normalize_apps(bundle: dict[str, Any] | None, display_host: str) -> list[dict[str, Any]]:
    """Merge appgrid, compose list, upgradable list, and container stats."""
    bundle = bundle or {}
    appgrid = bundle.get("appgrid") or []
    compose = bundle.get("compose") or {}
    upgradable = bundle.get("upgradable") or []
    usage = bundle.get("usage")

    upgradable_ids: set[str] = set()
    for u in upgradable:
        if isinstance(u, dict):
            uid = str(u.get("store_app_id") or u.get("id") or u.get("name") or "").strip()
            if uid:
                upgradable_ids.add(uid)

    usage_by_name: dict[str, dict[str, float]] = {}
    if isinstance(usage, list):
        for stat in usage:
            if not isinstance(stat, dict):
                continue
            cname = str(stat.get("name") or stat.get("id") or "").lstrip("/").strip()
            if cname:
                usage_by_name[cname] = {
                    "cpu_pct": round(_to_float(stat.get("cpu") or stat.get("cpu_percent")), 1),
                    "mem_mb": round(_to_float(stat.get("mem") or stat.get("memory")) / _BYTES_PER_MB, 1)
                    if _to_float(stat.get("mem") or stat.get("memory")) > 100_000
                    else round(_to_float(stat.get("mem") or stat.get("memory")), 1),
                }
    elif isinstance(usage, dict):
        for k, stat in usage.items():
            if isinstance(stat, dict):
                usage_by_name[str(k).lstrip("/")] = {
                    "cpu_pct": round(_to_float(stat.get("cpu") or stat.get("cpu_percent")), 1),
                    "mem_mb": round(_to_float(stat.get("mem") or stat.get("memory")), 1),
                }

    apps_map: dict[str, dict[str, Any]] = {}

    for item in appgrid:
        if not isinstance(item, dict):
            continue
        app_id = str(item.get("name") or item.get("store_app_id") or "").strip()
        if not app_id:
            continue
        app_type = str(item.get("app_type") or "v2app").lower()
        status = str(item.get("status") or "unknown").lower()
        title = extract_localized_title(item.get("title"), fallback=app_id)
        store_id = str(item.get("store_app_id") or app_id)
        port = str(item.get("port") or "").strip()
        scheme = str(item.get("scheme") or "http").strip()
        hostname = str(item.get("hostname") or "").strip()
        index = str(item.get("index") or "").strip()
        stats = usage_by_name.get(app_id, {})

        apps_map[app_id] = {
            "id": app_id,
            "store_app_id": store_id,
            "title": title,
            "app_type": app_type,
            "controllable": app_type != "link",
            "status": status,
            "running": status == "running",
            "icon": str(item.get("icon") or ""),
            "image": str(item.get("image") or ""),
            "port": port,
            "web_url": _build_app_web_url(scheme, hostname, port, index, display_host),
            "update_available": (app_id in upgradable_ids) or (store_id in upgradable_ids),
            "cpu_pct": stats.get("cpu_pct"),
            "mem_mb": stats.get("mem_mb"),
        }

    if isinstance(compose, dict):
        for cid, cobj in compose.items():
            if not isinstance(cobj, dict):
                continue
            app_id = str(cid).strip()
            if not app_id:
                continue
            store_info = cobj.get("store_info") if isinstance(cobj.get("store_info"), dict) else {}
            title = extract_localized_title(store_info.get("title"), fallback=app_id)
            status = str(cobj.get("status") or "unknown").lower()
            update_avail = bool(cobj.get("update_available", False)) or (app_id in upgradable_ids)
            port = str(store_info.get("port_map") or "")
            scheme = str(store_info.get("scheme") or "http")
            hostname = str(store_info.get("hostname") or "")
            index = str(store_info.get("index") or "")
            stats = usage_by_name.get(app_id, {})

            if app_id in apps_map:
                existing = apps_map[app_id]
                if existing["status"] == "unknown" and status != "unknown":
                    existing["status"] = status
                    existing["running"] = status == "running"
                existing["update_available"] = existing["update_available"] or update_avail
                if not existing["icon"] and store_info.get("icon"):
                    existing["icon"] = str(store_info["icon"])
            else:
                apps_map[app_id] = {
                    "id": app_id,
                    "store_app_id": str(store_info.get("store_app_id") or app_id),
                    "title": title,
                    "app_type": "v2app",
                    "controllable": True,
                    "status": status,
                    "running": status == "running",
                    "icon": str(store_info.get("icon") or ""),
                    "image": "",
                    "port": port,
                    "web_url": _build_app_web_url(scheme, hostname, port, index, display_host),
                    "update_available": update_avail,
                    "cpu_pct": stats.get("cpu_pct"),
                    "mem_mb": stats.get("mem_mb"),
                }

    return sorted(apps_map.values(), key=lambda a: (not a["running"], a["title"].lower()))


def normalize_gpu(raw_gpu: Any) -> dict[str, Any] | None:
    """Normalize optional GPU metrics from `/v2/zimaos/gpu` or utilization."""
    item: dict[str, Any] | None = None
    if isinstance(raw_gpu, dict):
        matched_list_key = False
        for key in ("gpus", "devices", "gpu_list", "cards", "items", "data"):
            val = raw_gpu.get(key)
            if isinstance(val, list):
                matched_list_key = True
                if not val:
                    return None
                item = next((x for x in val if isinstance(x, dict)), None)
                break
        if not matched_list_key:
            item = raw_gpu
    elif isinstance(raw_gpu, list):
        if not raw_gpu:
            return None
        item = next((x for x in raw_gpu if isinstance(x, dict)), None)

    if not isinstance(item, dict) or not item:
        return None

    raw_name = str(item.get("name") or item.get("model") or "").strip()
    name = "" if raw_name.lower() in ("", "none", "unknown", "n/a") else raw_name
    if (item.get("count") == 0 or item.get("gpuCount") == 0) and not name:
        return None

    util = _first_present(
        item.get("utilization"),
        item.get("usage"),
        item.get("gpu_util"),
        item.get("percent"),
    )
    if util is None and not name:
        return None

    raw_temp = _first_present(item.get("temperature"), item.get("temp"))
    temp_val = _to_float(raw_temp, 0.0) if raw_temp is not None else 0.0
    return {
        "name": name or "GPU",
        "usage_pct": round(_to_float(util), 1),
        "temperature": round(temp_val, 1) if temp_val > 0 else None,
        "memory_used_mb": _to_int(_first_present(item.get("memory_used"), item.get("mem_used"))),
        "memory_total_mb": _to_int(_first_present(item.get("memory_total"), item.get("mem_total"))),
    }


def normalize_ups(raw_ups: dict[str, Any] | None) -> dict[str, Any] | None:
    """Normalize optional UPS telemetry from `/v2/zimaos/ups/*`."""
    if not raw_ups or not isinstance(raw_ups, dict):
        return None
    status = raw_ups.get("status")
    devices = raw_ups.get("devices")
    st_obj: dict[str, Any] = status if isinstance(status, dict) else {}

    dev_raw: list[Any] = []
    if isinstance(devices, list):
        dev_raw = devices
    elif isinstance(devices, dict):
        for key in ("devices", "ups", "list", "items", "data"):
            val = devices.get(key)
            if isinstance(val, list):
                dev_raw = val
                break
    dev_list = [d for d in dev_raw if isinstance(d, dict) and d]

    if not st_obj and not dev_list:
        return None
    if not dev_list and any(
        st_obj.get(k) is False for k in ("connected", "ups_connected", "present", "available", "enabled")
    ):
        return None

    first_dev = dev_list[0] if dev_list else {}
    battery = _first_present(
        st_obj.get("battery_charge"),
        st_obj.get("battery_percent"),
        st_obj.get("battery"),
        first_dev.get("battery_charge"),
        first_dev.get("battery"),
    )
    load = _first_present(
        st_obj.get("load"),
        st_obj.get("ups_load"),
        first_dev.get("load"),
    )
    runtime = _to_int(
        _first_present(
            st_obj.get("battery_runtime"),
            st_obj.get("runtime"),
            first_dev.get("battery_runtime"),
        ),
        0,
    ) or None

    ups_name_raw = str(
        first_dev.get("name")
        or first_dev.get("model")
        or st_obj.get("model")
        or st_obj.get("name")
        or st_obj.get("ups_model")
        or ""
    ).strip()
    ups_name = "" if ups_name_raw.lower() in ("", "none", "unknown", "n/a") else ups_name_raw

    raw_state = str(
        _first_present(
            st_obj.get("status"),
            st_obj.get("ups_status"),
            st_obj.get("state"),
            first_dev.get("status"),
        )
        or ""
    ).strip().lower()

    disconnected_states = (
        "none",
        "null",
        "unknown",
        "disconnected",
        "not_connected",
        "unavailable",
        "no_ups",
        "inactive",
        "disabled",
        "offline",
    )
    if (
        not dev_list
        and battery is None
        and load is None
        and runtime is None
        and not ups_name
        and (not raw_state or raw_state in disconnected_states)
    ):
        return None
    if not dev_list and raw_state in ("disconnected", "not_connected", "unavailable", "no_ups") and battery is None:
        return None

    state_str = raw_state or "online"
    online = not any(x in state_str for x in ("ob", "on_battery", "offline", "disconnect"))
    return {
        "name": ups_name or "UPS",
        "online": online,
        "status": state_str,
        "battery_pct": round(_to_float(battery), 1) if battery is not None else None,
        "load_pct": round(_to_float(load), 1) if load is not None else None,
        "runtime_sec": runtime,
    }


def normalize_vms(raw_vms: Any) -> list[dict[str, Any]]:
    """Normalize optional ZVM virtual machines from `/v2/virt_management/domain`."""
    if isinstance(raw_vms, dict):
        items = raw_vms.get("domains") or raw_vms.get("data") or []
    elif isinstance(raw_vms, list):
        items = raw_vms
    else:
        items = []
    vms: list[dict[str, Any]] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or item.get("uuid") or "").strip()
        if not name:
            continue
        state = str(item.get("state") or item.get("status") or "unknown").lower()
        vms.append(
            {
                "name": name,
                "uuid": str(item.get("uuid") or name),
                "state": state,
                "running": state in ("running", "active"),
                "cpu_cores": _to_int(item.get("cpu_cores") or item.get("vcpu"), 0),
                "memory_mb": _to_int(item.get("memory_mb") or item.get("memory"), 0),
            }
        )
    return vms


def normalize_usb_auto_mount(raw_val: Any) -> bool | None:
    """Parse `/v1/usb/usb-auto-mount` boolean or string state."""
    if raw_val is None:
        return None
    if isinstance(raw_val, bool):
        return raw_val
    if isinstance(raw_val, dict):
        raw_val = raw_val.get("state") if "state" in raw_val else raw_val.get("status")
    low = str(raw_val or "").strip().lower()
    if low in ("true", "on", "1", "enabled"):
        return True
    if low in ("false", "off", "0", "disabled"):
        return False
    return None


def _summarize_probe_value(
    val: Any,
    max_list: int = 3,
    max_str: int = 96,
    max_dict_keys: int = 8,
    depth: int = 0,
) -> Any:
    """Summarize deeply nested or large probe responses for compact HA notifications."""
    if isinstance(val, dict):
        if depth > 4:
            return "<object>"
        items_iter = list(val.items())
        out: dict[str, Any] = {}
        limit = len(items_iter) if depth == 0 else max_dict_keys
        for k, v in items_iter[:limit]:
            out[k] = _summarize_probe_value(
                v,
                max_list=max_list,
                max_str=max_str,
                max_dict_keys=max_dict_keys,
                depth=depth + 1,
            )
        if depth >= 1 and len(items_iter) > max_dict_keys:
            out["_more_keys"] = f"+{len(items_iter) - max_dict_keys} keys"
        return out
    if isinstance(val, list):
        if depth > 4:
            return f"<list({len(val)})>"
        items = [
            _summarize_probe_value(
                item,
                max_list=max_list,
                max_str=max_str,
                max_dict_keys=max_dict_keys,
                depth=depth + 1,
            )
            for item in val[:max_list]
        ]
        if len(val) > max_list:
            items.append(f"... (+{len(val) - max_list} more)")
        return items
    if isinstance(val, str) and len(val) > max_str:
        return val[:max_str] + "..."
    return val


class ZimaOSCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Coordinator managing ZimaOS polling, slow-cache refreshes, and control actions."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        client: ZimaOSClient,
    ) -> None:
        scan_interval = int(entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL))
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_{entry.entry_id}",
            update_interval=timedelta(seconds=scan_interval),
        )
        self.entry = entry
        self.client = client
        self._poll_count = 0
        self._slow_cache: dict[str, Any] = {}
        self._prev_net_counters: dict[str, tuple[float, int, int]] = {}
        self._prev_cpu_power: tuple[float, float] | None = None
        self._last_cpu_power_watts: float | None = None
        self._detected_iface: str = ""
        try:
            self._detected_mac: str = normalize_mac(str(entry.data.get(CONF_DETECTED_MAC) or ""))
        except ValueError:
            self._detected_mac = ""

    @property
    def _manual_wol_mac(self) -> str:
        raw = (
            self.entry.options.get(CONF_MAC_ADDRESS)
            or self.entry.data.get(CONF_MAC_ADDRESS)
            or ""
        )
        try:
            return normalize_mac(str(raw))
        except ValueError:
            return ""

    @property
    def wol_mac_source(self) -> str:
        """Return source of the Wake-on-LAN MAC: configured, auto_detected, or none."""
        if self._manual_wol_mac:
            return "configured"
        if self._detected_mac:
            return "auto_detected"
        try:
            if normalize_mac(str(self.entry.data.get(CONF_DETECTED_MAC) or "")):
                return "auto_detected"
        except ValueError:
            pass
        return "none"

    @property
    def wol_mac(self) -> str:
        """Return normalized Wake-on-LAN MAC address (manual override or auto-detected)."""
        manual = self._manual_wol_mac
        if manual:
            return manual
        if self._detected_mac:
            return self._detected_mac
        try:
            return normalize_mac(str(self.entry.data.get(CONF_DETECTED_MAC) or ""))
        except ValueError:
            return ""

    @property
    def wol_interface_name(self) -> str | None:
        """Return physical NIC name associated with auto-detected WoL MAC."""
        return self._detected_iface or None

    @property
    def wol_broadcast(self) -> str:
        """Return broadcast target IP for Wake-on-LAN packets."""
        raw = (
            self.entry.options.get(CONF_WOL_BROADCAST)
            or self.entry.data.get(CONF_WOL_BROADCAST)
            or DEFAULT_WOL_BROADCAST
        )
        return str(raw).strip() or DEFAULT_WOL_BROADCAST

    def invalidate_slow_cache(self) -> None:
        """Force slow-changing metadata to refresh on the next poll."""
        self._slow_cache.clear()
        self._poll_count = 0

    async def _async_update_data(self) -> dict[str, Any]:
        """Fetch telemetry from ZimaOS APIs."""
        is_slow_cycle = (self._poll_count % SLOW_POLL_CYCLES == 0) or not self._slow_cache
        self._poll_count += 1

        try:
            util_raw = await self.client.get_utilization()
            disks_raw, storages_tuple, raid_raw, apps_bundle, usb_raw = await asyncio.gather(
                self.client.get_disks(),
                self.client.get_storages(),
                self.client.get_raid(),
                self.client.get_apps_bundle(include_slow=is_slow_cycle),
                self.client.get_usb_info(),
            )
            v2_storages, v1_storages, merges = storages_tuple

            if is_slow_cycle:
                (
                    hardware,
                    version,
                    device,
                    ota,
                    gpu_raw,
                    ups_raw,
                    vms_raw,
                    smb_raw,
                    health_services,
                    net_interfaces,
                    ssh_raw,
                ) = await asyncio.gather(
                    self.client.get_hardware_info(),
                    self.client.get_version_info(),
                    self.client.get_device_info(),
                    self.client.get_ota_info(),
                    self.client.get_gpu_info(),
                    self.client.get_ups_info(),
                    self.client.get_vms(),
                    self.client.get_smb_info(),
                    self.client.get_health_services(),
                    self.client.get_network_interfaces(),
                    self.client.get_ssh_status(),
                )
                self._slow_cache = {
                    "hardware": hardware,
                    "version": version,
                    "device": device,
                    "ota": ota,
                    "gpu_raw": gpu_raw,
                    "ups_raw": ups_raw,
                    "vms_raw": vms_raw,
                    "smb_raw": smb_raw,
                    "health_services": health_services,
                    "net_interfaces": net_interfaces,
                    "ssh_raw": ssh_raw,
                }
        except ZimaOSAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except ZimaOSRateLimitError as err:
            raise UpdateFailed(f"ZimaOS login rate limit: {err}") from err
        except ZimaOSConnectionError as err:
            raise UpdateFailed(f"Error communicating with ZimaOS: {err}") from err

        util = normalize_utilization(util_raw)
        now_mono = time.monotonic()
        cpu_watts, self._prev_cpu_power = compute_cpu_power_watts(
            util["cpu"].get("power"),
            self._prev_cpu_power,
            now_mono,
        )
        if cpu_watts is not None:
            self._last_cpu_power_watts = cpu_watts
        elif util["cpu"].get("power") is None:
            self._last_cpu_power_watts = None
        util["cpu"]["power_watts"] = cpu_watts if cpu_watts is not None else self._last_cpu_power_watts

        down_mbps, up_mbps, rx_bps, tx_bps, new_counters, active_ifaces = compute_network_rates(
            util["net"],
            self._prev_net_counters,
            now_mono,
        )
        self._prev_net_counters = new_counters

        disks = normalize_disks(disks_raw) or _extract_disks_from_storages(v2_storages)
        volumes, storage_summary = normalize_storages(
            v2_storages,
            v1_storages,
            merges=merges,
            sys_disk=util["sys_disk"],
        )
        raids = normalize_raids(raid_raw)

        # Preserve prior upgradable list when non-slow poll skips /apps/upgradable
        if apps_bundle.get("upgradable") is None and self.data:
            prev_upgradable_ids = [
                {"store_app_id": a["store_app_id"], "name": a["id"]}
                for a in self.data.get("apps", [])
                if a.get("update_available")
            ]
            apps_bundle["upgradable"] = prev_upgradable_ids

        apps = normalize_apps(apps_bundle, self.client.display_host)

        slow = self._slow_cache
        hardware = slow.get("hardware", {})
        version = slow.get("version", {})
        device = slow.get("device", {})
        ota = slow.get("ota", {})

        dev_cpu = device.get("cpu") if isinstance(device.get("cpu"), dict) else {}
        dev_cpu_model = sanitize_hardware_model(dev_cpu.get("model"))
        if dev_cpu_model and len(dev_cpu_model) > len(str(util["cpu"].get("model") or "")):
            util["cpu"]["model"] = dev_cpu_model
        if util["cpu"]["cores"] <= 0:
            dev_cores = _to_int(dev_cpu.get("cores") or dev_cpu.get("threads"), 0)
            if dev_cores > 0:
                util["cpu"]["cores"] = dev_cores
        util["cpu"]["threads"] = _to_int(dev_cpu.get("threads"), 0) or None
        util["cpu"]["frequency_ghz"] = str(dev_cpu.get("frequency") or "").strip() or None

        dev_mem = device.get("memory") if isinstance(device.get("memory"), dict) else {}
        util["memory"]["type"] = str(dev_mem.get("type") or "").strip() or None
        util["memory"]["frequency"] = str(dev_mem.get("frequency") or "").strip() or None
        util["memory"]["slots_used"] = _to_int(dev_mem.get("slots_used"), 0) or None

        ota_cur = ota.get("current", {}) if isinstance(ota, dict) else {}
        ota_lat = ota.get("latest", {}) if isinstance(ota, dict) else {}
        os_codename = str(ota_cur.get("code") or "").strip() or None
        release_note = str(ota_lat.get("release_note") or ota_cur.get("release_note") or "").strip() or None
        raw_dev_gpus = device.get("gpu")
        gpu_models = (
            [str(g).strip() for g in raw_dev_gpus if isinstance(g, str) and g.strip()]
            if isinstance(raw_dev_gpus, list)
            else []
        )

        os_version = (
            _clean_version(ota_cur.get("version"))
            or _clean_version(device.get("os_version"))
            or _clean_version(device.get("firmware_version"))
            or _clean_version(device.get("version"))
            or _clean_version(version.get("current_version"))
            or _clean_version(version.get("version"))
        )
        latest_version = (
            _clean_version(ota_lat.get("version"))
            or (_clean_version(version.get("version")) if isinstance(version.get("version"), dict) else "")
            or os_version
        )
        ota_notice = str(ota.get("notice") or "").strip().lower() if isinstance(ota, dict) else ""
        notice_has_update = ota_notice in ("normal-update", "important-update", "force-update")
        os_cmp = os_version.lstrip("vV")
        lat_cmp = latest_version.lstrip("vV")
        update_available = bool(
            notice_has_update
            or ota_lat.get("has_update")
            or version.get("need_update")
            or (os_cmp and lat_cmp and lat_cmp != os_cmp)
        )

        model = (
            sanitize_hardware_model(device.get("model"))
            or sanitize_hardware_model(device.get("device_model"))
            or sanitize_hardware_model(device.get("product_name"))
            or sanitize_hardware_model(device.get("hardware_model"))
            or sanitize_hardware_model(hardware.get("drive_model"))
            or DEFAULT_MODEL
        )
        hostname = str(
            device.get("hostname")
            or device.get("device_name")
            or device.get("name")
            or self.client.display_host
        ).strip()
        arch = str(device.get("arch") or hardware.get("arch") or "").strip()
        uptime_sec = _to_int(device.get("uptime"), 0)

        gpu = normalize_gpu(slow.get("gpu_raw") or util.get("gpu"))
        ups = normalize_ups(slow.get("ups_raw"))
        vms = normalize_vms(slow.get("vms_raw"))
        smb = slow.get("smb_raw") or {"shares": [], "connections": []}

        usb_disks = normalize_disks(usb_raw.get("disks") or util.get("sys_usb") or [])
        if not usb_disks:
            usb_disks = [
                d
                for d in disks
                if d.get("disk_type") == "USB" or "usb" in str(d.get("disk_interface") or "").lower()
            ]
        usb_auto_mount = normalize_usb_auto_mount(usb_raw.get("auto_mount"))

        disk_temps = [d["temperature"] for d in disks if d.get("temperature") is not None]
        disk_max_temp = max(disk_temps) if disk_temps else None

        detected_mac, detected_iface = extract_primary_mac(
            slow.get("net_interfaces"),
            host_ip=str(self.entry.data.get(CONF_HOST) or self.client.display_host or ""),
            active_ifaces=[str(i.get("name") or "") for i in active_ifaces],
        )
        if detected_mac:
            self._detected_mac = detected_mac
            self._detected_iface = detected_iface

        ssh_enabled = normalize_ssh_status(slow.get("ssh_raw"))
        ssh_host = extract_clean_host(
            str(self.entry.data.get(CONF_HOST) or self.client.display_host or "")
        )
        ssh_user = str(self.entry.data.get(CONF_USERNAME) or DEFAULT_USERNAME).strip()
        ssh_command = (
            f"ssh {ssh_user}@{ssh_host}"
            if (ssh_user and ssh_host)
            else (f"ssh {ssh_host}" if ssh_host else "")
        )
        web_terminal_url = (
            f"http://{ssh_host}:{DEFAULT_WEB_TERMINAL_PORT}" if ssh_host else ""
        )

        return {
            "online": True,
            "base_url": self.client.base_url or f"http://{self.entry.data.get(CONF_HOST, self.client.display_host)}",
            "system": {
                "hostname": hostname,
                "model": model,
                "arch": arch,
                "os_version": os_version or "Unknown",
                "latest_version": latest_version or os_version or "Unknown",
                "os_codename": os_codename,
                "release_note": release_note,
                "gpu_models": gpu_models,
                "update_available": update_available,
                "kernel_version": str(device.get("kernel_version") or ""),
                "serial_number": str(device.get("serial_number") or ""),
                "uptime_sec": uptime_sec if uptime_sec > 0 else None,
            },
            "cpu": util["cpu"],
            "memory": util["memory"],
            "network": {
                "download_mbps": down_mbps,
                "upload_mbps": up_mbps,
                "rx_bytes_per_sec": rx_bps,
                "tx_bytes_per_sec": tx_bps,
                "interfaces": active_ifaces,
            },
            "storage": {
                "summary": storage_summary,
                "volumes": volumes,
                "disks": disks,
                "raids": raids,
                "disk_max_temp": disk_max_temp,
                "raid_healthy": all(r["healthy"] for r in raids) if raids else True,
            },
            "usb": {
                "disks": usb_disks,
                "auto_mount": usb_auto_mount,
            },
            "apps": apps,
            "apps_running": sum(1 for a in apps if a["running"]),
            "apps_total": len(apps),
            "apps_upgradable": sum(1 for a in apps if a["update_available"]),
            "gpu": gpu,
            "ups": ups,
            "vms": vms,
            "vms_running": sum(1 for v in vms if v["running"]),
            "smb": smb,
            "health_services": slow.get("health_services"),
            "ssh": {
                "enabled": ssh_enabled,
                "port": DEFAULT_SSH_PORT,
                "host": ssh_host,
                "ssh_user": ssh_user,
                "ssh_command": ssh_command,
                "web_terminal_url": web_terminal_url,
            },
            "wol": {
                "configured": bool(self.wol_mac),
                "mac_source": self.wol_mac_source,
                "interface": self.wol_interface_name,
                "broadcast_address": self.wol_broadcast,
            },
        }

    # ------------------------------------------------------------------
    # Control Actions
    # ------------------------------------------------------------------

    def _find_app_type(self, app_id: str) -> str:
        for app in (self.data or {}).get("apps", []):
            if app.get("id") == app_id:
                return str(app.get("app_type") or "v2app")
        return "v2app"

    async def async_start_app(self, app_id: str) -> None:
        await self.client.set_compose_app_status(app_id, "start", self._find_app_type(app_id))
        await self.async_request_refresh()

    async def async_stop_app(self, app_id: str) -> None:
        await self.client.set_compose_app_status(app_id, "stop", self._find_app_type(app_id))
        await self.async_request_refresh()

    async def async_restart_app(self, app_id: str) -> None:
        await self.client.set_compose_app_status(app_id, "restart", self._find_app_type(app_id))
        await self.async_request_refresh()

    async def async_update_app(self, app_id: str) -> None:
        await self.client.update_compose_app(app_id)
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_set_usb_auto_mount(self, enabled: bool) -> None:
        await self.client.set_usb_auto_mount(enabled)
        await self.async_request_refresh()

    async def async_set_ssh(self, enabled: bool) -> None:
        await self.client.set_ssh_status(enabled)
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_reboot(self) -> None:
        await self.client.reboot()

    async def async_shutdown(self) -> None:
        await self.client.shutdown()

    async def async_wake(
        self,
        mac_address: str | None = None,
        broadcast: str | None = None,
    ) -> None:
        """Send a Wake-on-LAN magic packet to the ZimaOS NAS."""
        target_mac = normalize_mac(mac_address) if mac_address is not None else self.wol_mac
        if not target_mac:
            raise ValueError("Wake-on-LAN MAC address is not configured")
        await asyncio.to_thread(
            send_wol_magic_packet,
            target_mac,
            broadcast or self.wol_broadcast,
        )

    async def async_deep_probe(self, hass: HomeAssistant) -> dict[str, Any]:
        """Run read-only API probe and post redacted summary to HA notifications."""
        report = await self.client.deep_probe()
        results = report.get("results", {})
        ok_count = sum(1 for v in results.values() if v.get("ok"))
        lines = [
            f"**Base URL:** `{report.get('base_url')}`",
            f"**Endpoints OK:** {ok_count}/{len(results)}",
            "",
        ]
        for path, info in results.items():
            icon = "✅" if info.get("ok") else "⚠️"
            status = info.get("status")
            detail = "OK" if info.get("ok") else info.get("error", f"HTTP {status}")
            lines.append(f"- {icon} `{path}` (`{status}`): {detail}")

        ok_payloads = {
            path: _summarize_probe_value(redact_sensitive(info.get("data")))
            for path, info in results.items()
            if info.get("ok")
        }
        full_json = json.dumps(ok_payloads, indent=2, default=str)
        preview = (
            full_json[:14000] + "\n  /* ... truncated ... */"
            if len(full_json) > 14000
            else full_json
        )
        lines.extend(["", "```json", preview, "```"])

        persistent_notification.async_create(
            hass,
            "\n".join(lines),
            title="ZimaOS Deep API Probe",
            notification_id=f"{DOMAIN}_deep_probe_{self.entry.entry_id}",
        )
        return report
