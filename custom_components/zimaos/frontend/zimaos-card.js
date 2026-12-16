/**
 * ZimaOS Interactive Command Center Card & Visual Editor
 * Redesigned with Material Design 3 (M3) Expressive tokens:
 * spring physics, shape morphing, tonal surface containers,
 * wavy progress indicators, and scalloped cookie motifs.
 */

(() => {
  "use strict";

const DOMAIN = "zimaos";
const CARD_TAG = "zimaos-card";
const EDITOR_TAG = "zimaos-card-editor";
const CARD_VERSION = "1.1.0";

const DEFAULT_CONFIG = {
  type: `custom:${CARD_TAG}`,
  title: "",
  device_id: "",
  layout: "tabbed",
  default_tab: "overview",
  animations: true,
  show_resources: true,
  show_network: true,
  show_storage: true,
  show_apps: true,
  compact: false,
  max_apps: 12,
};

const PREVIEW_STATES = {
  _isPreview: true,
  systemInfo: {
    entity_id: "sensor.zimaos_info_system",
    state: "ZimaCube Pro",
    attributes: {
      entity_role: "system_info",
      entry_id: "preview",
      hostname: "ZimaCube",
      model: "ZimaCube Pro",
      arch: "amd64",
      os_version: "1.8.1",
      latest_version: "1.8.1",
      update_available: false,
      kernel_version: "6.18.9",
      base_url: "http://192.168.1.100",
      smb_shares_count: 3,
      smb_connections_count: 1,
      gpu: { name: "Intel Arc Graphics", usage_pct: 14, temperature: 44 },
      ups: { name: "APC Back-UPS", online: true, status: "OL", battery_pct: 100, load_pct: 18 },
      vms: [{ name: "HomeAssistant-OS", state: "running", running: true, cpu_cores: 2, memory_mb: 4096 }],
      services: [{ name: "zimaos", state: "active" }, { name: "docker", state: "active" }],
    },
  },
  systemOnline: {
    entity_id: "binary_sensor.zimaos_system_online",
    state: "on",
    attributes: { entity_role: "system_online", base_url: "http://192.168.1.100" },
  },
  osVersion: {
    entity_id: "sensor.zimaos_info_os_version",
    state: "1.8.1",
    attributes: { entity_role: "os_version", latest_version: "1.8.1", update_available: false },
  },
  osUpdate: {
    entity_id: "binary_sensor.zimaos_system_update_available",
    state: "off",
    attributes: { entity_role: "os_update" },
  },
  uptime: {
    entity_id: "sensor.zimaos_system_uptime",
    state: "452100",
    attributes: { entity_role: "uptime" },
  },
  cpuUsage: {
    entity_id: "sensor.zimaos_cpu_usage",
    state: "21.4",
    attributes: { entity_role: "cpu_usage", cores: 10, model: "intel", temperature: 47 },
  },
  cpuTemp: {
    entity_id: "sensor.zimaos_cpu_temperature",
    state: "47",
    attributes: { entity_role: "cpu_temperature" },
  },
  memoryUsage: {
    entity_id: "sensor.zimaos_memory_usage",
    state: "42.5",
    attributes: { entity_role: "memory_usage", used_gb: 13.6, total_gb: 32.0, available_gb: 18.4 },
  },
  storageUsage: {
    entity_id: "sensor.zimaos_storage_usage",
    state: "38.2",
    attributes: {
      entity_role: "storage_usage",
      used_gb: 1528.0,
      total_gb: 4000.0,
      free_gb: 2472.0,
      volumes: [
        { id: "data", name: "ZimaOS-HD", mount_point: "/DATA", fs_type: "ext4", used_gb: 1528, total_gb: 4000, free_gb: 2472, used_pct: 38.2, healthy: true, is_system: false },
        { id: "sys", name: "System", mount_point: "/", fs_type: "ext4", used_gb: 11.2, total_gb: 64.0, free_gb: 52.8, used_pct: 17.5, healthy: true, is_system: true },
      ],
      disks: [
        { id: "nvme0", name: "nvme0n1", path: "/dev/nvme0n1", model: "Samsung 980 PRO 1TB", disk_type: "NVME", size_gb: 931.5, temperature: 41, healthy: true },
        { id: "sda", name: "sda", path: "/dev/sda", model: "WD Red Plus 4TB", disk_type: "HDD", size_gb: 3726.0, temperature: 36, healthy: true },
        { id: "sdb", name: "sdb", path: "/dev/sdb", model: "WD Red Plus 4TB", disk_type: "HDD", size_gb: 3726.0, temperature: 35, healthy: true },
      ],
      raids: [
        { id: "md0", name: "md0", device: "/dev/md0", level: "RAID1", state: "clean", healthy: true, size_gb: 3726.0, raid_devices: 2, active_devices: 2, members: [{ name: "sda", state: "active sync" }, { name: "sdb", state: "active sync" }] },
      ],
      usb_disks: [],
    },
  },
  storageFree: {
    entity_id: "sensor.zimaos_storage_free_space",
    state: "2472.0",
    attributes: { entity_role: "storage_free" },
  },
  diskMaxTemp: {
    entity_id: "sensor.zimaos_disk_max_temperature",
    state: "41",
    attributes: { entity_role: "disk_max_temp" },
  },
  storageProblem: {
    entity_id: "binary_sensor.zimaos_storage_problem",
    state: "off",
    attributes: { entity_role: "storage_problem", unhealthy_disks: [] },
  },
  raidProblem: {
    entity_id: "binary_sensor.zimaos_raid_problem",
    state: "off",
    attributes: { entity_role: "raid_problem", degraded_arrays: [] },
  },
  netDownload: {
    entity_id: "sensor.zimaos_network_download",
    state: "112.4",
    attributes: { entity_role: "net_download", raw_bytes_per_sec: 14050000, interfaces: ["enp2s0"] },
    last_updated: "p1",
  },
  netUpload: {
    entity_id: "sensor.zimaos_network_upload",
    state: "24.8",
    attributes: { entity_role: "net_upload", raw_bytes_per_sec: 3100000, interfaces: ["enp2s0"] },
    last_updated: "p1",
  },
  appsRunning: {
    entity_id: "sensor.zimaos_apps_running",
    state: "3",
    attributes: {
      entity_role: "apps_running",
      total: 4,
      running: 3,
      stopped: 1,
      upgradable: 1,
      apps: [
        { id: "immich", title: "Immich", app_type: "v2app", controllable: true, status: "running", running: true, port: "2283", web_url: "http://192.168.1.100:2283", update_available: false, cpu_pct: 4.2, mem_mb: 680 },
        { id: "plex", title: "Plex Media Server", app_type: "v2app", controllable: true, status: "running", running: true, port: "32400", web_url: "http://192.168.1.100:32400/web", update_available: true, cpu_pct: 2.1, mem_mb: 420 },
        { id: "syncthing", title: "Syncthing", app_type: "v2app", controllable: true, status: "running", running: true, port: "8384", web_url: "http://192.168.1.100:8384", update_available: false, cpu_pct: 0.5, mem_mb: 95 },
        { id: "qbittorrent", title: "qBittorrent", app_type: "v2app", controllable: true, status: "exited", running: false, port: "8080", web_url: "http://192.168.1.100:8080", update_available: false, cpu_pct: 0, mem_mb: 0 },
      ],
    },
  },
  appsUpgradable: {
    entity_id: "sensor.zimaos_apps_updates_available",
    state: "1",
    attributes: { entity_role: "apps_upgradable", app_ids: ["plex"] },
  },
  gpuUsage: {
    entity_id: "sensor.zimaos_gpu_usage",
    state: "14",
    attributes: { entity_role: "gpu_usage", name: "Intel Arc Graphics", temperature: 44 },
  },
  upsBattery: {
    entity_id: "sensor.zimaos_ups_battery",
    state: "100",
    attributes: { entity_role: "ups_battery", name: "APC Back-UPS", status: "OL", load_pct: 18 },
  },
  upsOnline: {
    entity_id: "binary_sensor.zimaos_ups_power",
    state: "on",
    attributes: { entity_role: "ups_online", status: "OL" },
  },
  vmsRunning: {
    entity_id: "sensor.zimaos_vms_running",
    state: "1",
    attributes: { entity_role: "vms_running", total: 1 },
  },
  usbDrives: {
    entity_id: "sensor.zimaos_storage_usb_drives",
    state: "0",
    attributes: { entity_role: "usb_drives", drives: [] },
  },
  smbShares: {
    entity_id: "sensor.zimaos_network_smb_shares",
    state: "3",
    attributes: { entity_role: "smb_shares", connections: 1 },
  },
  usbAutoMount: {
    entity_id: "switch.zimaos_usb_auto_mount",
    state: "on",
    attributes: { entity_role: "usb_auto_mount" },
  },
  appSwitches: {},
  refreshButton: { entity_id: "button.zimaos_debug_refresh_data", state: "unknown", attributes: { entity_role: "refresh" } },
  rebootButton: { entity_id: "button.zimaos_system_reboot", state: "unknown", attributes: { entity_role: "reboot" } },
  shutdownButton: { entity_id: "button.zimaos_system_shutdown", state: "unknown", attributes: { entity_role: "shutdown" } },
};

function _esc(val) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _safeUrl(url) {
  const s = String(url || "").trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return "";
}

function _num(val, fallback = null) {
  if (val === null || val === undefined || val === "" || val === "unknown" || val === "unavailable") {
    return fallback;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function _fmtDuration(secVal) {
  const sec = _num(secVal);
  if (sec === null || sec <= 0) return null;
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}h ${h}j ${m}m`;
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m`;
}

function _fmtGb(gbVal) {
  const gb = _num(gbVal);
  if (gb === null) return "--";
  if (gb >= 1000) return `${(gb / 1024).toFixed(2)} TB`;
  if (gb >= 100) return `${gb.toFixed(0)} GB`;
  return `${gb.toFixed(1)} GB`;
}

function _fmtGbPair(usedVal, totalVal) {
  const u = _num(usedVal);
  const t = _num(totalVal);
  if (u === null || t === null || t <= 0) return "";
  if (t >= 1000 && u >= 1000) {
    return `${(u / 1024).toFixed(2)}/${(t / 1024).toFixed(2)} TB`;
  }
  if (t < 1000) {
    return `${u >= 100 ? u.toFixed(0) : u.toFixed(1)}/${t >= 100 ? t.toFixed(0) : t.toFixed(1)} GB`;
  }
  return `${_fmtGb(u)}/${_fmtGb(t)}`;
}

function _uiIconSvg(name, cls = "") {
  const icons = {
    update: '<path d="M12 4l-6 6h4v6h4v-6h4l-6-6zm-7 14v2h14v-2H5z" fill="currentColor"/>',
    clock: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 10.4l3.2 1.9-.8 1.4L11 13V7h2v5.4z" fill="currentColor"/>',
    refresh: '<path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.75 10h-2.1A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" fill="currentColor"/>',
    restart: '<path d="M12 5V2L8 6l4 4V7a5 5 0 1 1-4.9 6H5.02A7 7 0 1 0 12 5z" fill="currentColor"/>',
    power: '<path d="M11 3h2v9h-2V3zm4.9 2.6l-1.4 1.4A5 5 0 1 1 9.5 7L8.1 5.6a7 7 0 1 0 7.8 0z" fill="currentColor"/>',
    temp: '<path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0zM12 4a1 1 0 0 1 1 1v5h-2V5a1 1 0 0 1 1-1z" fill="currentColor"/>',
    disk: '<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zm8 2a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm0 5.5a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5zM7 17v1.5h3V17H7z" fill="currentColor"/>',
    gpu: '<path d="M4 6h14v10H4V6zm-2 2h1v6H2V8zm17 0h3v2h-3V8zm0 4h3v2h-3v-2zM7 9v4h4V9H7zm6 0v4h3V9h-3z" fill="currentColor"/>',
    ups: '<path d="M15.67 4H14V2h-4v2H8.33A1.33 1.33 0 0 0 7 5.33v15.34A1.33 1.33 0 0 0 8.33 22h7.34A1.33 1.33 0 0 0 17 20.67V5.33A1.33 1.33 0 0 0 15.67 4zM11 19v-4.5H9l4-7.5v4.5h2l-4 7.5z" fill="currentColor"/>',
    vm: '<path d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v9h16V6H4z" fill="currentColor"/>',
    open: '<path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z" fill="currentColor"/>',
    probe: '<path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" fill="currentColor"/>',
    down: '<path d="M11 4h2v10.2l3.6-3.6L18 12l-6 6-6-6 1.4-1.4 3.6 3.6V4z" fill="currentColor"/>',
    up: '<path d="M11 20h2V9.8l3.6 3.6L18 12l-6-6-6 6 1.4 1.4 3.6-3.6V20z" fill="currentColor"/>',
    check: '<path d="M9.55 17.65 4.9 13l1.4-1.4 3.25 3.25 7.45-7.45 1.4 1.4-8.85 8.85Z" fill="currentColor"/>',
    off: '<path d="M7 11h10v2H7v-2z" fill="currentColor"/>',
  };
  return `<svg class="ui-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || ""}</svg>`;
}

function _tabIconSvg(tabId) {
  const svgs = {
    overview: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6c.6 0 1-.4 1-1V4c0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1v8c0 .6.4 1 1 1zm0 8h6c.6 0 1-.4 1-1v-4c0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1v4c0 .6.4 1 1 1zm10 0h6c.6 0 1-.4 1-1v-8c0-.6-.4-1-1-1h-6c-.6 0-1 .4-1 1v8c0 .6.4 1 1 1zM13 4v4c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V4c0-.6-.4-1-1-1h-6c-.6 0-1 .4-1 1z" fill="currentColor"/></svg>',
    apps: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" fill="currentColor"/></svg>',
    storage: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 10h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zm2-7v2h2V7H6zm0 10v2h2v-2H6z" fill="currentColor"/></svg>',
    system: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm8.9 3-1.8-.3a7.2 7.2 0 0 0-.7-1.6l1.1-1.5a1 1 0 0 0-.1-1.3l-1.4-1.4a1 1 0 0 0-1.3-.1L15.2 6a7.2 7.2 0 0 0-1.6-.7L13.3 3.5a1 1 0 0 0-1-.8h-2a1 1 0 0 0-1 .8l-.3 1.8a7.2 7.2 0 0 0-1.6.7L5.9 4.9a1 1 0 0 0-1.3.1L3.2 6.4a1 1 0 0 0-.1 1.3L4.2 9.2a7.2 7.2 0 0 0-.7 1.6l-1.8.3a1 1 0 0 0-.8 1v2a1 1 0 0 0 .8 1l1.8.3a7.2 7.2 0 0 0 .7 1.6l-1.1 1.5a1 1 0 0 0 .1 1.3l1.4 1.4a1 1 0 0 0 1.3.1l1.5-1.1a7.2 7.2 0 0 0 1.6.7l.3 1.8a1 1 0 0 0 1 .8h2a1 1 0 0 0 1-.8l.3-1.8a7.2 7.2 0 0 0 1.6-.7l1.5 1.1a1 1 0 0 0 1.3-.1l1.4-1.4a1 1 0 0 0 .1-1.3L19.8 15a7.2 7.2 0 0 0 .7-1.6l1.8-.3a1 1 0 0 0 .8-1v-2a1 1 0 0 0-.8-1z" fill="currentColor"/></svg>',
  };
  return svgs[tabId] || "";
}

function _scallopedCookiePath(cx = 24, cy = 24, rBase = 20.0, amp = 2.2, lobes = 10) {
  const steps = 60;
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const r = rBase + amp * Math.cos(lobes * theta);
    pts.push([cx + r * Math.cos(theta), cy + r * Math.sin(theta)]);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[steps - 1], pts[0]);
  let d = `M ${start[0].toFixed(2)},${start[1].toFixed(2)}`;
  for (let i = 0; i < steps; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % steps];
    const m = mid(curr, next);
    d += ` Q ${curr[0].toFixed(2)},${curr[1].toFixed(2)} ${m[0].toFixed(2)},${m[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

const _COOKIE_PATH = _scallopedCookiePath();

function _nasSvg(online) {
  const containerFill = online ? "var(--md-sys-color-primary-container)" : "var(--md-sys-color-error-container)";
  const strokeColor = online ? "var(--md-sys-color-on-primary-container)" : "var(--md-sys-color-on-error-container)";
  const statusDot = online ? "var(--md-sys-color-secondary)" : "var(--md-sys-color-error)";
  return `
    <svg class="nas-badge" viewBox="0 0 48 48" aria-hidden="true">
      <g class="nas-cookie-bg">
        <path d="${_COOKIE_PATH}" fill="${containerFill}" />
      </g>
      <path d="M17.5 17 H30.5 L17.5 31 H30.5" fill="none" stroke="${strokeColor}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="38" cy="10" r="4.8" fill="var(--md-sys-color-surface)" />
      <circle cx="38" cy="10" r="3.2" fill="${statusDot}" />
    </svg>
  `;
}

function _driveBaySvg(toneColor, active) {
  return `
    <svg class="bay-svg" viewBox="0 0 40 28" aria-hidden="true">
      <rect x="2" y="2" width="36" height="24" rx="7" fill="var(--md-sys-color-surface-container-highest)" stroke="${toneColor}" stroke-width="1.8"/>
      <rect x="7" y="7" width="26" height="5" rx="2.5" fill="var(--md-sys-color-outline-variant)"/>
      <rect x="7" y="15" width="16" height="5" rx="2.5" fill="var(--md-sys-color-outline-variant)"/>
      <circle cx="30" cy="17.5" r="2.6" fill="${active ? toneColor : "var(--md-sys-color-on-surface-variant)"}"/>
    </svg>
  `;
}

function _smoothSparkSvg(values, stroke, fillId) {
  const pts = values.length >= 2 ? values : [0, ...(values.length ? values : [0])];
  const w = 160;
  const h = 40;
  const max = Math.max(1, ...pts);
  const step = w / Math.max(1, pts.length - 1);
  const coords = pts.map((v, i) => ({
    x: i * step,
    y: h - 6 - (Math.max(0, v) / max) * (h - 12),
  }));

  let linePath = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    linePath += ` C ${cx},${prev.y.toFixed(1)} ${cx},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
  const last = coords[coords.length - 1];

  return `
    <svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${stroke}" stop-opacity="0.28" />
          <stop offset="100%" stop-color="${stroke}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#${fillId})" />
      <path d="${linePath}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
      <circle class="spark-dot-halo" cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="6" fill="${stroke}" opacity="0.24" />
      <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.2" fill="${stroke}" />
    </svg>
  `;
}

function _radialGaugeSvg(pct, label, sub, tone) {
  const r = 24;
  const circ = 2 * Math.PI * r;
  const strokeVar = `var(--tone-${tone}, var(--md-sys-color-primary))`;
  const trackVar = `var(--md-sys-color-outline-variant)`;

  let trackSvg = `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${trackVar}" stroke-width="6" />`;
  let activeSvg = "";

  if (pct !== null) {
    const safe = Math.max(0, Math.min(100, pct));
    const activeLen = (safe / 100) * circ;
    if (safe >= 96) {
      trackSvg = "";
      activeSvg = `<circle class="gauge-arc" cx="32" cy="32" r="${r}" fill="none" stroke="${strokeVar}" stroke-width="6"
        stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${(circ * (1 - safe / 100)).toFixed(2)}"
        transform="rotate(-90 32 32)" />`;
    } else if (safe <= 2) {
      activeSvg = `<circle cx="32" cy="${32 - r}" r="3" fill="${strokeVar}" />`;
    } else {
      const gap = 9;
      const inactiveLen = circ - activeLen - gap * 2;
      const startDeg = -90 + ((activeLen + gap) / circ) * 360;
      trackSvg = inactiveLen > 2
        ? `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${trackVar}" stroke-width="6"
            stroke-linecap="round" stroke-dasharray="${inactiveLen.toFixed(2)} ${circ.toFixed(2)}"
            transform="rotate(${startDeg.toFixed(2)} 32 32)" />`
        : "";
      activeSvg = `<circle class="gauge-arc" cx="32" cy="32" r="${r}" fill="none" stroke="${strokeVar}" stroke-width="6"
        stroke-linecap="round" stroke-dasharray="${activeLen.toFixed(2)} ${circ.toFixed(2)}"
        transform="rotate(-90 32 32)" />`;
    }
  }

  return `
    <div class="gauge-card tone-${_esc(tone)}">
      <div class="gauge-wrap">
        <svg class="gauge-svg" viewBox="0 0 64 64" aria-hidden="true">
          ${trackSvg}
          ${activeSvg}
        </svg>
        <div class="gauge-text">
          <div class="gauge-val">${pct !== null ? `${Math.round(pct)}%` : "--"}</div>
          <div class="gauge-lbl">${_esc(label)}</div>
          ${sub ? `<div class="gauge-sub">${_esc(sub)}</div>` : ""}
        </div>
      </div>
    </div>
  `;
}

function _buildWavePath(totalW = 540, cy = 7, amp = 2.6, halfPeriod = 10) {
  let d = `M 0,${cy}`;
  const count = Math.ceil(totalW / halfPeriod);
  for (let i = 0; i < count; i += 1) {
    const xEnd = (i + 1) * halfPeriod;
    const xCtrl = i * halfPeriod + halfPeriod / 2;
    const yCtrl = i % 2 === 0 ? cy - amp : cy + amp;
    d += ` Q ${xCtrl},${yCtrl} ${xEnd},${cy}`;
  }
  return d;
}

const _WAVY_LINEAR_PATH = _buildWavePath(540, 7, 2.5, 10);

function _wavyBarHtml(pct, tone = "primary") {
  const safe = Math.max(0, Math.min(100, _num(pct, 0)));
  const showRest = safe < 97;
  const clipStyle = safe <= 0
    ? "width:0;display:none"
    : (showRest ? `width:calc(${safe.toFixed(1)}% - 3px)` : "width:100%");
  return `
    <div class="m3-wavy-bar tone-${_esc(tone)}">
      <div class="m3-wave-clip" style="${clipStyle}">
        <svg class="m3-wave-svg" viewBox="0 0 540 14" preserveAspectRatio="none" aria-hidden="true">
          <path d="${_WAVY_LINEAR_PATH}" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" />
        </svg>
      </div>
      ${showRest ? `<div class="m3-track-rest"><span class="m3-stop-dot"></span></div>` : ""}
    </div>
  `;
}

function _wavyBridgeHtml() {
  const topWave = _buildWavePath(540, 6, 2.2, 10);
  const botWave = _buildWavePath(540, 14, 2.0, 10);
  return `
    <div class="bridge-track">
      <svg class="bridge-line" viewBox="0 0 540 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="${topWave}" fill="none" stroke="var(--md-sys-color-primary)" stroke-opacity="0.45" stroke-width="2.2" stroke-linecap="round" class="bridge-wave"/>
        <path d="${botWave}" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-opacity="0.45" stroke-width="2.0" stroke-linecap="round" class="bridge-wave-rev"/>
      </svg>
      <span class="bridge-dot down"></span>
      <span class="bridge-dot up"></span>
    </div>
  `;
}

function _m3SwitchHtml(isOn, attrsStr) {
  return `
    <button class="tg-btn ${isOn ? "on" : ""}" ${attrsStr}>
      <span class="tg-track">
        <span class="tg-thumb">
          ${_uiIconSvg(isOn ? "check" : "off", "tg-ico")}
        </span>
      </span>
    </button>
  `;
}

const CARD_CSS = `
  :host {
    display: block;

    /* Dynamic M3 Expressive Color Tokens derived from HA Theme */
    --md-sys-color-primary: var(--primary-color, #0b57d0);
    --md-sys-color-surface: var(--ha-card-background, var(--card-background-color, #fef7ff));
    --md-sys-color-on-surface: var(--primary-text-color, #1d1b20);
    --md-sys-color-on-surface-variant: var(--secondary-text-color, #49454f);
    --md-sys-color-outline: color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent);
    --md-sys-color-outline-variant: color-mix(in srgb, var(--md-sys-color-on-surface) 14%, transparent);

    --md-sys-color-surface-container-low: color-mix(in srgb, var(--md-sys-color-surface) 94%, var(--md-sys-color-primary) 6%);
    --md-sys-color-surface-container: color-mix(in srgb, var(--md-sys-color-surface) 89%, var(--md-sys-color-primary) 11%);
    --md-sys-color-surface-container-high: color-mix(in srgb, var(--md-sys-color-surface) 82%, var(--md-sys-color-primary) 18%);
    --md-sys-color-surface-container-highest: color-mix(in srgb, var(--md-sys-color-surface) 75%, var(--md-sys-color-primary) 25%);

    --md-sys-color-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 24%, var(--md-sys-color-surface));
    --md-sys-color-on-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 55%, var(--md-sys-color-on-surface));
    --md-sys-color-primary-filled: color-mix(in srgb, var(--md-sys-color-primary) 82%, #002847);
    --md-sys-color-on-primary: #ffffff;

    --md-sys-color-secondary: #0f9d8a;
    --md-sys-color-secondary-container: color-mix(in srgb, var(--md-sys-color-secondary) 20%, var(--md-sys-color-surface));
    --md-sys-color-on-secondary-container: color-mix(in srgb, var(--md-sys-color-secondary) 55%, var(--md-sys-color-on-surface));

    --md-sys-color-tertiary: #7c5dfa;
    --md-sys-color-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 20%, var(--md-sys-color-surface));
    --md-sys-color-on-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 55%, var(--md-sys-color-on-surface));

    --md-sys-color-warning: #d97706;
    --md-sys-color-warning-container: color-mix(in srgb, var(--md-sys-color-warning) 22%, var(--md-sys-color-surface));
    --md-sys-color-on-warning-container: color-mix(in srgb, var(--md-sys-color-warning) 62%, var(--md-sys-color-on-surface));

    --md-sys-color-error: #dc3545;
    --md-sys-color-error-container: color-mix(in srgb, var(--md-sys-color-error) 20%, var(--md-sys-color-surface));
    --md-sys-color-on-error-container: color-mix(in srgb, var(--md-sys-color-error) 58%, var(--md-sys-color-on-surface));

    /* M3 Expressive Motion Physics Spring Tokens (m3.material.io) */
    --md-sys-motion-spring-fast-spatial: cubic-bezier(0.42, 1.67, 0.21, 0.90);
    --md-sys-motion-spring-default-spatial: cubic-bezier(0.38, 1.21, 0.22, 1.00);
    --md-sys-motion-spring-slow-spatial: cubic-bezier(0.39, 1.29, 0.35, 0.98);
    --md-sys-motion-spring-fast-effects: cubic-bezier(0.31, 0.94, 0.34, 1.00);
    --md-sys-motion-spring-default-effects: cubic-bezier(0.34, 0.80, 0.34, 1.00);
    --md-sys-motion-spring-slow-effects: cubic-bezier(0.34, 0.88, 0.34, 1.00);

    /* M3 Expressive Shape Scale */
    --md-sys-shape-corner-small: 10px;
    --md-sys-shape-corner-medium: 16px;
    --md-sys-shape-corner-large: 22px;
    --md-sys-shape-corner-extra-large: 28px;
    --md-sys-shape-corner-full: 9999px;

    /* Tonal mapping shortcuts */
    --tone-primary: var(--md-sys-color-primary);
    --tone-secondary: var(--md-sys-color-secondary);
    --tone-tertiary: var(--md-sys-color-tertiary);
    --tone-warn: var(--md-sys-color-warning);
    --tone-bad: var(--md-sys-color-error);
  }

  @keyframes zmM3Pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.18); opacity: 0.55; } }
  @keyframes zmM3CookieSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes zmM3Spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes zmM3TabSpring { from { opacity: 0; transform: translateY(8px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes zmM3WaveSlide { from { transform: translateX(0); } to { transform: translateX(-20px); } }
  @keyframes zmM3FlowDash { to { stroke-dashoffset: -28; } }
  @keyframes zmM3Photon { 0% { left: 2%; opacity: 0; } 12% { opacity: 1; } 88% { opacity: 1; } 100% { left: 96%; opacity: 0; } }
  @keyframes zmM3PhotonUp { 0% { left: 96%; opacity: 0; } 12% { opacity: 0.95; } 88% { opacity: 0.95; } 100% { left: 2%; opacity: 0; } }
  @keyframes zmM3DotPing { 0%, 100% { transform: scale(0.92); opacity: 0.3; } 50% { transform: scale(1.55); opacity: 0.08; } }
  @keyframes zmM3SpringIn { from { opacity: 0; transform: translateY(-6px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes zmM3Ripple { from { transform: scale(0); opacity: 0.34; } to { transform: scale(2.6); opacity: 0; } }

  ha-card {
    position: relative;
    overflow: hidden;
    background: var(--md-sys-color-surface);
    color: var(--md-sys-color-on-surface);
    border-radius: var(--ha-card-border-radius, var(--md-sys-shape-corner-extra-large));
    padding: 18px;
    border: 1px solid var(--md-sys-color-outline-variant);
    box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--md-sys-color-on-surface) 12%, transparent);
    box-sizing: border-box;
    font-variant-numeric: tabular-nums;
    font-family: "Roboto Flex", "Google Sans", var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", "Liberation Sans", Arial, system-ui, sans-serif);
  }
  ha-card::before {
    content: "";
    position: absolute;
    inset: 0 0 auto 0;
    height: 150px;
    background:
      radial-gradient(circle at 8% 0%, color-mix(in srgb, var(--md-sys-color-primary-container) 78%, transparent), transparent 60%),
      radial-gradient(circle at 92% 0%, color-mix(in srgb, var(--md-sys-color-tertiary-container) 62%, transparent), transparent 55%);
    pointer-events: none;
  }
  ha-card.is-offline::before {
    background: radial-gradient(circle at 14% 0%, color-mix(in srgb, var(--md-sys-color-error-container) 75%, transparent), transparent 65%);
  }

  .compact { padding: 14px; }
  .hidden { display: none !important; }
  .section { margin-top: 16px; position: relative; }
  .compact .section { margin-top: 12px; }
  .no-anim * { animation: none !important; transition: none !important; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }

  .ui-ico { width: 14px; height: 14px; flex-shrink: 0; display: inline-block; vertical-align: -2px; }

  .m3-ripple {
    position: absolute;
    border-radius: 50%;
    background: currentColor;
    pointer-events: none;
    transform: scale(0);
    animation: zmM3Ripple 450ms var(--md-sys-motion-spring-default-effects) forwards;
  }

  /* M3 Expressive Section Titles (Title Medium style, not tiny uppercase) */
  .section-title {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--md-sys-color-on-surface);
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .section-meta {
    font-size: 11px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
  }

  .inline-toast {
    margin-top: 10px;
    padding: 8px 14px;
    border-radius: var(--md-sys-shape-corner-full);
    font-size: 12px;
    font-weight: 600;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    animation: zmM3SpringIn 350ms var(--md-sys-motion-spring-fast-spatial);
  }

  /* M3 Expressive Hero Header */
  .hdr { position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .hdr-left { display: flex; align-items: flex-start; gap: 12px; min-width: 0; flex: 1; }
  .nas-badge { width: 46px; height: 46px; flex-shrink: 0; overflow: visible; }
  .nas-cookie-bg { transform-origin: 24px 24px; animation: zmM3CookieSpin 28s linear infinite; }
  .hdr-title {
    font-size: 19px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.15;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .hdr-sub { font-size: 11px; margin-top: 6px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .hdr-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-small); font-size: 11px; font-weight: 600;
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
  }
  .hdr-chip.pill { border-radius: var(--md-sys-shape-corner-full); }
  .hdr-chip.warn {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-warning-container);
    color: var(--md-sys-color-on-warning-container);
    font-weight: 700;
  }
  .hdr-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; padding-top: 2px; }
  .pill {
    display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 12px; font-weight: 700;
  }
  .pill.online {
    background: var(--md-sys-color-secondary-container);
    color: var(--md-sys-color-on-secondary-container);
  }
  .pill.offline {
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--md-sys-color-secondary); }
  .pill.offline .dot { background: var(--md-sys-color-error); }
  .pill.online .dot { animation: zmM3Pulse 2.4s ease-in-out infinite; }

  /* Floating M3 Expressive Pill Navigation Bar */
  .tab-bar {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px;
    margin-top: 16px; padding: 5px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
  }
  .tab-btn {
    position: relative; overflow: hidden;
    border: none; background: transparent; color: var(--md-sys-color-on-surface-variant);
    padding: 8px 6px; border-radius: var(--md-sys-shape-corner-medium);
    font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap;
    display: flex; align-items: center; justify-content: center;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .tab-btn:hover {
    background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
    color: var(--md-sys-color-on-surface);
  }
  .tab-btn:active { border-radius: 11px; transform: scale(0.95); }
  .tab-btn.active {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    box-shadow: 0 2px 6px color-mix(in srgb, var(--md-sys-color-primary) 16%, transparent);
  }
  .tab-btn-inner { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .tab-ico { width: 15px; height: 15px; flex-shrink: 0; }
  .tab-panel.tab-enter { animation: zmM3TabSpring 480ms var(--md-sys-motion-spring-default-spatial); }

  /* M3 Expressive Resource Gauges */
  .res-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .gauge-card {
    background: var(--md-sys-color-surface-container);
    border-radius: var(--md-sys-shape-corner-large);
    padding: 12px 11px; display: flex; align-items: center; min-width: 0;
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .gauge-card:hover { transform: translateY(-2px); }
  .gauge-card.tone-primary { background: color-mix(in srgb, var(--md-sys-color-primary-container) 45%, var(--md-sys-color-surface-container)); }
  .gauge-card.tone-secondary { background: color-mix(in srgb, var(--md-sys-color-secondary-container) 52%, var(--md-sys-color-surface-container)); }
  .gauge-card.tone-tertiary { background: color-mix(in srgb, var(--md-sys-color-tertiary-container) 48%, var(--md-sys-color-surface-container)); }
  .gauge-card.tone-warn { background: color-mix(in srgb, var(--md-sys-color-warning-container) 70%, var(--md-sys-color-surface-container)); }
  .gauge-card.tone-bad { background: color-mix(in srgb, var(--md-sys-color-error-container) 75%, var(--md-sys-color-surface-container)); }
  .gauge-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; width: 100%; }
  .gauge-svg { width: 50px; height: 50px; flex-shrink: 0; }
  .gauge-arc { transition: stroke-dashoffset 650ms var(--md-sys-motion-spring-default-spatial); }
  .gauge-text { min-width: 0; }
  .gauge-val { font-size: 18px; font-weight: 800; line-height: 1.05; letter-spacing: -0.025em; }
  .gauge-lbl { font-size: 11.5px; color: var(--md-sys-color-on-surface-variant); font-weight: 700; margin-top: 2px; }
  .gauge-sub { font-size: 10.5px; color: var(--md-sys-color-on-surface-variant); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0.9; }

  .hw-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
  .hw-chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface);
    font-size: 11px; font-weight: 600;
  }

  /* M3 Expressive Wavy Network Pipeline */
  .flow-bridge {
    display: flex; align-items: center; gap: 10px; margin-bottom: 10px; padding: 7px 12px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    font-size: 11px; font-weight: 700; color: var(--md-sys-color-on-surface-variant);
  }
  .bridge-pill {
    padding: 2px 9px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    font-size: 10.5px; font-weight: 700;
  }
  .bridge-pill.alt {
    background: var(--md-sys-color-tertiary-container); color: var(--md-sys-color-on-tertiary-container);
  }
  .bridge-track { position: relative; flex: 1; height: 20px; min-width: 50px; overflow: hidden; display: flex; align-items: center; }
  .bridge-line { width: 540px; max-width: none; height: 20px; flex-shrink: 0; }
  .bridge-wave { animation: zmM3WaveSlide 1.2s linear infinite; }
  .bridge-wave-rev { animation: zmM3WaveSlide 1.5s linear infinite reverse; }
  .bridge-dot { position: absolute; width: 6px; height: 6px; border-radius: 50%; transform: translate(-50%, -50%); }
  .bridge-dot.down { top: 6px; left: 26%; background: var(--md-sys-color-primary); animation: zmM3Photon var(--flow-speed, 1.5s) linear infinite; }
  .bridge-dot.up { top: 14px; left: 74%; background: var(--md-sys-color-tertiary); animation: zmM3PhotonUp var(--flow-up-speed, 2.2s) linear infinite; }
  .spark-dot-halo { transform-box: fill-box; transform-origin: center; animation: zmM3DotPing 2s ease-in-out infinite; }

  .traffic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .flow-card {
    border-radius: var(--md-sys-shape-corner-large);
    padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; position: relative; overflow: hidden;
  }
  .flow-card.down {
    background: color-mix(in srgb, var(--md-sys-color-primary-container) 48%, var(--md-sys-color-surface-container));
  }
  .flow-card.up {
    background: color-mix(in srgb, var(--md-sys-color-tertiary-container) 48%, var(--md-sys-color-surface-container));
  }
  .flow-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
  .flow-lbl { font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); display: inline-flex; align-items: center; gap: 4px; }
  .flow-peak { font-size: 10.5px; font-weight: 600; color: var(--md-sys-color-on-surface-variant); }
  .flow-val { font-size: 22px; font-weight: 800; line-height: 1.1; letter-spacing: -0.025em; }
  .flow-unit { font-size: 11.5px; font-weight: 600; color: var(--md-sys-color-on-surface-variant); margin-left: 4px; }
  .spark { width: 100%; height: 40px; display: block; margin-top: 2px; }

  /* M3 Expressive Shape-Morphing Drive Bay Chassis */
  .faceplate-shell {
    border-radius: var(--md-sys-shape-corner-large);
    overflow: hidden;
    background: var(--md-sys-color-surface-container);
    padding: 10px;
  }
  .faceplate-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 2px 4px 10px 4px; font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant);
  }
  .faceplate-badge {
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 700;
    background: var(--md-sys-color-secondary-container); color: var(--md-sys-color-on-secondary-container);
  }
  .faceplate-badge.bad {
    background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container);
  }
  .faceplate {
    display: grid; grid-template-columns: repeat(var(--bay-count, 3), minmax(0, 1fr)); gap: 8px;
  }
  .bay-tile {
    position: relative; overflow: hidden;
    display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px;
    border-radius: 18px; cursor: pointer;
    background: var(--md-sys-color-surface-container-high);
    border: 1.5px solid transparent;
    min-width: 0;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .bay-tile.bad {
    background: var(--md-sys-color-error-container);
    border-color: var(--md-sys-color-error);
  }
  .bay-tile:hover { transform: translateY(-3px); border-color: var(--md-sys-color-outline); }
  .bay-tile:active { transform: scale(0.95); border-radius: 12px; }
  .bay-tile.selected {
    border-radius: 26px;
    background: var(--md-sys-color-primary-container);
    border-color: var(--md-sys-color-primary);
  }
  .bay-top { display: flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700; max-width: 100%; }
  .bay-led { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .bay-svg { width: 34px; height: 24px; }
  .bay-size { font-size: 11.5px; font-weight: 800; }
  .bay-meta { font-size: 10px; color: var(--md-sys-color-on-surface-variant); }
  .bay-inspector {
    margin-top: 10px; padding: 12px 14px;
    border-radius: var(--md-sys-shape-corner-large);
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    animation: zmM3SpringIn 420ms var(--md-sys-motion-spring-default-spatial);
    font-size: 12px;
  }

  /* M3 Expressive Stat Grid */
  .stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
  .stat-tile {
    position: relative; overflow: hidden;
    background: var(--md-sys-color-surface-container);
    border-radius: var(--md-sys-shape-corner-large);
    padding: 11px 8px; text-align: center; cursor: pointer;
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .stat-tile:nth-child(1) { background: color-mix(in srgb, var(--md-sys-color-primary-container) 55%, var(--md-sys-color-surface-container)); }
  .stat-tile:nth-child(2) { background: color-mix(in srgb, var(--md-sys-color-warning-container) 45%, var(--md-sys-color-surface-container)); }
  .stat-tile:nth-child(3) { background: color-mix(in srgb, var(--md-sys-color-secondary-container) 55%, var(--md-sys-color-surface-container)); }
  .stat-tile:nth-child(4) { background: color-mix(in srgb, var(--md-sys-color-tertiary-container) 55%, var(--md-sys-color-surface-container)); }
  .stat-tile:hover { transform: translateY(-3px); border-radius: var(--md-sys-shape-corner-extra-large); }
  .stat-tile:active { transform: scale(0.95); border-radius: 14px; }
  .stat-num { font-size: 19px; font-weight: 800; line-height: 1.15; letter-spacing: -0.025em; }
  .stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; }

  /* M3 Expressive Connected Filter Group & Pill Search */
  .toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; }
  .filter-pills { display: inline-flex; gap: 3px; flex-wrap: wrap; }
  .filter-pill {
    position: relative; overflow: hidden;
    padding: 7px 13px; border: none;
    border-radius: 8px;
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    font-size: 11.5px; font-weight: 700; cursor: pointer;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects),
      color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .filter-pill:first-child { border-top-left-radius: var(--md-sys-shape-corner-full); border-bottom-left-radius: var(--md-sys-shape-corner-full); }
  .filter-pill:last-child { border-top-right-radius: var(--md-sys-shape-corner-full); border-bottom-right-radius: var(--md-sys-shape-corner-full); }
  .filter-pill:active { transform: scale(0.94); }
  .filter-pill.active {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-filled);
    color: var(--md-sys-color-on-primary);
    padding-left: 15px; padding-right: 15px;
  }
  .search-wrap {
    flex: 1; min-width: 150px; display: flex; align-items: center; gap: 7px;
    padding: 0 13px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    border: 1.5px solid transparent;
    transition: border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .search-wrap:focus-within { border-color: var(--md-sys-color-primary); background: var(--md-sys-color-surface-container-highest); }
  .search-input {
    width: 100%; border: none; background: transparent; color: var(--md-sys-color-on-surface);
    padding: 8px 0; font-size: 12.5px; outline: none; font-family: inherit;
  }

  .app-list { display: flex; flex-direction: column; gap: 9px; max-height: 430px; overflow-y: auto; }
  .app-row {
    padding: 11px 13px; border-radius: var(--md-sys-shape-corner-large);
    background: var(--md-sys-color-surface-container);
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .app-row.running {
    background: color-mix(in srgb, var(--md-sys-color-secondary-container) 36%, var(--md-sys-color-surface-container));
  }
  .app-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .app-left { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; cursor: pointer; }
  .app-icon {
    width: 36px; height: 36px; border-radius: 12px; object-fit: cover; flex-shrink: 0;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    display: flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 13px;
    transition: border-radius 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .app-row.running .app-icon {
    border-radius: 50%;
    background: var(--md-sys-color-secondary-container);
    color: var(--md-sys-color-on-secondary-container);
  }
  .app-meta { min-width: 0; flex: 1; }
  .app-title { font-size: 13.5px; font-weight: 700; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .app-sub { font-size: 10.5px; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .app-sub .badge { padding: 2px 7px; font-size: 10px; }
  .app-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
  .app-detail {
    margin-top: 9px; padding: 8px 11px; border-radius: 14px;
    background: var(--md-sys-color-surface-container-high);
    font-size: 11px; color: var(--md-sys-color-on-surface-variant);
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    animation: zmM3SpringIn 360ms var(--md-sys-motion-spring-default-spatial);
  }

  .mini-btn {
    position: relative; overflow: hidden;
    padding: 5px 9px; border-radius: var(--md-sys-shape-corner-full); border: none;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
    font-size: 10.5px; font-weight: 700; cursor: pointer; text-decoration: none;
    display: inline-flex; align-items: center; gap: 4px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .mini-btn:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .mini-btn:active { border-radius: 10px; transform: scale(0.94); }
  .mini-btn.update { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }

  /* Authentic M3 Expressive Switch with Checkmark Handle */
  .tg-btn { cursor: pointer; border: none; background: transparent; padding: 0; display: inline-flex; align-items: center; }
  .tg-track {
    width: 48px; height: 28px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-highest);
    border: 2px solid var(--md-sys-color-outline);
    padding: 0 3px; box-sizing: border-box; flex-shrink: 0;
    display: flex; align-items: center;
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .tg-thumb {
    width: 16px; height: 16px; border-radius: 50%;
    background: var(--md-sys-color-on-surface-variant);
    color: var(--md-sys-color-surface);
    display: inline-flex; align-items: center; justify-content: center;
    transform: translateX(0);
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      width 350ms var(--md-sys-motion-spring-fast-spatial),
      height 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .tg-ico { width: 12px; height: 12px; }
  .tg-btn.on .tg-track {
    background: var(--md-sys-color-primary-filled);
    border-color: var(--md-sys-color-primary-filled);
  }
  .tg-btn.on .tg-thumb {
    width: 22px; height: 22px;
    background: var(--md-sys-color-on-primary);
    color: color-mix(in srgb, var(--md-sys-color-primary) 75%, #001d35);
    transform: translateX(16px);
  }
  .tg-btn:active .tg-thumb { width: 25px; }
  .tg-btn.on:active .tg-thumb { width: 25px; transform: translateX(13px); }

  /* M3 Expressive Wavy Linear Progress Indicator */
  .bar-row { margin-bottom: 12px; }
  .bar-row:last-child { margin-bottom: 0; }
  .bar-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; margin-bottom: 6px; gap: 8px; }
  .m3-wavy-bar {
    display: flex; align-items: center; gap: 5px; width: 100%; height: 14px;
    color: var(--md-sys-color-primary);
  }
  .m3-wavy-bar.tone-warn { color: var(--md-sys-color-warning); }
  .m3-wavy-bar.tone-bad { color: var(--md-sys-color-error); }
  .m3-wavy-bar.tone-secondary { color: var(--md-sys-color-secondary); }
  .m3-wave-clip {
    position: relative; height: 14px; overflow: hidden; border-radius: 7px; flex: 0 0 auto;
    transition: width 500ms var(--md-sys-motion-spring-default-spatial);
  }
  .m3-wave-svg {
    display: block; width: 540px; max-width: none; height: 14px;
    animation: zmM3WaveSlide 1.4s linear infinite;
  }
  .m3-track-rest {
    position: relative; flex: 1; min-width: 8px; height: 6px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-outline-variant);
    display: flex; align-items: center; justify-content: flex-end; padding-right: 1px;
  }
  .m3-stop-dot {
    width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0;
  }

  /* Tonal Group Cards & M3 Action Pill Groups */
  .group-card {
    background: var(--md-sys-color-surface-container);
    border-radius: var(--md-sys-shape-corner-large);
    padding: 13px 14px; margin-bottom: 11px;
  }
  .group-card:last-child { margin-bottom: 0; }
  .kv-row {
    display: flex; justify-content: space-between; align-items: center; gap: 8px;
    font-size: 12px; padding: 7px 0;
    border-bottom: 1px solid var(--md-sys-color-outline-variant);
  }
  .kv-row:last-child { border-bottom: none; padding-bottom: 0; }
  .badge {
    display: inline-flex; align-items: center; padding: 3px 9px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 700;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .badge.ok { background: var(--md-sys-color-secondary-container); color: var(--md-sys-color-on-secondary-container); }
  .badge.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .badge.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }

  .action-groups { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill-group { display: inline-flex; flex-wrap: wrap; gap: 3px; }
  .pill-btn {
    position: relative; overflow: hidden;
    cursor: pointer; border: none;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    border-radius: 10px; padding: 8px 13px; font-size: 12px; font-weight: 700;
    display: inline-flex; align-items: center; gap: 6px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .pill-btn:first-child { border-top-left-radius: var(--md-sys-shape-corner-full); border-bottom-left-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:last-child { border-top-right-radius: var(--md-sys-shape-corner-full); border-bottom-right-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .pill-btn:active { border-radius: 11px; transform: scale(0.94); }
  .pill-btn.tonal-alt {
    background: var(--md-sys-color-tertiary-container);
    color: var(--md-sys-color-on-tertiary-container);
  }
  .pill-btn.danger-tonal {
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
  }
  .pill-btn.spinning .spin-ico { display: inline-flex; animation: zmM3Spin 0.7s linear infinite; }
  .pill-btn.danger-confirm {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-error);
    color: #ffffff;
    box-shadow: 0 3px 12px color-mix(in srgb, var(--md-sys-color-error) 42%, transparent);
  }

  .empty-msg { font-size: 12px; color: var(--md-sys-color-on-surface-variant); padding: 14px; text-align: center; }

  @media (max-width: 520px) {
    .res-grid { grid-template-columns: 1fr; }
    .traffic-grid { grid-template-columns: 1fr; }
    .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
`;

class ZimaOSCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { ...DEFAULT_CONFIG };
    this._hass = null;
    this._shellBuilt = false;
    this._activeTab = "overview";
    this._downHistory = [];
    this._upHistory = [];
    this._peakDown = 0;
    this._peakUp = 0;
    this._lastFlowStamp = "";
    this._selectedBayId = null;
    this._appFilter = "all";
    this._appSearch = "";
    this._expandedAppId = null;
    this._rebootPending = false;
    this._rebootTimer = null;
    this._shutdownPending = false;
    this._shutdownTimer = null;
    this._spinning = false;
    this._toastMsg = "";
    this._toastTimer = null;
    this._discovered = null;
    this._fp = {};
    this._optimistic = new Map();
  }

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig(hass) {
    const devId = ZimaOSCard._findFirstDeviceId(hass);
    return { ...DEFAULT_CONFIG, device_id: devId || "" };
  }

  static _findFirstDeviceId(hass) {
    if (!hass || !hass.devices) return "";
    for (const dev of Object.values(hass.devices)) {
      const ids = dev.identifiers || [];
      if (ids.some((pair) => Array.isArray(pair) && pair[0] === DOMAIN) && !dev.via_device_id) {
        return dev.id;
      }
    }
    return "";
  }

  setConfig(config) {
    this._config = { ...DEFAULT_CONFIG, ...(config || {}) };
    if (this._config.default_tab) {
      this._activeTab = this._config.default_tab;
    }
    this._fp = {};
    this._render();
  }

  getCardSize() {
    return this._config.layout === "stacked" ? 9 : 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: 6, min_rows: 4 };
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._rebootTimer);
    clearTimeout(this._shutdownTimer);
    clearTimeout(this._toastTimer);
  }

  _setSectionHtml(domId, fpKey, fpVal, htmlBuilder) {
    if (this._fp[fpKey] === fpVal) return false;
    this._fp[fpKey] = fpVal;
    const el = this.shadowRoot.getElementById(domId);
    if (el) el.innerHTML = htmlBuilder();
    return true;
  }

  _spawnRipple(target, ev) {
    if (
      this._config.animations === false
      || !target
      || !ev
      || typeof ev.clientX !== "number"
      || typeof target.getBoundingClientRect !== "function"
      || typeof target.appendChild !== "function"
      || typeof document === "undefined"
      || typeof document.createElement !== "function"
    ) {
      return;
    }
    const rect = target.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const size = Math.max(rect.width, rect.height);
    const rip = document.createElement("span");
    rip.className = "m3-ripple";
    rip.style.width = `${size}px`;
    rip.style.height = `${size}px`;
    rip.style.left = `${ev.clientX - rect.left - size / 2}px`;
    rip.style.top = `${ev.clientY - rect.top - size / 2}px`;
    target.appendChild(rip);
    setTimeout(() => {
      if (rip.parentNode) rip.parentNode.removeChild(rip);
    }, 460);
  }

  _isSwitchOn(st) {
    if (!st) return false;
    const opt = this._optimistic.get(st.entity_id);
    if (opt) {
      if (Date.now() - opt.ts > 4000 || st.state === opt.target) {
        this._optimistic.delete(st.entity_id);
      } else {
        return opt.target === "on";
      }
    }
    return st.state === "on";
  }

  _isAppRunning(app, appSwitch) {
    if (appSwitch) return this._isSwitchOn(appSwitch);
    const opt = this._optimistic.get(`app:${app.id}`);
    if (opt) {
      const targetBool = opt.target === "on";
      if (Date.now() - opt.ts > 4000 || Boolean(app.running) === targetBool) {
        this._optimistic.delete(`app:${app.id}`);
      } else {
        return targetBool;
      }
    }
    return Boolean(app.running);
  }

  _showToast(msg) {
    this._toastMsg = msg;
    this._renderToast();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toastMsg = "";
      this._renderToast();
    }, 2600);
  }

  _ensureShell() {
    if (this._shellBuilt) return;
    this.shadowRoot.innerHTML = `
      <style>${CARD_CSS}</style>
      <ha-card id="card-root">
        <div id="sec-header"></div>
        <div id="sec-toast"></div>
        <div id="tab-bar" class="tab-bar"></div>

        <div id="tab-overview" class="tab-panel">
          <div id="sec-resources" class="section"></div>
          <div id="sec-network" class="section"></div>
          <div id="sec-bays" class="section"></div>
          <div id="sec-stats" class="section"></div>
        </div>

        <div id="tab-apps" class="tab-panel section">
          <div class="section-title">
            <span>Aplikasi Docker</span>
            <span id="apps-count-lbl" class="section-meta"></span>
          </div>
          <div id="sec-apps-toolbar" class="toolbar">
            <div class="filter-pills" id="app-filters"></div>
            <div class="search-wrap">
              ${_uiIconSvg("probe")}
              <input id="app-search" class="search-input" type="search" placeholder="Cari aplikasi atau port..." />
            </div>
          </div>
          <div id="sec-apps" class="app-list"></div>
        </div>

        <div id="tab-storage" class="tab-panel section">
          <div id="sec-storage"></div>
        </div>

        <div id="tab-system" class="tab-panel section">
          <div id="sec-system"></div>
        </div>
      </ha-card>
    `;

    const root = this.shadowRoot;
    root.getElementById("app-search").addEventListener("input", (ev) => {
      this._appSearch = ev.target.value || "";
      this._fp.appsList = null;
      this._renderAppsList(this._discovered || PREVIEW_STATES);
    });
    root.addEventListener("click", (ev) => this._handleClick(ev));
    this._shellBuilt = true;
  }

  _discoverEntities() {
    const hass = this._hass;
    if (!hass || !hass.states) return PREVIEW_STATES;

    const states = hass.states;
    const entityEntries = hass.entities ? Object.values(hass.entities) : [];
    const targetDevId = this._config.device_id || ZimaOSCard._findFirstDeviceId(hass);

    let candidateIds = [];
    if (entityEntries.length > 0) {
      candidateIds = entityEntries
        .filter((e) => e.platform === DOMAIN && (!targetDevId || e.device_id === targetDevId))
        .map((e) => e.entity_id)
        .filter((id) => Boolean(states[id]));
    }

    if (candidateIds.length === 0) {
      candidateIds = Object.keys(states).filter((id) => {
        const a = (states[id] && states[id].attributes) || {};
        return id.includes("zimaos") || a.entity_role === "system_info";
      });
    }

    if (candidateIds.length === 0) return PREVIEW_STATES;

    const res = {
      _isPreview: false,
      systemInfo: null,
      systemOnline: null,
      osVersion: null,
      osUpdate: null,
      uptime: null,
      cpuUsage: null,
      cpuTemp: null,
      memoryUsage: null,
      storageUsage: null,
      storageFree: null,
      diskMaxTemp: null,
      storageProblem: null,
      raidProblem: null,
      netDownload: null,
      netUpload: null,
      appsRunning: null,
      appsUpgradable: null,
      gpuUsage: null,
      upsBattery: null,
      upsOnline: null,
      vmsRunning: null,
      usbDrives: null,
      smbShares: null,
      usbAutoMount: null,
      appSwitches: {},
      refreshButton: null,
      rebootButton: null,
      shutdownButton: null,
    };

    for (const id of candidateIds) {
      const st = states[id];
      const a = st.attributes || {};
      const role = a.entity_role;
      const dom = id.split(".")[0];

      if (dom === "sensor") {
        if (role === "system_info" || a.entry_id !== undefined) res.systemInfo = st;
        else if (role === "os_version" || id.endsWith("_os_version")) res.osVersion = st;
        else if (role === "uptime" || id.endsWith("_uptime")) res.uptime = st;
        else if (role === "cpu_usage" || id.endsWith("_cpu_usage")) res.cpuUsage = st;
        else if (role === "cpu_temperature" || id.endsWith("_cpu_temperature")) res.cpuTemp = st;
        else if (role === "memory_usage" || id.endsWith("_memory_usage")) res.memoryUsage = st;
        else if (role === "storage_usage" || id.endsWith("_storage_usage")) res.storageUsage = st;
        else if (role === "storage_free" || id.endsWith("_storage_free_space")) res.storageFree = st;
        else if (role === "disk_max_temp" || id.endsWith("_max_temperature")) res.diskMaxTemp = st;
        else if (role === "net_download" || id.endsWith("_network_download")) res.netDownload = st;
        else if (role === "net_upload" || id.endsWith("_network_upload")) res.netUpload = st;
        else if (role === "apps_running" || id.endsWith("_apps_running")) res.appsRunning = st;
        else if (role === "apps_upgradable" || id.endsWith("_apps_updates_available")) res.appsUpgradable = st;
        else if (role === "gpu_usage" || id.endsWith("_gpu_usage")) res.gpuUsage = st;
        else if (role === "ups_battery" || id.endsWith("_ups_battery")) res.upsBattery = st;
        else if (role === "vms_running" || id.endsWith("_vms_running")) res.vmsRunning = st;
        else if (role === "usb_drives" || id.endsWith("_usb_drives")) res.usbDrives = st;
        else if (role === "smb_shares" || id.endsWith("_smb_shares")) res.smbShares = st;
      } else if (dom === "binary_sensor") {
        if (role === "system_online" || id.endsWith("_online")) res.systemOnline = st;
        else if (role === "storage_problem" || id.endsWith("_storage_problem")) res.storageProblem = st;
        else if (role === "raid_problem" || id.endsWith("_raid_problem")) res.raidProblem = st;
        else if (role === "os_update" || id.endsWith("_system_update_available")) res.osUpdate = st;
        else if (role === "ups_online" || id.endsWith("_ups_power")) res.upsOnline = st;
      } else if (dom === "switch") {
        if (role === "usb_auto_mount" || id.endsWith("_usb_auto_mount")) res.usbAutoMount = st;
        else if (role === "app_switch" && a.app_id) res.appSwitches[a.app_id] = st;
      } else if (dom === "button") {
        if (role === "refresh" || id.endsWith("_refresh_data")) res.refreshButton = st;
        else if (role === "reboot" || id.endsWith("_reboot")) res.rebootButton = st;
        else if (role === "shutdown" || id.endsWith("_shutdown")) res.shutdownButton = st;
      }
    }

    return res;
  }

  _recordTraffic(downVal, upVal, downTs, upTs) {
    const stamp = `${downVal}:${upVal}:${downTs}:${upTs}`;
    if (this._lastFlowStamp === stamp && this._downHistory.length > 0) return;
    this._lastFlowStamp = stamp;
    if (downVal !== null) {
      this._downHistory.push(downVal);
      if (this._downHistory.length > 24) this._downHistory.shift();
      this._peakDown = Math.max(this._peakDown, downVal);
    }
    if (upVal !== null) {
      this._upHistory.push(upVal);
      if (this._upHistory.length > 24) this._upHistory.shift();
      this._peakUp = Math.max(this._peakUp, upVal);
    }
  }

  _entryId() {
    const d = this._discovered;
    return (d && d.systemInfo && d.systemInfo.attributes && d.systemInfo.attributes.entry_id) || "";
  }

  _render() {
    this._ensureShell();
    const data = this._discoverEntities();
    this._discovered = data;

    const root = this.shadowRoot;
    const card = root.getElementById("card-root");
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const classes = [];
    if (this._config.compact) classes.push("compact");
    if (!online) classes.push("is-offline");
    if (this._config.animations === false) classes.push("no-anim");
    const nextClass = classes.join(" ");
    if (card.className !== nextClass) card.className = nextClass;

    this._renderHeader(data);
    this._renderToast();
    this._renderTabBar();
    this._renderResources(data);
    this._renderNetwork(data);
    this._renderBays(data);
    this._renderStats(data);
    this._renderAppsSection(data);
    this._renderStorageTab(data);
    this._renderSystemTab(data);
    this._applyLayoutVisibility();
  }

  _applyLayoutVisibility() {
    const root = this.shadowRoot;
    const isStacked = this._config.layout === "stacked";
    const tabBar = root.getElementById("tab-bar");
    tabBar.classList.toggle("hidden", isStacked);

    const panels = {
      overview: root.getElementById("tab-overview"),
      apps: root.getElementById("tab-apps"),
      storage: root.getElementById("tab-storage"),
      system: root.getElementById("tab-system"),
    };
    for (const [k, el] of Object.entries(panels)) {
      const show = isStacked || this._activeTab === k;
      const wasHidden = el.classList.contains("hidden");
      el.classList.toggle("hidden", !show);
      if (show && wasHidden && !isStacked) {
        el.classList.remove("tab-enter");
        void el.offsetWidth;
        el.classList.add("tab-enter");
      }
    }
  }

  _renderToast() {
    const html = this._toastMsg ? `<div class="inline-toast">${_esc(this._toastMsg)}</div>` : "";
    this._setSectionHtml("sec-toast", "toast", this._toastMsg, () => html);
  }

  _renderHeader(data) {
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const title = this._config.title || infoAttrs.hostname || (data.systemInfo && data.systemInfo.state) || "ZimaOS NAS";
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const osVer = (data.osVersion && data.osVersion.state && data.osVersion.state !== "unknown")
      ? data.osVersion.state
      : (infoAttrs.os_version || "");
    const hasUpdate = (data.osUpdate && data.osUpdate.state === "on") || Boolean(infoAttrs.update_available);
    const uptimeStr = data.uptime ? _fmtDuration(data.uptime.state) : null;
    const arch = infoAttrs.arch || "";
    const verChip = osVer && osVer !== "Unknown"
      ? (String(osVer).startsWith("v") || String(osVer).startsWith("V") ? osVer : `v${osVer}`)
      : "";

    const fp = `${title}|${online}|${osVer}|${hasUpdate}|${uptimeStr}|${arch}`;
    this._setSectionHtml("sec-header", "header", fp, () => `
      <div class="hdr">
        <div class="hdr-left">
          ${_nasSvg(online)}
          <div style="min-width:0">
            <div class="hdr-title">${_esc(title)}</div>
            <div class="hdr-sub">
              ${infoAttrs.model ? `<span class="hdr-chip">${_esc(infoAttrs.model)}</span>` : ""}
              ${verChip ? `<span class="hdr-chip pill">${_esc(verChip)}</span>` : ""}
              ${hasUpdate ? `<span class="hdr-chip warn">${_uiIconSvg("update")} Update Tersedia</span>` : ""}
              ${uptimeStr ? `<span class="hdr-chip pill">${_uiIconSvg("clock")} ${_esc(uptimeStr)}</span>` : ""}
            </div>
          </div>
        </div>
        <div class="hdr-actions">
          <span class="pill ${online ? "online" : "offline"}">
            <span class="dot"></span>${online ? "Online" : "Offline"}
          </span>
        </div>
      </div>
    `);
  }

  _renderTabBar() {
    const tabs = [
      ["overview", "Ringkasan"],
      ["apps", "Aplikasi"],
      ["storage", "Storage"],
      ["system", "Sistem"],
    ];
    const fp = `${this._activeTab}|${this._config.layout}`;
    this._setSectionHtml("tab-bar", "tabBar", fp, () =>
      tabs.map(([id, lbl]) => `
        <button class="tab-btn ${this._activeTab === id ? "active" : ""}" data-action="tab" data-tab="${id}">
          <span class="tab-btn-inner">${_tabIconSvg(id)}<span>${lbl}</span></span>
        </button>
      `).join("")
    );
  }

  _renderResources(data) {
    const el = this.shadowRoot.getElementById("sec-resources");
    if (this._config.show_resources === false) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");

    const cpuPct = data.cpuUsage ? _num(data.cpuUsage.state) : null;
    const memPct = data.memoryUsage ? _num(data.memoryUsage.state) : null;
    const stPct = data.storageUsage ? _num(data.storageUsage.state) : null;

    const memAttrs = (data.memoryUsage && data.memoryUsage.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const cpuAttrs = (data.cpuUsage && data.cpuUsage.attributes) || {};

    const memSub = (memAttrs.used_gb !== undefined && memAttrs.total_gb) ? `${memAttrs.used_gb}/${memAttrs.total_gb} GB` : "";
    const stSub = _fmtGbPair(stAttrs.used_gb, stAttrs.total_gb);
    const cpuSub = cpuAttrs.cores ? `${cpuAttrs.cores} Core` : "";

    const cpuTemp = data.cpuTemp ? _num(data.cpuTemp.state) : _num(cpuAttrs.temperature);
    const diskMaxTemp = data.diskMaxTemp ? _num(data.diskMaxTemp.state) : null;
    const gpuPct = data.gpuUsage ? _num(data.gpuUsage.state) : null;
    const upsBat = data.upsBattery ? _num(data.upsBattery.state) : null;
    const vmsRun = data.vmsRunning ? _num(data.vmsRunning.state) : null;

    const chips = [];
    if (cpuTemp !== null) chips.push(["temp", `CPU: ${cpuTemp}°C`]);
    if (diskMaxTemp !== null) chips.push(["disk", `Disk Maks: ${diskMaxTemp}°C`]);
    if (gpuPct !== null) chips.push(["gpu", `GPU: ${Math.round(gpuPct)}%`]);
    if (upsBat !== null) chips.push(["ups", `UPS: ${Math.round(upsBat)}%`]);
    if (vmsRun !== null) chips.push(["vm", `VM Aktif: ${vmsRun}`]);

    const fp = `${cpuPct}|${memPct}|${stPct}|${memSub}|${stSub}|${chips.map((c) => c[1]).join(",")}`;
    this._setSectionHtml("sec-resources", "resources", fp, () => {
      const cpuTone = cpuPct !== null && cpuPct > 85 ? "bad" : (cpuPct !== null && cpuPct > 70 ? "warn" : "primary");
      const memTone = memPct !== null && memPct > 85 ? "bad" : (memPct !== null && memPct > 75 ? "warn" : "secondary");
      const stTone = stPct !== null && stPct > 90 ? "bad" : (stPct !== null && stPct > 75 ? "warn" : "tertiary");
      return `
        <div class="section-title"><span>Sumber Daya NAS</span></div>
        <div class="res-grid">
          ${_radialGaugeSvg(cpuPct, "CPU", cpuSub, cpuTone)}
          ${_radialGaugeSvg(memPct, "Memori", memSub, memTone)}
          ${_radialGaugeSvg(stPct, "Storage", stSub, stTone)}
        </div>
        ${chips.length ? `<div class="hw-chips">${chips.map(([ico, txt]) => `<span class="hw-chip">${_uiIconSvg(ico)} ${_esc(txt)}</span>`).join("")}</div>` : ""}
      `;
    });
  }

  _renderNetwork(data) {
    const el = this.shadowRoot.getElementById("sec-network");
    if (this._config.show_network === false) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");

    const downVal = data.netDownload ? _num(data.netDownload.state) : null;
    const upVal = data.netUpload ? _num(data.netUpload.state) : null;
    const downTs = data.netDownload ? data.netDownload.last_updated || "" : "";
    const upTs = data.netUpload ? data.netUpload.last_updated || "" : "";
    this._recordTraffic(downVal, upVal, downTs, upTs);

    const rawIfaces = data.netDownload && data.netDownload.attributes && data.netDownload.attributes.interfaces;
    const ifaces = (Array.isArray(rawIfaces) ? rawIfaces : []).join(", ") || "LAN";
    const downDur = `${Math.max(0.55, Math.min(2.6, 2.5 / Math.sqrt(Math.max(0.4, downVal || 0.4)))).toFixed(2)}s`;
    const upDur = `${Math.max(0.65, Math.min(2.8, 2.6 / Math.sqrt(Math.max(0.3, upVal || 0.3)))).toFixed(2)}s`;

    const fp = `${downVal}|${upVal}|${ifaces}|${this._downHistory.join(",")}|${this._upHistory.join(",")}`;
    this._setSectionHtml("sec-network", "network", fp, () => `
      <div class="section-title"><span>Traffic Jaringan Live</span><span class="section-meta">${_esc(ifaces)}</span></div>
      <div class="flow-bridge" style="--flow-speed:${downDur};--flow-up-speed:${upDur}">
        <span class="bridge-pill">NAS</span>
        ${_wavyBridgeHtml()}
        <span class="bridge-pill alt">Jaringan</span>
      </div>
      <div class="traffic-grid">
        <div class="flow-card down">
          <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("down")} Download</span><span class="flow-peak">Puncak: ${this._peakDown.toFixed(1)}</span></div>
          <div class="flow-val">${downVal !== null ? downVal.toFixed(2) : "--"}<span class="flow-unit">Mbit/s</span></div>
          ${_smoothSparkSvg(this._downHistory, "var(--md-sys-color-primary)", "zmDownGrad")}
        </div>
        <div class="flow-card up">
          <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("up")} Upload</span><span class="flow-peak">Puncak: ${this._peakUp.toFixed(1)}</span></div>
          <div class="flow-val">${upVal !== null ? upVal.toFixed(2) : "--"}<span class="flow-unit">Mbit/s</span></div>
          ${_smoothSparkSvg(this._upHistory, "var(--md-sys-color-tertiary)", "zmUpGrad")}
        </div>
      </div>
    `);
  }

  _renderBays(data) {
    const el = this.shadowRoot.getElementById("sec-bays");
    if (this._config.show_storage === false) {
      el.classList.add("hidden");
      return;
    }
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const disks = Array.isArray(stAttrs.disks) ? stAttrs.disks : [];
    if (!disks.length) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");

    const allHealthy = disks.every((d) => d.healthy !== false);
    const selected = disks.find((d) => d.id === this._selectedBayId) || null;
    const fp = `${JSON.stringify(disks)}|${this._selectedBayId}|${allHealthy}`;
    this._setSectionHtml("sec-bays", "bays", fp, () => `
      <div class="section-title"><span>Slot Drive NAS</span><span class="section-meta">Klik drive untuk detail</span></div>
      <div class="faceplate-shell">
        <div class="faceplate-bar">
          <span>Chassis Storage (${disks.length} Drive)</span>
          <span class="faceplate-badge ${allHealthy ? "" : "bad"}">${allHealthy ? "S.M.A.R.T. OK" : "Periksa Drive"}</span>
        </div>
        <div class="faceplate" style="--bay-count:${Math.min(Math.max(disks.length, 1), 6)}">
          ${disks.map((d) => {
            const ok = d.healthy !== false;
            const toneColor = !ok
              ? "var(--md-sys-color-error)"
              : (d.temperature && d.temperature >= 55 ? "var(--md-sys-color-warning)" : "var(--md-sys-color-secondary)");
            const sel = this._selectedBayId === d.id ? "selected" : "";
            return `
              <div class="bay-tile ${ok ? "" : "bad"} ${sel}" data-action="inspect-bay" data-bay-id="${_esc(d.id)}">
                <div class="bay-top">
                  <span class="bay-led" style="background:${toneColor}"></span>
                  <span>${_esc(d.name)}</span>
                </div>
                ${_driveBaySvg(toneColor, ok)}
                <div class="bay-size">${_esc(_fmtGb(d.size_gb))}</div>
                <div class="bay-meta">${_esc(d.disk_type || "DISK")}${d.temperature ? ` • ${d.temperature}°C` : ""}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ${selected ? `
        <div class="bay-inspector">
          <div>
            <strong>${_esc(selected.model || selected.name)}</strong>
            <div style="font-size:11px;margin-top:2px;opacity:0.9">
              Path: ${_esc(selected.path || "-")} • Tipe: ${_esc(selected.disk_type || "-")} • Kapasitas: ${_esc(_fmtGb(selected.size_gb))}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            ${selected.temperature ? `<span class="badge ${selected.temperature >= 55 ? "warn" : "ok"}">${selected.temperature}°C</span>` : ""}
            <span class="badge ${selected.healthy !== false ? "ok" : "bad"}">${selected.healthy !== false ? "Sehat" : "Bermasalah"}</span>
          </div>
        </div>
      ` : ""}
    `);
  }

  _renderStats(data) {
    const appsAttrs = (data.appsRunning && data.appsRunning.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const running = _num(data.appsRunning && data.appsRunning.state, 0);
    const totalApps = _num(appsAttrs.total, (appsAttrs.apps || []).length);
    const upgradable = _num(data.appsUpgradable && data.appsUpgradable.state, _num(appsAttrs.upgradable, 0));
    const volumes = (stAttrs.volumes || []).length;
    const raids = (stAttrs.raids || []).length;
    const usbCount = _num(data.usbDrives && data.usbDrives.state, (stAttrs.usb_disks || []).length);

    const fp = `${running}|${totalApps}|${upgradable}|${volumes}|${raids}|${usbCount}`;
    this._setSectionHtml("sec-stats", "stats", fp, () => `
      <div class="stat-grid">
        <div class="stat-tile" data-action="jump-apps" data-filter="all">
          <div class="stat-num">${running}/${totalApps}</div>
          <div class="stat-lbl">Aplikasi Aktif</div>
        </div>
        <div class="stat-tile" data-action="jump-apps" data-filter="update">
          <div class="stat-num" style="color:${upgradable > 0 ? "var(--md-sys-color-on-warning-container)" : "inherit"}">${upgradable}</div>
          <div class="stat-lbl">Update App</div>
        </div>
        <div class="stat-tile" data-action="jump-tab" data-tab="storage">
          <div class="stat-num">${volumes}</div>
          <div class="stat-lbl">Volume Pool</div>
        </div>
        <div class="stat-tile" data-action="jump-tab" data-tab="storage">
          <div class="stat-num">${raids > 0 ? raids : usbCount}</div>
          <div class="stat-lbl">${raids > 0 ? "RAID Array" : "Drive USB"}</div>
        </div>
      </div>
    `);
  }

  _renderAppsSection(data) {
    const el = this.shadowRoot.getElementById("sec-apps");
    if (this._config.show_apps === false) {
      el.innerHTML = `<div class="empty-msg">Daftar aplikasi disembunyikan di konfigurasi card.</div>`;
      return;
    }

    const filterDef = [
      ["all", "Semua"],
      ["running", "Aktif"],
      ["stopped", "Berhenti"],
      ["update", "Update"],
    ];
    this._setSectionHtml("app-filters", "appFilters", this._appFilter, () =>
      filterDef.map(([id, lbl]) => `
        <button class="filter-pill ${this._appFilter === id ? "active" : ""}" data-action="filter-apps" data-filter="${id}">${lbl}</button>
      `).join("")
    );

    this._renderAppsList(data);
  }

  _renderAppsList(data) {
    const appsAttrs = (data.appsRunning && data.appsRunning.attributes) || {};
    const rawApps = Array.isArray(appsAttrs.apps) ? appsAttrs.apps : [];
    const maxApps = Math.max(1, Number(this._config.max_apps || 12));
    const q = this._appSearch.trim().toLowerCase();

    const filtered = rawApps.filter((app) => {
      const sw = (data.appSwitches || {})[app.id];
      const running = this._isAppRunning(app, sw);
      if (this._appFilter === "running" && !running) return false;
      if (this._appFilter === "stopped" && running) return false;
      if (this._appFilter === "update" && !app.update_available) return false;
      if (q) {
        const hay = `${app.title || ""} ${app.id || ""} ${app.port || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const shown = filtered.slice(0, maxApps);
    const countLbl = this.shadowRoot.getElementById("apps-count-lbl");
    if (countLbl) countLbl.textContent = `${shown.length} / ${filtered.length} tampil`;

    const fp = `${JSON.stringify(shown)}|${this._appFilter}|${q}|${this._expandedAppId}|${[...this._optimistic.entries()].map(([k, v]) => `${k}:${v.target}`).join(",")}`;
    this._setSectionHtml("sec-apps", "appsList", fp, () => {
      if (!shown.length) {
        return `<div class="empty-msg">Tidak ada aplikasi yang cocok dengan filter.</div>`;
      }
      return shown.map((app) => {
        const sw = (data.appSwitches || {})[app.id];
        const running = this._isAppRunning(app, sw);
        const expanded = this._expandedAppId === app.id;
        const iconUrl = _safeUrl(app.icon);
        const mono = _esc((app.title || app.id || "A").slice(0, 2).toUpperCase());
        const webUrl = _safeUrl(app.web_url);
        const swEntity = sw ? sw.entity_id : "";

        return `
          <div class="app-row ${running ? "running" : ""}">
            <div class="app-top">
              <div class="app-left" data-action="expand-app" data-app-id="${_esc(app.id)}">
                ${iconUrl
                  ? `<img class="app-icon" src="${_esc(iconUrl)}" alt="" loading="lazy" />`
                  : `<div class="app-icon">${mono}</div>`}
                <div class="app-meta">
                  <div class="app-title">
                    <span>${_esc(app.title || app.id)}</span>
                    ${app.update_available ? `<span class="badge warn">Update</span>` : ""}
                  </div>
                  <div class="app-sub">
                    <span class="badge ${running ? "ok" : ""}">${running ? "Berjalan" : "Berhenti"}</span>
                    ${app.port ? `<span>Port ${_esc(app.port)}</span>` : ""}
                    ${app.cpu_pct !== null && app.cpu_pct !== undefined && running ? `<span>CPU ${app.cpu_pct}%</span>` : ""}
                    ${app.mem_mb ? `<span>RAM ${Math.round(app.mem_mb)} MB</span>` : ""}
                  </div>
                </div>
              </div>
              <div class="app-actions">
                ${app.update_available ? `<button class="mini-btn update" data-action="update-app" data-app-id="${_esc(app.id)}">${_uiIconSvg("update")} Update</button>` : ""}
                ${webUrl && running ? `<a class="mini-btn" href="${_esc(webUrl)}" target="_blank" rel="noopener noreferrer">Buka ${_uiIconSvg("open")}</a>` : ""}
                ${app.controllable !== false ? `
                  <button class="mini-btn" data-action="restart-app" data-app-id="${_esc(app.id)}" title="Restart App">${_uiIconSvg("restart")}</button>
                  ${_m3SwitchHtml(running, `data-action="toggle-app" data-app-id="${_esc(app.id)}" data-entity="${_esc(swEntity)}" data-running="${running ? "1" : "0"}" aria-label="Toggle ${_esc(app.title || app.id)}"`)}
                ` : ""}
              </div>
            </div>
            ${expanded ? `
              <div class="app-detail">
                <span>ID: <strong>${_esc(app.id)}</strong> • Tipe: ${_esc(app.app_type || "v2app")} • Status: ${_esc(app.status || "-")}</span>
                ${webUrl ? `<span>URL: ${_esc(webUrl)}</span>` : ""}
              </div>
            ` : ""}
          </div>
        `;
      }).join("");
    });
  }

  _renderStorageTab(data) {
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const volumes = Array.isArray(stAttrs.volumes) ? stAttrs.volumes : [];
    const raids = Array.isArray(stAttrs.raids) ? stAttrs.raids : [];
    const disks = Array.isArray(stAttrs.disks) ? stAttrs.disks : [];
    const usbDisks = Array.isArray(stAttrs.usb_disks) ? stAttrs.usb_disks : [];
    const usbAutoOn = data.usbAutoMount ? this._isSwitchOn(data.usbAutoMount) : null;

    const fp = `${JSON.stringify(volumes)}|${JSON.stringify(raids)}|${JSON.stringify(disks)}|${JSON.stringify(usbDisks)}|${usbAutoOn}`;
    this._setSectionHtml("sec-storage", "storageTab", fp, () => {
      const volHtml = volumes.length ? volumes.map((v) => {
        const pct = Math.max(0, Math.min(100, _num(v.used_pct, 0)));
        const tone = pct > 90 ? "bad" : (pct > 75 ? "warn" : "primary");
        return `
          <div class="bar-row">
            <div class="bar-head">
              <span>${_esc(v.name || v.mount_point)} <span style="color:var(--md-sys-color-on-surface-variant);font-weight:500">(${_esc(v.mount_point)}${v.fs_type ? ` • ${_esc(v.fs_type)}` : ""})</span></span>
              <span>${_esc(_fmtGb(v.used_gb))} / ${_esc(_fmtGb(v.total_gb))} (${pct.toFixed(1)}%)</span>
            </div>
            ${_wavyBarHtml(pct, tone)}
          </div>
        `;
      }).join("") : `<div class="empty-msg">Belum ada volume terpasang.</div>`;

      const raidHtml = raids.length ? `
        <div class="group-card">
          <div class="section-title"><span>RAID Arrays</span><span class="section-meta">${raids.length} Array</span></div>
          ${raids.map((r) => `
            <div class="kv-row">
              <div>
                <strong>${_esc(r.device || r.name)}</strong> (${_esc(r.level)})
                <div style="font-size:11px;color:var(--md-sys-color-on-surface-variant)">
                  ${r.active_devices}/${r.raid_devices} aktif • ${_esc(_fmtGb(r.size_gb))}
                  ${r.sync_progress !== null && r.sync_progress !== undefined ? ` • Sync ${r.sync_progress}%` : ""}
                </div>
              </div>
              <span class="badge ${r.healthy !== false ? "ok" : "bad"}">${_esc(r.state || "unknown")}</span>
            </div>
          `).join("")}
        </div>
      ` : "";

      const diskHtml = `
        <div class="group-card">
          <div class="section-title"><span>Disk Fisik & S.M.A.R.T.</span><span class="section-meta">${disks.length} Drive</span></div>
          ${disks.length ? disks.map((d) => `
            <div class="kv-row">
              <div>
                <strong>${_esc(d.model || d.name)}</strong>
                <div style="font-size:11px;color:var(--md-sys-color-on-surface-variant)">${_esc(d.path)} • ${_esc(d.disk_type)} • ${_esc(_fmtGb(d.size_gb))}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                ${d.temperature ? `<span class="badge ${d.temperature >= 55 ? "warn" : ""}">${d.temperature}°C</span>` : ""}
                <span class="badge ${d.healthy !== false ? "ok" : "bad"}">${d.healthy !== false ? "Healthy" : "Unhealthy"}</span>
              </div>
            </div>
          `).join("") : `<div class="empty-msg">Data disk fisik tidak tersedia.</div>`}
        </div>
      `;

      const usbHtml = (usbAutoOn !== null || usbDisks.length > 0) ? `
        <div class="group-card">
          <div class="section-title"><span>Penyimpanan USB</span><span class="section-meta">${usbDisks.length} Terhubung</span></div>
          ${usbAutoOn !== null ? `
            <div class="kv-row">
              <span>USB Auto-Mount Otomatis</span>
              ${_m3SwitchHtml(usbAutoOn, `data-action="toggle-switch" data-entity="${_esc(data.usbAutoMount.entity_id)}"`)}
            </div>
          ` : ""}
          ${usbDisks.map((u) => `
            <div class="kv-row">
              <span>${_esc(u.model || u.name)} (${_esc(u.path)})</span>
              <span>${_esc(_fmtGb(u.size_gb))}</span>
            </div>
          `).join("")}
        </div>
      ` : "";

      return `
        <div class="group-card">
          <div class="section-title"><span>Storage Pool & Volume</span><span class="section-meta">${volumes.length} Volume</span></div>
          ${volHtml}
        </div>
        ${raidHtml}
        ${diskHtml}
        ${usbHtml}
      `;
    });
  }

  _renderSystemTab(data) {
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const baseUrl = _safeUrl(infoAttrs.base_url);
    const gpu = infoAttrs.gpu;
    const ups = infoAttrs.ups;
    const vms = Array.isArray(infoAttrs.vms) ? infoAttrs.vms : [];
    const services = Array.isArray(infoAttrs.services) ? infoAttrs.services : [];

    const fp = `${JSON.stringify(infoAttrs)}|${this._spinning}|${this._rebootPending}|${this._shutdownPending}`;
    this._setSectionHtml("sec-system", "systemTab", fp, () => `
      <div class="group-card">
        <div class="section-title">
          <span>Informasi Host ZimaOS</span>
          ${baseUrl ? `<a class="mini-btn" href="${_esc(baseUrl)}" target="_blank" rel="noopener noreferrer">Buka ZimaOS UI ${_uiIconSvg("open")}</a>` : ""}
        </div>
        <div class="kv-row"><span>Hostname</span><strong>${_esc(infoAttrs.hostname || "-")}</strong></div>
        <div class="kv-row"><span>Model Hardware</span><strong>${_esc(infoAttrs.model || "-")}</strong></div>
        <div class="kv-row"><span>Arsitektur</span><strong>${_esc(infoAttrs.arch || "-")}</strong></div>
        <div class="kv-row"><span>Versi ZimaOS</span><strong>${_esc(infoAttrs.os_version || "-")}</strong></div>
        ${infoAttrs.kernel_version ? `<div class="kv-row"><span>Kernel Linux</span><strong>${_esc(infoAttrs.kernel_version)}</strong></div>` : ""}
        ${infoAttrs.smb_shares_count !== undefined ? `<div class="kv-row"><span>Samba Shares / Koneksi</span><strong>${infoAttrs.smb_shares_count} Share / ${infoAttrs.smb_connections_count || 0} Aktif</strong></div>` : ""}
      </div>

      ${gpu ? `
        <div class="group-card">
          <div class="section-title"><span>GPU Telemetry</span><span class="section-meta">${_esc(gpu.name || "GPU")}</span></div>
          <div class="kv-row"><span>Utilisasi GPU</span><strong>${gpu.usage_pct ?? "--"}%</strong></div>
          ${gpu.temperature ? `<div class="kv-row"><span>Suhu GPU</span><strong>${gpu.temperature}°C</strong></div>` : ""}
        </div>
      ` : ""}

      ${ups ? `
        <div class="group-card">
          <div class="section-title"><span>UPS Power Protection</span><span class="badge ${ups.online ? "ok" : "bad"}">${ups.online ? "AC Normal" : "Baterai"}</span></div>
          <div class="kv-row"><span>Unit UPS</span><strong>${_esc(ups.name || "UPS")}</strong></div>
          ${ups.battery_pct !== null && ups.battery_pct !== undefined ? `<div class="kv-row"><span>Baterai</span><strong>${ups.battery_pct}%</strong></div>` : ""}
          ${ups.load_pct !== null && ups.load_pct !== undefined ? `<div class="kv-row"><span>Beban Daya</span><strong>${ups.load_pct}%</strong></div>` : ""}
        </div>
      ` : ""}

      ${vms.length ? `
        <div class="group-card">
          <div class="section-title"><span>Virtual Machines (ZVM)</span><span class="section-meta">${vms.length} VM</span></div>
          ${vms.map((vm) => `
            <div class="kv-row">
              <span>${_esc(vm.name)} (${vm.cpu_cores || "?"} vCPU, ${vm.memory_mb || "?"} MB)</span>
              <span class="badge ${vm.running ? "ok" : ""}">${_esc(vm.state)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}

      ${services.length ? `
        <div class="group-card">
          <div class="section-title"><span>Layanan ZimaOS</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${services.slice(0, 12).map((s) => {
              const name = typeof s === "string" ? s : (s.name || s.service || "service");
              const st = typeof s === "string" ? "active" : String(s.state || s.status || "active");
              const ok = /active|running|ok|true/i.test(st);
              return `<span class="badge ${ok ? "ok" : "warn"}">${_esc(name)}: ${_esc(st)}</span>`;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <div class="group-card">
        <div class="section-title"><span>Kontrol Daya & Diagnostik</span></div>
        <div class="action-groups">
          <div class="pill-group">
            <button class="pill-btn ${this._spinning ? "spinning" : ""}" data-action="refresh">
              <span class="spin-ico">${_uiIconSvg("refresh")}</span> Segarkan Data
            </button>
            <button class="pill-btn tonal-alt" data-action="deep-probe">${_uiIconSvg("probe")} Deep API Probe</button>
          </div>
          <div class="pill-group">
            <button class="pill-btn danger-tonal ${this._rebootPending ? "danger-confirm" : ""}" data-action="reboot">
              ${this._rebootPending ? "Konfirmasi Reboot!" : `${_uiIconSvg("restart")} Reboot NAS`}
            </button>
            <button class="pill-btn danger-tonal ${this._shutdownPending ? "danger-confirm" : ""}" data-action="shutdown">
              ${this._shutdownPending ? "Konfirmasi Shutdown!" : `${_uiIconSvg("power")} Matikan NAS`}
            </button>
          </div>
        </div>
      </div>
    `);
  }

  _callService(domain, service, data) {
    if (this._hass && typeof this._hass.callService === "function") {
      this._hass.callService(domain, service, data);
    }
  }

  _handleClick(ev) {
    const target = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
    if (!target) return;
    const action = target.dataset.action;
    if (["tab", "jump-tab", "jump-apps", "filter-apps", "inspect-bay", "refresh", "reboot", "shutdown", "deep-probe", "restart-app", "update-app"].includes(action)) {
      this._spawnRipple(target, ev);
    }

    const data = this._discovered || PREVIEW_STATES;

    if (action === "tab" && target.dataset.tab) {
      this._activeTab = target.dataset.tab;
      this._renderTabBar();
      this._applyLayoutVisibility();
      return;
    }

    if (action === "jump-tab" && target.dataset.tab) {
      this._activeTab = target.dataset.tab;
      this._renderTabBar();
      this._applyLayoutVisibility();
      return;
    }

    if (action === "jump-apps") {
      this._appFilter = target.dataset.filter || "all";
      this._activeTab = "apps";
      this._renderTabBar();
      this._renderAppsSection(data);
      this._applyLayoutVisibility();
      return;
    }

    if (action === "filter-apps") {
      this._appFilter = target.dataset.filter || "all";
      this._renderAppsSection(data);
      return;
    }

    if (action === "expand-app" && target.dataset.appId) {
      const id = target.dataset.appId;
      this._expandedAppId = this._expandedAppId === id ? null : id;
      this._renderAppsList(data);
      return;
    }

    if (action === "inspect-bay" && target.dataset.bayId) {
      const id = target.dataset.bayId;
      this._selectedBayId = this._selectedBayId === id ? null : id;
      this._renderBays(data);
      return;
    }

    if (action === "refresh") {
      this._spinning = true;
      this._renderSystemTab(data);
      setTimeout(() => {
        this._spinning = false;
        this._renderSystemTab(this._discovered || data);
      }, 900);
      if (data.refreshButton) {
        this._callService("button", "press", { entity_id: data.refreshButton.entity_id });
      }
      this._showToast("Menyegarkan data ZimaOS...");
      return;
    }

    if (action === "reboot") {
      if (!this._rebootPending) {
        this._rebootPending = true;
        this._renderHeader(data);
        this._renderSystemTab(data);
        clearTimeout(this._rebootTimer);
        this._rebootTimer = setTimeout(() => {
          this._rebootPending = false;
          this._renderHeader(this._discovered || data);
          this._renderSystemTab(this._discovered || data);
        }, 4000);
        return;
      }
      this._rebootPending = false;
      clearTimeout(this._rebootTimer);
      this._renderHeader(data);
      this._renderSystemTab(data);
      if (data.rebootButton) {
        this._callService("button", "press", { entity_id: data.rebootButton.entity_id });
      } else {
        const eid = this._entryId();
        this._callService(DOMAIN, "reboot", eid && eid !== "preview" ? { entry_id: eid } : {});
      }
      this._showToast("Perintah reboot dikirim ke ZimaOS");
      return;
    }

    if (action === "shutdown") {
      if (!this._shutdownPending) {
        this._shutdownPending = true;
        this._renderHeader(data);
        this._renderSystemTab(data);
        clearTimeout(this._shutdownTimer);
        this._shutdownTimer = setTimeout(() => {
          this._shutdownPending = false;
          this._renderHeader(this._discovered || data);
          this._renderSystemTab(this._discovered || data);
        }, 4000);
        return;
      }
      this._shutdownPending = false;
      clearTimeout(this._shutdownTimer);
      this._renderHeader(data);
      this._renderSystemTab(data);
      if (data.shutdownButton) {
        this._callService("button", "press", { entity_id: data.shutdownButton.entity_id });
      } else {
        const eid = this._entryId();
        this._callService(DOMAIN, "shutdown", eid && eid !== "preview" ? { entry_id: eid } : {});
      }
      this._showToast("Perintah shutdown dikirim ke ZimaOS");
      return;
    }

    if (action === "toggle-switch" && target.dataset.entity) {
      const entityId = target.dataset.entity;
      const curState = this._hass && this._hass.states && this._hass.states[entityId];
      const nextTarget = curState && curState.state === "on" ? "off" : "on";
      this._optimistic.set(entityId, { target: nextTarget, ts: Date.now() });
      this._renderStorageTab(data);
      this._callService("switch", "toggle", { entity_id: entityId });
      return;
    }

    if (action === "toggle-app" && target.dataset.appId) {
      const appId = target.dataset.appId;
      const entityId = target.dataset.entity || "";
      const wasRunning = target.dataset.running === "1";
      const nextTarget = wasRunning ? "off" : "on";
      this._optimistic.set(entityId || `app:${appId}`, { target: nextTarget, ts: Date.now() });
      this._renderAppsList(data);
      if (entityId) {
        this._callService("switch", "toggle", { entity_id: entityId });
      } else {
        const payload = { app_id: appId };
        const eid = this._entryId();
        if (eid && eid !== "preview") payload.entry_id = eid;
        this._callService(DOMAIN, wasRunning ? "stop_app" : "start_app", payload);
      }
      this._showToast(`${wasRunning ? "Menghentikan" : "Menyalakan"} ${appId}...`);
      return;
    }

    if (action === "restart-app" && target.dataset.appId) {
      const payload = { app_id: target.dataset.appId };
      const eid = this._entryId();
      if (eid && eid !== "preview") payload.entry_id = eid;
      this._callService(DOMAIN, "restart_app", payload);
      this._showToast(`Me-restart ${target.dataset.appId}...`);
      return;
    }

    if (action === "update-app" && target.dataset.appId) {
      const payload = { app_id: target.dataset.appId };
      const eid = this._entryId();
      if (eid && eid !== "preview") payload.entry_id = eid;
      this._callService(DOMAIN, "update_app", payload);
      this._showToast(`Memperbarui image ${target.dataset.appId}...`);
      return;
    }

    if (action === "deep-probe") {
      const eid = this._entryId();
      const payload = eid && eid !== "preview" ? { entry_id: eid } : {};
      this._callService(DOMAIN, "deep_probe", payload);
      this._showToast("Deep API Probe dikirim — cek menu Notifications HA");
    }
  }
}

class ZimaOSCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { ...DEFAULT_CONFIG };
    this._hass = null;
  }

  setConfig(config) {
    this._config = { ...DEFAULT_CONFIG, ...(config || {}) };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _emit(updated) {
    this._config = updated;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: updated },
      bubbles: true,
      composed: true,
    }));
  }

  _devices() {
    const list = [];
    if (this._hass && this._hass.devices) {
      for (const dev of Object.values(this._hass.devices)) {
        const ids = dev.identifiers || [];
        if (ids.some((pair) => Array.isArray(pair) && pair[0] === DOMAIN) && !dev.via_device_id) {
          list.push({ id: dev.id, name: dev.name || dev.model || dev.id });
        }
      }
    }
    return list;
  }

  _render() {
    const c = this._config;
    const devs = this._devices();
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --md-ed-primary: var(--primary-color, #0b57d0);
          --md-ed-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
          --md-ed-text: var(--primary-text-color, #1d1b20);
          --md-ed-muted: var(--secondary-text-color, #49454f);
          --md-ed-container: color-mix(in srgb, var(--md-ed-surface) 90%, var(--md-ed-primary) 10%);
          --md-ed-primary-container: color-mix(in srgb, var(--md-ed-primary) 22%, var(--md-ed-surface));
          --md-ed-on-primary-container: color-mix(in srgb, var(--md-ed-primary) 58%, var(--md-ed-text));
          --md-ed-outline: color-mix(in srgb, var(--md-ed-text) 16%, transparent);
        }
        .ed {
          display: flex; flex-direction: column; gap: 13px; padding: 6px 0;
          font-family: "Roboto Flex", "Google Sans", Roboto, "Liberation Sans", Arial, system-ui, sans-serif;
          color: var(--md-ed-text);
        }
        .row { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
        .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        label { font-size: 12px; font-weight: 700; color: var(--md-ed-muted); letter-spacing: 0.01em; padding-left: 4px; }
        input[type="text"], input[type="number"], select {
          width: 100%; min-width: 0; box-sizing: border-box;
          padding: 9px 11px; border-radius: 14px;
          border: 1.5px solid var(--md-ed-outline);
          background: var(--md-ed-container); color: var(--md-ed-text);
          font-size: 12.5px; font-weight: 600; font-family: inherit; outline: none;
          transition: border-color 150ms cubic-bezier(0.31, 0.94, 0.34, 1.00);
        }
        input[type="text"]:focus, input[type="number"]:focus, select:focus {
          border-color: var(--md-ed-primary);
        }
        .checks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .chk {
          display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600;
          cursor: pointer; padding: 9px 12px; border-radius: 16px;
          background: var(--md-ed-container);
          color: var(--md-ed-text);
          transition: background-color 150ms ease, border-radius 350ms cubic-bezier(0.42, 1.67, 0.21, 0.90);
        }
        .chk.is-checked {
          background: var(--md-ed-primary-container);
          color: var(--md-ed-on-primary-container);
        }
        .chk input[type="checkbox"] {
          width: 16px; height: 16px; accent-color: var(--md-ed-primary); margin: 0; flex-shrink: 0;
        }
      </style>
      <div class="ed">
        <div class="row">
          <label for="ed-title">Judul Card (Opsional)</label>
          <input id="ed-title" type="text" value="${_esc(c.title || "")}" placeholder="Otomatis dari perangkat ZimaOS" />
        </div>
        <div class="row">
          <label for="ed-dev">Perangkat NAS ZimaOS</label>
          <select id="ed-dev">
            <option value="">Otomatis (ZimaOS Pertama)</option>
            ${devs.map((d) => `<option value="${_esc(d.id)}" ${c.device_id === d.id ? "selected" : ""}>${_esc(d.name)}</option>`).join("")}
          </select>
        </div>
        <div class="grid-2">
          <div class="row">
            <label for="ed-layout">Mode Tampilan</label>
            <select id="ed-layout">
              <option value="tabbed" ${c.layout !== "stacked" ? "selected" : ""}>Tabbed (4 Tab Rapi)</option>
              <option value="stacked" ${c.layout === "stacked" ? "selected" : ""}>Stacked (Semua Terbuka)</option>
            </select>
          </div>
          <div class="row">
            <label for="ed-tab">Tab Awal</label>
            <select id="ed-tab">
              <option value="overview" ${c.default_tab === "overview" ? "selected" : ""}>Ringkasan</option>
              <option value="apps" ${c.default_tab === "apps" ? "selected" : ""}>Aplikasi</option>
              <option value="storage" ${c.default_tab === "storage" ? "selected" : ""}>Storage</option>
              <option value="system" ${c.default_tab === "system" ? "selected" : ""}>Sistem</option>
            </select>
          </div>
        </div>
        <div class="row">
          <label for="ed-max">Maksimal Aplikasi Ditampilkan</label>
          <input id="ed-max" type="number" min="1" max="60" value="${Number(c.max_apps || 12)}" />
        </div>
        <div class="checks">
          ${[
            ["animations", "Animasi Spring M3"],
            ["show_resources", "Gauge CPU, RAM & Storage"],
            ["show_network", "Traffic Jaringan Live"],
            ["show_storage", "Visual Drive Bay & Storage"],
            ["show_apps", "Daftar & Kontrol Aplikasi"],
            ["compact", "Mode Ringkas (Compact)"],
          ].map(([k, lbl]) => {
            const checked = k === "compact" ? Boolean(c[k]) : (c[k] !== false);
            return `
              <label class="chk ${checked ? "is-checked" : ""}">
                <input type="checkbox" data-key="${k}" ${checked ? "checked" : ""} />
                <span>${lbl}</span>
              </label>
            `;
          }).join("")}
        </div>
      </div>
    `;

    const root = this.shadowRoot;
    root.getElementById("ed-title").addEventListener("change", (e) => {
      this._emit({ ...this._config, title: e.target.value });
    });
    root.getElementById("ed-dev").addEventListener("change", (e) => {
      this._emit({ ...this._config, device_id: e.target.value });
    });
    root.getElementById("ed-layout").addEventListener("change", (e) => {
      this._emit({ ...this._config, layout: e.target.value });
    });
    root.getElementById("ed-tab").addEventListener("change", (e) => {
      this._emit({ ...this._config, default_tab: e.target.value });
    });
    root.getElementById("ed-max").addEventListener("change", (e) => {
      this._emit({ ...this._config, max_apps: Math.max(1, Number(e.target.value || 12)) });
    });
    root.querySelectorAll("input[type='checkbox']").forEach((el) => {
      el.addEventListener("change", (e) => {
        const key = e.target.dataset.key;
        this._emit({ ...this._config, [key]: Boolean(e.target.checked) });
      });
    });
  }
}

if (typeof customElements !== "undefined") {
  if (!customElements.get(CARD_TAG)) {
    customElements.define(CARD_TAG, ZimaOSCard);
  }
  if (!customElements.get(EDITOR_TAG)) {
    customElements.define(EDITOR_TAG, ZimaOSCardEditor);
  }
}

if (typeof window !== "undefined") {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: "ZimaOS Command Center Card",
      description: "Dashboard NAS ZimaOS interaktif bergaya Material Design 3 Expressive: CPU/RAM/Storage, slot drive bay, traffic jaringan, dan kontrol aplikasi Docker.",
      preview: true,
    });
  }
  console.info(
    `%c ZIMAOS-CARD %c v${CARD_VERSION} M3 Expressive `,
    "color:#fff;background:#0b57d0;font-weight:700;border-radius:6px 0 0 6px;padding:2px 4px",
    "color:#062e6f;background:#d3e3fd;font-weight:700;border-radius:0 6px 6px 0;padding:2px 6px"
  );
}
})();
