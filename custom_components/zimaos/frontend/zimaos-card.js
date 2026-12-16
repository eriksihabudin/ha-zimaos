/**
 * ZimaOS Command Center Card & Visual Editor (v2.3.0)
 * Complete Material Design 3 Expressive (m3.material.io) &
 * Material Web (material-components/material-web) ground-up architecture:
 * - Authentic M3 Neutral Surface Container hierarchy & Expressive color roles
 * - Official Material Web component design tokens & press/hold md-ripple physics
 * - Parametrically sculpted M3 Shape Library (cookie12, clover4, burst8, squircle)
 * - Asymmetric Editorial Bento layout, Wavy Circular & Linear Progress indicators,
 *   M3 Navigation Bar, Segmented Lists, Connected Button Groups, and Confirmation Sheet
 */

(() => {
  "use strict";

const DOMAIN = "zimaos";
const CARD_TAG = "zimaos-card";
const EDITOR_TAG = "zimaos-card-editor";
const CARD_VERSION = "2.3.0";

const DEFAULT_CONFIG = {
  type: `custom:${CARD_TAG}`,
  title: "",
  device_id: "",
  color_theme: "auto",
  theme_mode: "auto",
  network_style: "fiber",
  network_speed_mode: "realtime",
  language: "auto",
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

const COLOR_THEMES = {
  auto: { label: "Auto (HA)", swatch: "" },
  zimaos: { label: "ZimaOS Blue", swatch: "#2563eb" },
  teal: { label: "Teal Ocean", swatch: "#0d9488" },
  violet: { label: "Violet", swatch: "#7c3aed" },
  amber: { label: "Warm Amber", swatch: "#d97706" },
  rose: { label: "Rose Coral", swatch: "#e11d48" },
  monochrome: { label: "Monochrome", swatch: "#475569" },
};

const NETWORK_STYLES = {
  fiber: "Fiber-Optic",
  ethernet: "Ethernet",
  spectrum: "Spectrum",
  rail: "Rail + Pill",
  wavy: "Wavy M3",
  none: "Sembunyikan",
};

const NETWORK_SPEED_MODES = {
  realtime: "Realtime",
  constant: "Konstan",
  off: "Statis",
};

const I18N = {
  id: {
    tabOverview: "Ringkasan",
    tabApps: "Aplikasi",
    tabStorage: "Storage",
    tabSystem: "Sistem",
    online: "Online",
    offline: "Offline",
    updateAvailable: "Update Tersedia",
    resourcesTitle: "Sumber Daya NAS",
    memory: "Memori",
    storage: "Storage",
    core: "Core",
    diskMax: "Disk Maks",
    vmActive: "VM Aktif",
    netTitle: "Traffic Jaringan Live",
    netLabel: "Jaringan",
    idle: "Idle",
    peak: "Maks",
    download: "Download",
    upload: "Upload",
    baysTitle: "Slot Drive NAS",
    baysHint: "Klik drive untuk detail",
    chassisStorage: "Chassis Storage",
    driveUnit: "Drive",
    smartOk: "S.M.A.R.T. OK",
    checkDrive: "Periksa Drive",
    type: "Tipe",
    capacity: "Kapasitas",
    powerOn: "Nyala",
    hours: "jam",
    wear: "Wear",
    healthy: "Sehat",
    unhealthy: "Bermasalah",
    statApps: "Aplikasi Aktif",
    statAppUpd: "Update App",
    statPools: "Volume Pool",
    statRaid: "RAID Array",
    statUsb: "Drive USB",
    appsTitle: "Aplikasi Docker",
    searchPlaceholder: "Cari aplikasi atau port...",
    appsHidden: "Daftar aplikasi disembunyikan di konfigurasi card.",
    filterAll: "Semua",
    filterRunning: "Aktif",
    filterStopped: "Berhenti",
    filterUpdate: "Update",
    shownSuffix: "tampil",
    noMatchingApps: "Tidak ada aplikasi yang cocok dengan filter.",
    appRunning: "Berjalan",
    appStopped: "Berhenti",
    openWebUi: "Buka Web UI",
    updateImage: "Update Image",
    storagePools: "Storage Pool & Volume",
    volumeUnit: "Volume",
    noVolumes: "Belum ada volume terpasang.",
    raidArrays: "RAID Arrays",
    arrayUnit: "Array",
    active: "aktif",
    disksTitle: "Disk Fisik & S.M.A.R.T.",
    noDisks: "Data disk fisik tidak tersedia.",
    usbTitle: "Penyimpanan USB",
    connected: "Terhubung",
    usbAutoMount: "USB Auto-Mount Otomatis",
    hostInfo: "Informasi Host ZimaOS",
    openZimaUi: "Buka ZimaOS UI",
    hwModel: "Model Hardware",
    arch: "Arsitektur",
    zimaVer: "Versi ZimaOS",
    processor: "Prosesor",
    ramLabel: "Memori RAM",
    gpuLabel: "Grafis (GPU)",
    kernel: "Kernel Linux",
    smbRow: "Samba Shares / Koneksi",
    smbShare: "Share",
    gpuTelemetry: "GPU Telemetry",
    gpuUsage: "Utilisasi GPU",
    gpuTemp: "Suhu GPU",
    upsTitle: "UPS Power Protection",
    acNormal: "AC Normal",
    batteryMode: "Baterai",
    upsUnit: "Unit UPS",
    battery: "Baterai",
    powerLoad: "Beban Daya",
    vmTitle: "Virtual Machines (ZVM)",
    servicesTitle: "Layanan ZimaOS",
    powerDiagTitle: "Kontrol Daya & Diagnostik",
    btnRefresh: "Segarkan Data",
    btnProbe: "Deep API Probe",
    btnWake: "Nyalakan (WoL)",
    btnReboot: "Reboot NAS",
    btnShutdown: "Matikan NAS",
    confirmRebootTitle: "Konfirmasi Reboot NAS?",
    confirmRebootDesc: "ZimaOS akan di-restart ulang. Layanan Docker dan share SMB akan berhenti sementara.",
    confirmRebootBtn: "Ya, Reboot Sekarang",
    confirmShutdownTitle: "Konfirmasi Matikan NAS?",
    confirmShutdownDesc: "NAS ZimaOS akan dimatikan sepenuhnya. Anda harus menyalakan hardware secara fisik atau Wake-on-LAN.",
    confirmShutdownBtn: "Ya, Matikan Sekarang",
    cancel: "Batal",
    toastRefresh: "Menyegarkan data ZimaOS...",
    toastReboot: "Perintah reboot dikirim ke ZimaOS",
    toastShutdown: "Perintah shutdown dikirim ke ZimaOS",
    toastWake: "Paket Wake-on-LAN dikirim ke ZimaOS",
    toastProbe: "Deep API Probe dikirim — cek menu Notifications HA",
    toastStarting: "Menyalakan",
    toastStopping: "Menghentikan",
    toastRestarting: "Me-restart",
    toastUpdating: "Memperbarui image",
    edTitle: "Judul Card (Opsional)",
    edTitlePh: "Otomatis dari perangkat ZimaOS",
    edDev: "Perangkat NAS ZimaOS",
    edDevAuto: "Otomatis (ZimaOS Pertama)",
    edLayout: "Mode Tampilan",
    edTab: "Tab Awal",
    edColorTheme: "Tema Warna",
    edThemeMode: "Mode Tema",
    edNetStyle: "Gaya Jaringan",
    edNetSpeed: "Animasi Trafik",
    edLang: "Bahasa",
    edMaxApps: "Maksimal Aplikasi",
    edOptionsHdr: "Opsi Tampilan & Animasi M3",
    optAuto: "Otomatis",
    optAutoHa: "Otomatis (HA)",
    optDark: "Gelap",
    optLight: "Terang",
    optHide: "Sembunyikan",
    optConstant: "Konstan",
    optStatic: "Statis",
    tAnimations: "Animasi Spring M3",
    tResources: "Gauge CPU, RAM & Storage",
    tNetwork: "Traffic Jaringan Live",
    tStorage: "Visual Drive Bay & Storage",
    tApps: "Daftar & Kontrol Aplikasi",
    tCompact: "Mode Ringkas (Compact)",
  },
  en: {
    tabOverview: "Overview",
    tabApps: "Apps",
    tabStorage: "Storage",
    tabSystem: "System",
    online: "Online",
    offline: "Offline",
    updateAvailable: "Update Available",
    resourcesTitle: "NAS Resources",
    memory: "Memory",
    storage: "Storage",
    core: "Cores",
    diskMax: "Disk Max",
    vmActive: "VMs Active",
    netTitle: "Live Network Traffic",
    netLabel: "Network",
    idle: "Idle",
    peak: "Peak",
    download: "Download",
    upload: "Upload",
    baysTitle: "NAS Drive Bays",
    baysHint: "Tap drive for details",
    chassisStorage: "Storage Chassis",
    driveUnit: "Drives",
    smartOk: "S.M.A.R.T. OK",
    checkDrive: "Check Drive",
    type: "Type",
    capacity: "Capacity",
    powerOn: "On",
    hours: "hrs",
    wear: "Wear",
    healthy: "Healthy",
    unhealthy: "Unhealthy",
    statApps: "Active Apps",
    statAppUpd: "App Updates",
    statPools: "Storage Pools",
    statRaid: "RAID Arrays",
    statUsb: "USB Drives",
    appsTitle: "Docker Apps",
    searchPlaceholder: "Search apps or ports...",
    appsHidden: "App list is hidden in card configuration.",
    filterAll: "All",
    filterRunning: "Running",
    filterStopped: "Stopped",
    filterUpdate: "Update",
    shownSuffix: "shown",
    noMatchingApps: "No apps match the filter.",
    appRunning: "Running",
    appStopped: "Stopped",
    openWebUi: "Open Web UI",
    updateImage: "Update Image",
    storagePools: "Storage Pools & Volumes",
    volumeUnit: "Volumes",
    noVolumes: "No volumes mounted.",
    raidArrays: "RAID Arrays",
    arrayUnit: "Arrays",
    active: "active",
    disksTitle: "Physical Disks & S.M.A.R.T.",
    noDisks: "Physical disk telemetry unavailable.",
    usbTitle: "USB Storage",
    connected: "Connected",
    usbAutoMount: "USB Auto-Mount",
    hostInfo: "ZimaOS Host Info",
    openZimaUi: "Open ZimaOS UI",
    hwModel: "Hardware Model",
    arch: "Architecture",
    zimaVer: "ZimaOS Version",
    processor: "Processor",
    ramLabel: "Memory",
    gpuLabel: "Graphics (GPU)",
    kernel: "Linux Kernel",
    smbRow: "Samba Shares / Connections",
    smbShare: "Shares",
    gpuTelemetry: "GPU Telemetry",
    gpuUsage: "GPU Utilization",
    gpuTemp: "GPU Temp",
    upsTitle: "UPS Power Protection",
    acNormal: "AC Online",
    batteryMode: "Battery",
    upsUnit: "UPS Unit",
    battery: "Battery",
    powerLoad: "Power Load",
    vmTitle: "Virtual Machines (ZVM)",
    servicesTitle: "ZimaOS Services",
    powerDiagTitle: "Power & Diagnostics",
    btnRefresh: "Refresh Data",
    btnProbe: "Deep API Probe",
    btnWake: "Wake NAS (WoL)",
    btnReboot: "Reboot NAS",
    btnShutdown: "Shutdown NAS",
    confirmRebootTitle: "Confirm NAS Reboot?",
    confirmRebootDesc: "ZimaOS will reboot. Docker apps and SMB shares will stop temporarily.",
    confirmRebootBtn: "Yes, Reboot Now",
    confirmShutdownTitle: "Confirm NAS Shutdown?",
    confirmShutdownDesc: "ZimaOS will shut down completely. Physical power or Wake-on-LAN is required to turn it back on.",
    confirmShutdownBtn: "Yes, Shut Down",
    cancel: "Cancel",
    toastRefresh: "Refreshing ZimaOS data...",
    toastReboot: "Reboot command sent to ZimaOS",
    toastShutdown: "Shutdown command sent to ZimaOS",
    toastWake: "Wake-on-LAN packet sent to ZimaOS",
    toastProbe: "Deep API Probe sent — check HA Notifications",
    toastStarting: "Starting",
    toastStopping: "Stopping",
    toastRestarting: "Restarting",
    toastUpdating: "Updating image",
    edTitle: "Card Title (Optional)",
    edTitlePh: "Auto from ZimaOS device",
    edDev: "ZimaOS NAS Device",
    edDevAuto: "Auto (First ZimaOS)",
    edLayout: "Layout Mode",
    edTab: "Default Tab",
    edColorTheme: "Color Theme",
    edThemeMode: "Theme Mode",
    edNetStyle: "Network Style",
    edNetSpeed: "Traffic Motion",
    edLang: "Language",
    edMaxApps: "Max Apps Shown",
    edOptionsHdr: "Display & M3 Animation Options",
    optAuto: "Auto",
    optAutoHa: "Auto (HA)",
    optDark: "Dark",
    optLight: "Light",
    optHide: "Hide",
    optConstant: "Constant",
    optStatic: "Static",
    tAnimations: "M3 Spring Animations",
    tResources: "CPU, RAM & Storage Gauges",
    tNetwork: "Live Network Traffic",
    tStorage: "Drive Bays & Storage",
    tApps: "Apps List & Controls",
    tCompact: "Compact Mode",
  },
};

function _resolveLang(config, hass) {
  const pref = config && config.language;
  if (pref === "en") return "en";
  if (pref === "id") return "id";
  const raw = hass && (hass.language || (hass.locale && hass.locale.language));
  if (!raw) return "id";
  return /^(id|ms)\b/i.test(String(raw).trim()) ? "id" : "en";
}

function _t(lang, key) {
  const dict = I18N[lang] || I18N.id;
  return dict[key] !== undefined ? dict[key] : (I18N.id[key] || key);
}

function _parseColorLuminance(cssColor) {
  const s = String(cssColor || "").trim().toLowerCase();
  if (!s) return null;
  let r;
  let g;
  let b;
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6 || hex.length === 8) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else {
    const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (!m) return null;
    r = Number(m[1]);
    g = Number(m[2]);
    b = Number(m[3]);
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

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
    attributes: { entity_role: "cpu_usage", cores: 10, model: "intel", temperature: 47, power_watts: 11.8 },
  },
  cpuTemp: {
    entity_id: "sensor.zimaos_cpu_temperature",
    state: "47",
    attributes: { entity_role: "cpu_temperature" },
  },
  cpuPower: {
    entity_id: "sensor.zimaos_cpu_power",
    state: "11.8",
    attributes: { entity_role: "cpu_power" },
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
  wakeButton: { entity_id: "button.zimaos_system_wake_wol", state: "unknown", attributes: { entity_role: "wake" } },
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

function _fmtDuration(secVal, lang = "id") {
  const sec = _num(secVal);
  if (sec === null || sec <= 0) return null;
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const du = lang === "en" ? "d" : "h";
  const hu = lang === "en" ? "h" : "j";
  if (d > 0) return `${d}${du} ${h}${hu} ${m}m`;
  if (h > 0) return `${h}${hu} ${m}m`;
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

/* --------------------------------------------------------------------------
 * Material 3 Expressive Shape Library (cookie12, clover4, burst8, squircle)
 * -------------------------------------------------------------------------- */

function _m3ShapePath(kind, cx = 24, cy = 24, r = 20) {
  const steps = kind === "cookie12" ? 72 : 64;
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    let rad = r;
    if (kind === "cookie12") {
      rad = r * (0.89 + 0.11 * Math.cos(12 * theta));
    } else if (kind === "clover4") {
      rad = r * (0.81 + 0.19 * Math.cos(4 * theta));
    } else if (kind === "burst8") {
      rad = r * (0.85 + 0.15 * Math.cos(8 * theta));
    } else {
      const c = Math.abs(Math.cos(theta));
      const s = Math.abs(Math.sin(theta));
      rad = (r * 0.94) / Math.pow(Math.pow(c, 4.2) + Math.pow(s, 4.2), 1 / 4.2);
    }
    pts.push([cx + rad * Math.cos(theta), cy + rad * Math.sin(theta)]);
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

const _SHAPE_CACHE = {
  cookie12_62: _m3ShapePath("cookie12", 31, 31, 27),
  cookie12_40: _m3ShapePath("cookie12", 20, 20, 17.5),
  clover4_40: _m3ShapePath("clover4", 20, 20, 17.5),
  burst8_28: _m3ShapePath("burst8", 14, 14, 12.2),
  squircle_40: _m3ShapePath("squircle", 20, 20, 17.5),
};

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
    close: '<path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.41L10.59 13.41 4.29 19.7 2.88 18.29 9.17 12 2.88 5.71 4.29 4.3l6.3 6.29 6.29-6.3 1.42 1.42Z" fill="currentColor"/>',
    warning: '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor"/>',
    raid: '<path d="M4 5h16a2 2 0 0 1 2 2v3H2V7a2 2 0 0 1 2-2zm-2 7h20v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5zm4 2v2h4v-2H6zm10 0v2h2v-2h-2z" fill="currentColor"/>',
    usb: '<path d="M15 7v4h1v2h-3V5h2l-3-4-3 4h2v8H8v-2.07c.7-.37 1.2-1.08 1.2-1.93a2.2 2.2 0 1 0-4.4 0c0 .85.5 1.56 1.2 1.93V13a2 2 0 0 0 2 2h3v3.05A2 2 0 1 0 14 20a2 2 0 0 0-1-1.95V15h3a2 2 0 0 0 2-2v-2h1V7h-4z" fill="currentColor"/>',
    host: '<path d="M4 3h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 11h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zm2-8v3h3V6H6zm0 10v2h3v-2H6z" fill="currentColor"/>',
    globe: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.81 2h2.95a15.65 15.65 0 0 0 1.38 3.56A8.03 8.03 0 0 1 5.07 16zm2.95-8H5.07a8.03 8.03 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.02 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z" fill="currentColor"/>',
    bolt: '<path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66l4.92-9.34h1l-1 7h3.51c.49 0 .56.33.47.51L11 21z" fill="currentColor"/>',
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

function _nasSvg(online) {
  const gradId = online ? "zmHeroCookieGradOn" : "zmHeroCookieGradOff";
  const cStart = online ? "var(--md-sys-color-primary-filled)" : "var(--md-sys-color-error)";
  const cEnd = online ? "var(--md-sys-color-primary-accent-end)" : "var(--md-sys-color-error)";
  const glyphStroke = "var(--md-sys-color-on-primary)";
  const statusDot = online ? "var(--md-sys-color-success)" : "var(--md-sys-color-error)";
  return `
    <svg class="nas-badge" viewBox="0 0 62 62" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="10%" y1="5%" x2="90%" y2="95%">
          <stop offset="0%" stop-color="${cStart}" />
          <stop offset="100%" stop-color="${cEnd}" />
        </linearGradient>
      </defs>
      <g class="nas-cookie-bg">
        <path d="${_SHAPE_CACHE.cookie12_62}" fill="url(#${gradId})" />
        <path d="${_SHAPE_CACHE.cookie12_62}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.2" />
      </g>
      <path d="M23 22 H39 L23 40 H39" fill="none" stroke="${glyphStroke}" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="50" cy="12" r="6" fill="var(--md-sys-color-surface-container-low)" />
      <circle cx="50" cy="12" r="3.9" fill="${statusDot}" />
      <circle cx="48.8" cy="10.8" r="1.1" fill="rgba(255,255,255,0.5)" />
    </svg>
  `;
}

function _wavyCircularGaugeSvg(pct, label, sub, tone) {
  const cx = 56;
  const cy = 56;
  const R = 43.5;
  const amp = 2.1;
  const waves = 12;
  const strokeVar = `var(--tone-${tone}, var(--md-sys-color-primary))`;
  const trackVar = `color-mix(in srgb, ${strokeVar} 22%, transparent)`;

  let trackSvg = "";
  let activeSvg = "";

  if (pct === null) {
    trackSvg = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${trackVar}" stroke-width="6.5" />`;
  } else {
    const safe = Math.max(0, Math.min(100, pct));
    const startTheta = -Math.PI / 2;
    const endTheta = startTheta + (safe / 100) * Math.PI * 2;
    const gapAng = 0.25;

    if (safe <= 1.5) {
      activeSvg = `<circle class="wavy-ring-arc" cx="${cx}" cy="${cy - R}" r="3.25" fill="${strokeVar}" />`;
      const tStart = startTheta + gapAng;
      const tEnd = startTheta + Math.PI * 2 - gapAng;
      const x0 = cx + R * Math.cos(tStart);
      const y0 = cy + R * Math.sin(tStart);
      const x1 = cx + R * Math.cos(tEnd);
      const y1 = cy + R * Math.sin(tEnd);
      trackSvg = `<path d="M ${x0.toFixed(2)},${y0.toFixed(2)} A ${R},${R} 0 1 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${trackVar}" stroke-width="6.5" stroke-linecap="round" />`;
    } else {
      const spanDeg = (safe / 100) * 360;
      const steps = Math.max(12, Math.round(spanDeg / 2.5));
      let d = "";
      for (let i = 0; i <= steps; i += 1) {
        const theta = startTheta + (i / steps) * (endTheta - startTheta);
        const rad = R + amp * Math.sin(waves * (theta - startTheta));
        const x = cx + rad * Math.cos(theta);
        const y = cy + rad * Math.sin(theta);
        d += i === 0 ? `M ${x.toFixed(2)},${y.toFixed(2)}` : ` L ${x.toFixed(2)},${y.toFixed(2)}`;
      }
      activeSvg = `<path class="wavy-ring-arc" d="${d}" fill="none" stroke="${strokeVar}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />`;

      if (safe < 91) {
        const tStart = endTheta + gapAng;
        const tEnd = startTheta + Math.PI * 2 - gapAng;
        if (tEnd > tStart + 0.08) {
          const largeArc = (tEnd - tStart) > Math.PI ? 1 : 0;
          const x0 = cx + R * Math.cos(tStart);
          const y0 = cy + R * Math.sin(tStart);
          const x1 = cx + R * Math.cos(tEnd);
          const y1 = cy + R * Math.sin(tEnd);
          trackSvg = `<path d="M ${x0.toFixed(2)},${y0.toFixed(2)} A ${R},${R} 0 ${largeArc} 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${trackVar}" stroke-width="6.5" stroke-linecap="round" />`;
        }
      }
    }
  }

  return `
    <div class="wavy-ring-wrap tone-${_esc(tone)}">
      <svg class="wavy-ring-svg" viewBox="0 0 112 112" aria-hidden="true">
        ${trackSvg}
        ${activeSvg}
      </svg>
      <div class="wavy-ring-center">
        <div class="wavy-ring-val">${pct !== null ? `${Math.round(pct)}%` : "--"}</div>
        <div class="wavy-ring-lbl">${_esc(label)}</div>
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

function _m3ProgressBarHtml(pct, tone = "primary", wavy = true) {
  const safe = Math.max(0, Math.min(100, _num(pct, 0)));
  const showRest = safe < 97;
  const clipStyle = safe <= 0
    ? "width:0;display:none"
    : (showRest ? `width:calc(${safe.toFixed(1)}% - 3px)` : "width:100%");
  const activeInner = wavy
    ? `<svg class="m3-wave-svg" viewBox="0 0 540 14" preserveAspectRatio="none" aria-hidden="true">
         <path d="${_WAVY_LINEAR_PATH}" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" />
       </svg>`
    : `<div class="m3-flat-fill"></div>`;
  return `
    <div class="m3-wavy-bar ${wavy ? "" : "flat"} tone-${_esc(tone)}">
      <div class="m3-wave-clip" style="${clipStyle}">
        ${activeInner}
      </div>
      ${showRest ? `<div class="m3-track-rest"><span class="m3-stop-dot"></span></div>` : ""}
    </div>
  `;
}

function _calcFlowMetrics(mbps, speedMode = "realtime") {
  const v = Math.max(0, _num(mbps, 0) || 0);
  if (speedMode === "off") {
    return { rate: 0, amp: 0.48, op: 0.72, idle: false, dur: "2.20s" };
  }
  if (speedMode === "constant") {
    return { rate: 1.0, amp: 0.68, op: 0.92, idle: false, dur: "2.20s" };
  }
  if (v < 0.05) {
    return { rate: 0.22, amp: 0.22, op: 0.34, idle: true, dur: "6.40s" };
  }
  const norm = Math.min(1, Math.log10(1 + v * 2.5) / 3.4);
  const rate = Number((0.45 + norm * 3.15).toFixed(2));
  const amp = Number((0.34 + norm * 0.66).toFixed(2));
  const op = Number((0.52 + norm * 0.48).toFixed(2));
  const dur = `${(2.2 / rate).toFixed(2)}s`;
  return { rate, amp, op, idle: false, dur };
}

const _SPECTRUM_WEIGHTS = [
  0.24, 0.36, 0.54, 0.72, 0.88, 0.96, 0.80, 0.60, 0.42, 0.32, 0.50,
  0.70, 0.92, 1.00, 0.84, 0.62, 0.44, 0.34, 0.54, 0.76, 0.86, 0.48,
];

function _networkBridgeHtml(style, netLabel = "Jaringan") {
  if (style === "none") return "";
  const safeNetLabel = _esc(netLabel || "Jaringan");

  if (style === "ethernet") {
    return `
      <span class="bridge-pill"><span class="bridge-led down"></span> NAS</span>
      <div class="bridge-track fade-mask">
        <svg class="eth-svg" viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true">
          <line class="eth-dash down" x1="0" y1="6" x2="320" y2="6" stroke="var(--md-sys-color-primary)" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="4 6" />
          <line class="eth-dash up" x1="0" y1="16" x2="320" y2="16" stroke="var(--md-sys-color-tertiary)" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="4 6" />
          <g class="eth-chev down" fill="none" stroke="var(--md-sys-color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,3 L 148,6 L 152,9" opacity="1.0" />
            <path d="M 160,3 L 156,6 L 160,9" opacity="0.65" />
            <path d="M 168,3 L 164,6 L 168,9" opacity="0.32" />
          </g>
          <g class="eth-chev down lag" fill="none" stroke="var(--md-sys-color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,3 L 148,6 L 152,9" opacity="1.0" />
            <path d="M 160,3 L 156,6 L 160,9" opacity="0.65" />
            <path d="M 168,3 L 164,6 L 168,9" opacity="0.32" />
          </g>
          <g class="eth-chev up" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,13 L 156,16 L 152,19" opacity="0.32" />
            <path d="M 160,13 L 164,16 L 160,19" opacity="0.65" />
            <path d="M 168,13 L 172,16 L 168,19" opacity="1.0" />
          </g>
          <g class="eth-chev up lag" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,13 L 156,16 L 152,19" opacity="0.32" />
            <path d="M 160,13 L 164,16 L 160,19" opacity="0.65" />
            <path d="M 168,13 L 172,16 L 168,19" opacity="1.0" />
          </g>
        </svg>
      </div>
      <span class="bridge-pill alt">${safeNetLabel} <span class="bridge-led up"></span></span>
    `;
  }

  if (style === "spectrum") {
    const n = _SPECTRUM_WEIGHTS.length;
    const barsHtml = _SPECTRUM_WEIGHTS.map((w, idx) => {
      const edge = Math.min(idx, n - 1 - idx);
      const edgeOp = edge === 0 ? 0.48 : (edge === 1 ? 0.72 : 0.94);
      const barMin = (w * 0.28).toFixed(2);
      const barMax = Math.min(1, w * 0.95).toFixed(2);
      const delay = `${(-idx * 0.14).toFixed(2)}s`;
      const toneCls = idx % 2 === 0 ? "down" : "up";
      return `<span class="sp-bar ${toneCls}" style="--bar-rest:${w};--bar-min:${barMin};--bar-max:${barMax};--bar-delay:${delay};opacity:${edgeOp}"></span>`;
    }).join("");
    return `
      <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} NAS</span>
      <div class="bridge-track">
        <div class="sp-wrap">${barsHtml}</div>
      </div>
      <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} ${safeNetLabel}</span>
    `;
  }

  if (style === "rail") {
    return `
      <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} NAS</span>
      <div class="mid-track">
        <div class="mid-side fade-mask">
          <div class="fiber-rail"><span class="rail-bead down"></span></div>
          <div class="fiber-rail"><span class="rail-bead up"></span></div>
        </div>
        <span class="mid-pill"><span class="mid-accent">&harr;</span><span class="mid-pill-val">LAN</span></span>
        <div class="mid-side fade-mask">
          <div class="fiber-rail"><span class="rail-bead down lag"></span></div>
          <div class="fiber-rail"><span class="rail-bead up lag"></span></div>
        </div>
      </div>
      <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} ${safeNetLabel}</span>
    `;
  }

  if (style === "wavy") {
    const topWave = _buildWavePath(540, 6.5, 1.5, 13);
    const botWave = _buildWavePath(540, 14.5, 1.5, 13);
    return `
      <span class="bridge-pill">NAS</span>
      <div class="bridge-track fade-mask">
        <svg class="bridge-line" viewBox="0 0 540 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="${topWave}" fill="none" stroke="var(--md-sys-color-primary)" stroke-opacity="0.46" stroke-width="1.9" stroke-linecap="round" class="bridge-wave down"/>
          <path d="${botWave}" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-opacity="0.46" stroke-width="1.9" stroke-linecap="round" class="bridge-wave-rev up"/>
        </svg>
        <span class="wavy-cap down"></span>
        <span class="wavy-cap up"></span>
      </div>
      <span class="bridge-pill alt">${safeNetLabel}</span>
    `;
  }

  return `
    <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} NAS</span>
    <div class="bridge-track fade-mask">
      <div class="fiber-lanes">
        <div class="fiber-rail">
          <span class="fiber-comet down"><span class="comet-head"></span></span>
          <span class="fiber-comet down lag"><span class="comet-head"></span></span>
        </div>
        <div class="fiber-rail">
          <span class="fiber-comet up"><span class="comet-head"></span></span>
          <span class="fiber-comet up lag"><span class="comet-head"></span></span>
        </div>
      </div>
    </div>
    <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} ${safeNetLabel}</span>
  `;
}

function _smoothSparkSvg(values, stroke, fillId) {
  const pts = values.length >= 2 ? values : [0, ...(values.length ? values : [0])];
  const w = 160;
  const h = 38;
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
          <stop offset="0%" stop-color="${stroke}" stop-opacity="0.30" />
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

function _shapeIconBadgeHtml(shapeKey, iconHtml, toneClass = "primary") {
  const path = _SHAPE_CACHE[shapeKey] || _SHAPE_CACHE.squircle_40;
  return `
    <div class="m3-shape-badge ${toneClass}">
      <svg class="m3-shape-bg" viewBox="0 0 40 40" aria-hidden="true">
        <path d="${path}" fill="currentColor" />
      </svg>
      <span class="m3-shape-fg">${iconHtml}</span>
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

    /* @material/web Component Design Tokens */
    --md-ripple-hover-opacity: 0.08;
    --md-ripple-pressed-opacity: 0.14;
    --md-focus-ring-color: var(--md-sys-color-primary);
    --md-switch-track-width: 52px;
    --md-switch-track-height: 32px;
    --md-filled-tonal-button-container-shape: 9999px;

    /* Official M3 Expressive Spring Motion Physics (m3.material.io) */
    --md-sys-motion-spring-fast-spatial: cubic-bezier(0.42, 1.67, 0.21, 0.90);
    --md-sys-motion-spring-default-spatial: cubic-bezier(0.38, 1.21, 0.22, 1.00);
    --md-sys-motion-spring-slow-spatial: cubic-bezier(0.39, 1.29, 0.35, 0.98);
    --md-sys-motion-spring-fast-effects: cubic-bezier(0.31, 0.94, 0.34, 1.00);
    --md-sys-motion-spring-default-effects: cubic-bezier(0.34, 0.80, 0.34, 1.00);
    --md-sys-motion-spring-slow-effects: cubic-bezier(0.34, 0.88, 0.34, 1.00);

    /* Shape Tokens */
    --md-sys-shape-corner-small: 10px;
    --md-sys-shape-corner-medium: 16px;
    --md-sys-shape-corner-large: 24px;
    --md-sys-shape-corner-extra-large: 32px;
    --md-sys-shape-corner-full: 9999px;

    --tone-primary: var(--md-sys-color-primary);
    --tone-secondary: var(--md-sys-color-secondary);
    --tone-tertiary: var(--md-sys-color-tertiary);
    --tone-warn: var(--md-sys-color-warning);
    --tone-bad: var(--md-sys-color-error);
  }

  ha-card {
    --md-sys-color-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
    --md-sys-color-on-surface: var(--primary-text-color, #1b1d24);
    --md-sys-color-on-surface-variant: var(--secondary-text-color, #585f70);
    --md-sys-color-primary: var(--primary-color, #0b57d0);
  }
  ha-card.mode-explicit.mode-dark {
    --md-sys-color-surface: #14161c;
    --md-sys-color-on-surface: #e8eaf2;
    --md-sys-color-on-surface-variant: #9aa2b4;
  }
  ha-card.mode-explicit.mode-light {
    --md-sys-color-surface: #ffffff;
    --md-sys-color-on-surface: #1b1d24;
    --md-sys-color-on-surface-variant: #585f70;
  }

  ha-card.mode-light {
    --md-surface-tint: color-mix(in srgb, var(--md-sys-color-primary) 22%, var(--md-sys-color-on-surface));
    --md-sys-color-surface-container-lowest: color-mix(in srgb, var(--md-sys-color-surface) 97%, #ffffff 3%);
    --md-sys-color-surface-container-low: color-mix(in srgb, var(--md-sys-color-surface) 96%, var(--md-surface-tint) 4%);
    --md-sys-color-surface-container: color-mix(in srgb, var(--md-sys-color-surface) 93%, var(--md-surface-tint) 7%);
    --md-sys-color-surface-container-high: color-mix(in srgb, var(--md-sys-color-surface) 89%, var(--md-surface-tint) 11%);
    --md-sys-color-surface-container-highest: color-mix(in srgb, var(--md-sys-color-surface) 84%, var(--md-surface-tint) 16%);
    --md-sys-color-outline: color-mix(in srgb, var(--md-sys-color-on-surface) 28%, transparent);
    --md-sys-color-outline-variant: color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);

    --md-sys-color-primary-filled: var(--md-sys-color-primary);
    --md-sys-color-primary-accent-end: color-mix(in srgb, var(--md-sys-color-primary) 76%, var(--md-sys-color-on-surface));
    --md-sys-color-on-primary: #ffffff;
    --md-sys-color-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 13%, var(--md-sys-color-surface));
    --md-sys-color-on-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 64%, var(--md-sys-color-on-surface));

    --md-sys-color-secondary: color-mix(in srgb, var(--md-sys-color-primary) 68%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-secondary-container: color-mix(in srgb, var(--md-sys-color-primary) 12%, var(--md-sys-color-surface-container-low));
    --md-sys-color-on-secondary-container: var(--md-sys-color-on-primary-container);

    --md-sys-color-tertiary: color-mix(in srgb, var(--md-sys-color-primary) 54%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 13%, var(--md-sys-color-surface));
    --md-sys-color-on-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 62%, var(--md-sys-color-on-surface));

    --md-sys-color-success: #15803d;
    --md-sys-color-success-container: color-mix(in srgb, #16a34a 13%, var(--md-sys-color-surface));
    --md-sys-color-on-success-container: #14532d;

    --md-sys-color-warning: #b45309;
    --md-sys-color-warning-container: color-mix(in srgb, #d97706 14%, var(--md-sys-color-surface));
    --md-sys-color-on-warning-container: #78350f;

    --md-sys-color-error: #dc2626;
    --md-sys-color-error-container: color-mix(in srgb, #dc2626 13%, var(--md-sys-color-surface));
    --md-sys-color-on-error-container: #7f1d1d;
  }

  ha-card.mode-dark {
    --md-sys-color-primary: var(--primary-color, #7cacf8);
    --md-surface-tint: color-mix(in srgb, var(--md-sys-color-primary) 24%, var(--md-sys-color-on-surface));
    --md-sys-color-surface-container-lowest: color-mix(in srgb, var(--md-sys-color-surface) 94%, #000000 6%);
    --md-sys-color-surface-container-low: color-mix(in srgb, var(--md-sys-color-surface) 95%, var(--md-surface-tint) 5%);
    --md-sys-color-surface-container: color-mix(in srgb, var(--md-sys-color-surface) 91%, var(--md-surface-tint) 9%);
    --md-sys-color-surface-container-high: color-mix(in srgb, var(--md-sys-color-surface) 86%, var(--md-surface-tint) 14%);
    --md-sys-color-surface-container-highest: color-mix(in srgb, var(--md-sys-color-surface) 80%, var(--md-surface-tint) 20%);
    --md-sys-color-outline: color-mix(in srgb, var(--md-sys-color-on-surface) 30%, transparent);
    --md-sys-color-outline-variant: color-mix(in srgb, var(--md-sys-color-on-surface) 12%, transparent);

    --md-sys-color-primary-filled: color-mix(in srgb, var(--md-sys-color-primary) 80%, #0b1220);
    --md-sys-color-primary-accent-end: color-mix(in srgb, var(--md-sys-color-primary) 62%, #0b1220);
    --md-sys-color-on-primary: #ffffff;
    --md-sys-color-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 18%, var(--md-sys-color-surface));
    --md-sys-color-on-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 42%, var(--md-sys-color-on-surface));

    --md-sys-color-secondary: color-mix(in srgb, var(--md-sys-color-primary) 72%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-secondary-container: color-mix(in srgb, var(--md-sys-color-primary) 16%, var(--md-sys-color-surface-container));
    --md-sys-color-on-secondary-container: var(--md-sys-color-on-primary-container);

    --md-sys-color-tertiary: color-mix(in srgb, var(--md-sys-color-primary) 62%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 18%, var(--md-sys-color-surface));
    --md-sys-color-on-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 45%, var(--md-sys-color-on-surface));

    --md-sys-color-success: #34d399;
    --md-sys-color-success-container: color-mix(in srgb, #10b981 18%, var(--md-sys-color-surface));
    --md-sys-color-on-success-container: #86efac;

    --md-sys-color-warning: #fbbf24;
    --md-sys-color-warning-container: color-mix(in srgb, #f59e0b 18%, var(--md-sys-color-surface));
    --md-sys-color-on-warning-container: #fde68a;

    --md-sys-color-error: #f87171;
    --md-sys-color-error-container: color-mix(in srgb, #ef4444 19%, var(--md-sys-color-surface));
    --md-sys-color-on-error-container: #fecaca;
  }

  /* Curated Harmonious Color Theme Presets */
  ha-card.mode-light.theme-zimaos {
    --md-sys-color-primary: #0b57d0;
    --md-sys-color-primary-filled: #0b57d0;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #0284c7;
  }
  ha-card.mode-dark.theme-zimaos {
    --md-sys-color-primary: #6ea8fe;
    --md-sys-color-primary-filled: #2563eb;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #38bdf8;
  }
  ha-card.mode-light.theme-teal {
    --md-sys-color-primary: #0f766e;
    --md-sys-color-primary-filled: #0f766e;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #0284c7;
  }
  ha-card.mode-dark.theme-teal {
    --md-sys-color-primary: #2dd4bf;
    --md-sys-color-primary-filled: #0d9488;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #38bdf8;
  }
  ha-card.mode-light.theme-violet {
    --md-sys-color-primary: #6d28d9;
    --md-sys-color-primary-filled: #6d28d9;
    --md-sys-color-primary-accent-end: #4f46e5;
    --md-sys-color-tertiary: #4f46e5;
  }
  ha-card.mode-dark.theme-violet {
    --md-sys-color-primary: #a78bfa;
    --md-sys-color-primary-filled: #7c3aed;
    --md-sys-color-primary-accent-end: #4f46e5;
    --md-sys-color-tertiary: #818cf8;
  }
  ha-card.mode-light.theme-amber {
    --md-sys-color-primary: #b45309;
    --md-sys-color-primary-filled: #b45309;
    --md-sys-color-primary-accent-end: #c2410c;
    --md-sys-color-tertiary: #d97706;
  }
  ha-card.mode-dark.theme-amber {
    --md-sys-color-primary: #fbbf24;
    --md-sys-color-primary-filled: #d97706;
    --md-sys-color-primary-accent-end: #ea580c;
    --md-sys-color-tertiary: #fb923c;
  }
  ha-card.mode-light.theme-rose {
    --md-sys-color-primary: #be123c;
    --md-sys-color-primary-filled: #be123c;
    --md-sys-color-primary-accent-end: #9d174d;
    --md-sys-color-tertiary: #db2777;
  }
  ha-card.mode-dark.theme-rose {
    --md-sys-color-primary: #fb7185;
    --md-sys-color-primary-filled: #e11d48;
    --md-sys-color-primary-accent-end: #be185d;
    --md-sys-color-tertiary: #f472b6;
  }
  ha-card.mode-light.theme-monochrome {
    --md-sys-color-primary: #334155;
    --md-sys-color-primary-filled: #1e293b;
    --md-sys-color-primary-accent-end: #475569;
    --md-sys-color-tertiary: #64748b;
  }
  ha-card.mode-dark.theme-monochrome {
    --md-sys-color-primary: #cbd5e1;
    --md-sys-color-primary-filled: #475569;
    --md-sys-color-primary-accent-end: #334155;
    --md-sys-color-tertiary: #94a3b8;
  }

  @keyframes zmM3Pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.22); opacity: 0.55; } }
  @keyframes zmM3CookieSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes zmM3Spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes zmM3NavPillIn { from { transform: scaleX(0.45); opacity: 0.35; } to { transform: scaleX(1); opacity: 1; } }
  @keyframes zmM3TabSpring { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes zmM3WaveSlide { from { transform: translateX(0); } to { transform: translateX(-20px); } }
  @keyframes zmFlowDownComet { 0% { left: 100%; opacity: 0; } 12% { opacity: var(--flow-down-op, 0.92); } 88% { opacity: var(--flow-down-op, 0.92); } 100% { left: -46px; opacity: 0; } }
  @keyframes zmFlowUpComet { 0% { left: -46px; opacity: 0; } 12% { opacity: var(--flow-up-op, 0.90); } 88% { opacity: var(--flow-up-op, 0.90); } 100% { left: 100%; opacity: 0; } }
  @keyframes zmFlowDownDash { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 40; } }
  @keyframes zmFlowUpDash { from { stroke-dashoffset: 40; } to { stroke-dashoffset: 0; } }
  @keyframes zmFlowDownChev { 0% { transform: translateX(170px); opacity: 0; } 14% { opacity: var(--flow-down-op, 0.95); } 86% { opacity: var(--flow-down-op, 0.95); } 100% { transform: translateX(-170px); opacity: 0; } }
  @keyframes zmFlowUpChev { 0% { transform: translateX(-170px); opacity: 0; } 14% { opacity: var(--flow-up-op, 0.95); } 86% { opacity: var(--flow-up-op, 0.95); } 100% { transform: translateX(170px); opacity: 0; } }
  @keyframes zmFlowSpecBar { 0%, 100% { transform: scaleY(calc(0.24 + var(--bar-min, 0.14) * var(--flow-amp, 0.7))); } 50% { transform: scaleY(calc(0.24 + var(--bar-max, 0.76) * var(--flow-amp, 0.7))); } }
  @keyframes zmFlowDownBead { 0% { left: 104%; opacity: 0; } 15% { opacity: var(--flow-down-op, 0.95); } 85% { opacity: var(--flow-down-op, 0.95); } 100% { left: -8px; opacity: 0; } }
  @keyframes zmFlowUpBead { 0% { left: -8px; opacity: 0; } 15% { opacity: var(--flow-up-op, 0.95); } 85% { opacity: var(--flow-up-op, 0.95); } 100% { left: 104%; opacity: 0; } }
  @keyframes zmFlowDownWave { from { transform: translateX(0); } to { transform: translateX(-26px); } }
  @keyframes zmFlowUpWave { from { transform: translateX(-26px); } to { transform: translateX(0); } }
  @keyframes zmFlowLedPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.42; transform: scale(0.84); } }
  @keyframes zmM3DotPing { 0%, 100% { transform: scale(0.92); opacity: 0.3; } 50% { transform: scale(1.55); opacity: 0.08; } }
  @keyframes zmM3SpringIn { from { opacity: 0; transform: translateY(-6px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes zmM3RippleGrow { from { transform: scale(0); opacity: var(--md-ripple-pressed-opacity); } to { transform: scale(2.5); opacity: var(--md-ripple-pressed-opacity); } }

  ha-card {
    position: relative;
    overflow: hidden;
    background: var(--md-sys-color-surface);
    color: var(--md-sys-color-on-surface);
    border-radius: var(--ha-card-border-radius, var(--md-sys-shape-corner-extra-large));
    padding: 18px;
    border: 1px solid var(--md-sys-color-outline-variant);
    box-shadow: 0 2px 12px -4px color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);
    box-sizing: border-box;
    font-variant-numeric: tabular-nums;
    font-family: "Roboto Flex", "Google Sans Flex", "Google Sans", var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", "Liberation Sans", Arial, system-ui, sans-serif);
  }
  .compact { padding: 14px; }
  .hidden { display: none !important; }
  .section { margin-top: 16px; position: relative; }
  .compact .section { margin-top: 12px; }
  .no-anim * { animation: none !important; transition: none !important; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }

  button:focus-visible, a:focus-visible, [data-action]:focus-visible {
    outline: 3px solid var(--md-focus-ring-color);
    outline-offset: 2px;
  }

  .ui-ico { width: 15px; height: 15px; flex-shrink: 0; display: inline-block; vertical-align: -2px; }

  .m3-ripple {
    position: absolute;
    border-radius: 50%;
    background: currentColor;
    pointer-events: none;
    animation: zmM3RippleGrow 320ms var(--md-sys-motion-spring-default-effects) forwards;
    transition: opacity 260ms var(--md-sys-motion-spring-fast-effects);
  }
  .m3-ripple.releasing { opacity: 0 !important; }

  /* M3 Typography Roles */
  .section-title {
    font-size: 13.5px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--md-sys-color-on-surface);
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .section-meta {
    font-size: 11px;
    font-weight: 700;
    padding: 4px 11px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
  }

  .inline-toast {
    margin-top: 10px;
    padding: 9px 14px;
    border-radius: var(--md-sys-shape-corner-full);
    font-size: 12px;
    font-weight: 700;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    animation: zmM3SpringIn 350ms var(--md-sys-motion-spring-fast-spatial);
  }

  /* ------------------------------------------------------------------
   * Editorial M3 Expressive Hero Surface
   * ------------------------------------------------------------------ */
  .hero-card {
    position: relative;
    border-radius: 28px;
    padding: 18px 20px;
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--md-sys-color-primary) 15%, var(--md-sys-color-surface-container-low)) 0%,
      var(--md-sys-color-surface-container) 100%
    );
    border: 1px solid color-mix(in srgb, var(--md-sys-color-primary) 20%, var(--md-sys-color-outline-variant));
    color: var(--md-sys-color-on-surface);
    overflow: hidden;
  }
  ha-card.is-offline .hero-card {
    background: var(--md-sys-color-error-container);
    border-color: color-mix(in srgb, var(--md-sys-color-error) 35%, transparent);
    color: var(--md-sys-color-on-error-container);
  }
  .hero-top { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .hero-meta { flex: 1; min-width: 0; }
  .hero-eyebrow { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 11px; font-weight: 800;
    background: var(--md-sys-color-surface-container-lowest);
    color: var(--md-sys-color-on-success-container);
  }
  .pill.offline { color: var(--md-sys-color-on-error-container); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--md-sys-color-success); }
  .pill.offline .dot { background: var(--md-sys-color-error); }
  .pill.online .dot { animation: zmM3Pulse 2.4s ease-in-out infinite; }

  .hdr-title {
    font-size: 22px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.15;
    color: var(--md-sys-color-on-surface);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .hdr-sub { margin-top: 8px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .hdr-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 4px 10px; border-radius: var(--md-sys-shape-corner-small); font-size: 11px; font-weight: 700;
    background: var(--md-sys-color-surface-container-lowest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .hdr-chip.pill-shape { border-radius: var(--md-sys-shape-corner-full); }

  .nas-badge { width: 62px; height: 62px; flex-shrink: 0; overflow: visible; }
  .nas-cookie-bg { transform-origin: 31px 31px; animation: zmM3CookieSpin 30s linear infinite; }

  .hero-update-banner {
    margin-top: 12px;
    padding: 6px 12px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-warning-container);
    color: var(--md-sys-color-on-warning-container);
    display: inline-flex; align-items: center; gap: 7px;
    font-size: 11.5px; font-weight: 700;
  }
  .is-clickable {
    cursor: pointer;
    transition:
      transform 250ms var(--md-sys-motion-spring-fast-spatial),
      border-color 180ms var(--md-sys-motion-spring-fast-effects);
  }
  .is-clickable:hover { border-color: color-mix(in srgb, var(--md-sys-color-primary) 42%, transparent); }
  .is-clickable:active { transform: scale(0.985); }

  /* ------------------------------------------------------------------
   * Authentic M3 Navigation Bar (Icon Pill + Label Stack)
   * ------------------------------------------------------------------ */
  .tab-bar {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;
    margin-top: 14px; padding: 8px 6px;
    border-radius: 26px;
    background: var(--md-sys-color-surface-container);
  }
  .tab-btn {
    position: relative; overflow: hidden;
    border: none; background: transparent; color: var(--md-sys-color-on-surface-variant);
    padding: 4px 2px; border-radius: 16px; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    transition: transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-nav-pill {
    width: 56px; height: 30px; border-radius: var(--md-sys-shape-corner-full);
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--md-sys-color-on-surface-variant);
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .tab-btn:hover .m3-nav-pill {
    background: color-mix(in srgb, var(--md-sys-color-on-surface) var(--md-ripple-hover-opacity), transparent);
  }
  .tab-btn:active .m3-nav-pill { transform: scale(0.92); }
  .tab-btn.active .m3-nav-pill {
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    animation: zmM3NavPillIn 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-nav-lbl { font-size: 11.5px; font-weight: 700; line-height: 1.1; }
  .tab-btn.active .m3-nav-lbl { color: var(--md-sys-color-on-surface); font-weight: 800; }
  .tab-ico { width: 18px; height: 18px; flex-shrink: 0; }
  .tab-panel.tab-enter { animation: zmM3TabSpring 480ms var(--md-sys-motion-spring-default-spatial); }

  /* ------------------------------------------------------------------
   * Asymmetric M3 Expressive Compute Bento Grid (Tab 1 Resources)
   * ------------------------------------------------------------------ */
  .bento-compute {
    display: grid; grid-template-columns: 1.02fr 1fr; gap: 10px;
  }
  .bento-hero-cpu {
    border-radius: 28px; padding: 14px;
    background: var(--md-sys-color-surface-container-low);
    border: 1px solid var(--md-sys-color-outline-variant);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    position: relative;
  }
  .wavy-ring-wrap { position: relative; width: 112px; height: 112px; display: flex; align-items: center; justify-content: center; }
  .wavy-ring-svg { width: 112px; height: 112px; display: block; }
  .wavy-ring-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
  .wavy-ring-val { font-size: 26px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--md-sys-color-on-surface); }
  .wavy-ring-lbl { font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; }
  .cpu-core-pill {
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    font-size: 11px; font-weight: 700;
  }

  .bento-stack { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .bento-metric-card {
    flex: 1; border-radius: 24px; padding: 13px 15px;
    display: flex; flex-direction: column; justify-content: space-between; gap: 8px; min-width: 0;
  }
  .bento-metric-card.mem,
  .bento-metric-card.st {
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface-variant);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .bento-metric-card.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .bento-metric-card.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .bento-metric-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .bento-metric-title { font-size: 13px; font-weight: 800; color: var(--md-sys-color-on-surface); }
  .bento-metric-sub { font-size: 11px; font-weight: 600; opacity: 0.92; white-space: nowrap; }
  .bento-metric-pct { font-size: 24px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--md-sys-color-on-surface); }

  .hw-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
  .hw-chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface);
    font-size: 11px; font-weight: 700;
  }

  /* ------------------------------------------------------------------
   * M3 Progress Bars (Wavy + Flat Gapped with Stop Indicator Dot)
   * ------------------------------------------------------------------ */
  .m3-wavy-bar {
    display: flex; align-items: center; gap: 5px; width: 100%; height: 14px;
    color: var(--md-sys-color-primary);
  }
  .m3-wavy-bar.tone-primary { color: var(--md-sys-color-primary); }
  .m3-wavy-bar.tone-secondary { color: var(--md-sys-color-secondary); }
  .m3-wavy-bar.tone-tertiary { color: var(--md-sys-color-tertiary); }
  .m3-wavy-bar.tone-warn { color: var(--md-sys-color-warning); }
  .m3-wavy-bar.tone-bad { color: var(--md-sys-color-error); }
  .m3-wave-clip {
    display: block;
    position: relative; height: 14px; overflow: hidden; border-radius: 7px; flex: 0 0 auto;
    transition: width 500ms var(--md-sys-motion-spring-default-spatial);
  }
  .m3-wave-svg {
    display: block; width: 540px; max-width: none; height: 14px;
    animation: zmM3WaveSlide 1.4s linear infinite;
  }
  .m3-flat-fill {
    margin-top: 4px; width: 100%; height: 6px; border-radius: var(--md-sys-shape-corner-full); background: currentColor;
  }
  .m3-track-rest {
    position: relative; flex: 1; min-width: 8px; height: 6px;
    border-radius: var(--md-sys-shape-corner-full);
    background: color-mix(in srgb, currentColor 22%, transparent);
    display: flex; align-items: center; justify-content: flex-end; padding-right: 1px;
  }
  .m3-stop-dot {
    width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0;
  }

  /* ------------------------------------------------------------------
   * Unified M3 Network Telemetry Bento
   * ------------------------------------------------------------------ */
  .net-shell {
    border-radius: 28px; padding: 14px;
    background: var(--md-sys-color-surface-container-low);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .flow-bridge {
    display: flex; align-items: center; gap: 10px; margin-bottom: 10px; padding: 6px 10px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    border: 1px solid var(--md-sys-color-outline-variant);
    min-height: 36px; box-sizing: border-box;
  }
  .flow-bridge.bridge-static * { animation: none !important; }
  .bridge-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    font-size: 10.5px; font-weight: 800; flex-shrink: 0; white-space: nowrap;
  }
  .bridge-pill.alt {
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
  }
  .bridge-ico { width: 12px; height: 12px; vertical-align: 0; }
  .bridge-track { position: relative; flex: 1; height: 22px; min-width: 50px; overflow: hidden; display: flex; align-items: center; }
  .fade-mask {
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  }

  /* Opsi 1: Fiber-Optic Packet Stream */
  .fiber-lanes {
    width: 100%; height: 18px;
    display: flex; flex-direction: column; justify-content: space-between; padding: 3px 0;
  }
  .fiber-rail {
    position: relative; width: 100%; height: 2px; border-radius: var(--md-sys-shape-corner-full);
    background: color-mix(in srgb, var(--md-sys-color-on-surface) 14%, transparent);
  }
  .fiber-comet {
    position: absolute; top: 50%; transform: translateY(-50%);
    height: 4px; border-radius: var(--md-sys-shape-corner-full);
    display: flex; align-items: center;
  }
  .fiber-comet.down {
    width: 44px; left: 14%; justify-content: flex-start;
    background: linear-gradient(270deg, transparent 0%, var(--md-sys-color-primary) 100%);
    animation: zmFlowDownComet var(--flow-down-base, 2.2s) linear infinite;
  }
  .fiber-comet.down.lag { left: 58%; animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .fiber-comet.up {
    width: 40px; left: 32%; justify-content: flex-end;
    background: linear-gradient(90deg, transparent 0%, var(--md-sys-color-tertiary) 100%);
    animation: zmFlowUpComet var(--flow-up-base, 2.2s) linear infinite;
  }
  .fiber-comet.up.lag { left: 74%; animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }
  .comet-head { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .fiber-comet.down .comet-head { background: var(--md-sys-color-primary); box-shadow: 0 0 6px var(--md-sys-color-primary); }
  .fiber-comet.up .comet-head { background: var(--md-sys-color-tertiary); box-shadow: 0 0 6px var(--md-sys-color-tertiary); }
  .flow-bridge.is-down-idle .fiber-comet.down { opacity: 0.34; }
  .flow-bridge.is-up-idle .fiber-comet.up { opacity: 0.34; }

  /* Opsi 2: Ethernet Chevron Link */
  .bridge-led {
    width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
    background: var(--md-sys-color-success);
    box-shadow: 0 0 5px var(--md-sys-color-success);
    animation: zmFlowLedPulse var(--flow-spec-base, 1.4s) ease-in-out infinite;
  }
  .flow-bridge.is-down-idle .bridge-led.down,
  .flow-bridge.is-up-idle .bridge-led.up {
    animation: none; opacity: 0.42; box-shadow: none;
  }
  .eth-svg { width: 100%; height: 22px; display: block; }
  .eth-dash.down { animation: zmFlowDownDash var(--flow-down-base, 2.2s) linear infinite; }
  .eth-dash.up { animation: zmFlowUpDash var(--flow-up-base, 2.2s) linear infinite; }
  .eth-chev.down { transform: translateX(-80px); animation: zmFlowDownChev var(--flow-down-base, 2.2s) linear infinite; }
  .eth-chev.down.lag { transform: translateX(65px); animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .eth-chev.up { transform: translateX(-65px); animation: zmFlowUpChev var(--flow-up-base, 2.2s) linear infinite; }
  .eth-chev.up.lag { transform: translateX(80px); animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }

  /* Opsi 3: M3 Spectrum / Pulse Bars */
  .sp-wrap {
    width: 100%; height: 22px; padding: 0 4px; box-sizing: border-box;
    display: flex; align-items: center; justify-content: space-between; gap: 3px;
  }
  .sp-bar {
    flex: 1; max-width: 6px; height: 20px; border-radius: var(--md-sys-shape-corner-full);
    transform-origin: center; transform: scaleY(var(--bar-rest, 0.5));
    animation: zmFlowSpecBar var(--flow-spec-base, 1.8s) ease-in-out var(--bar-delay, 0s) infinite;
  }
  .sp-bar.down { background: var(--md-sys-color-primary); }
  .sp-bar.up { background: var(--md-sys-color-tertiary); }

  /* Opsi 4: Clean Rail + Live Pill */
  .mid-track { position: relative; flex: 1; height: 22px; display: flex; align-items: center; min-width: 50px; overflow: hidden; }
  .mid-side { position: relative; flex: 1; height: 16px; display: flex; flex-direction: column; justify-content: space-between; padding: 3px 0; min-width: 20px; }
  .mid-pill {
    padding: 2px 9px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-lowest);
    border: 1px solid var(--md-sys-color-outline-variant);
    color: var(--md-sys-color-on-surface-variant);
    font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;
    white-space: nowrap; flex-shrink: 0; margin: 0 4px; z-index: 2;
  }
  .mid-accent { color: var(--md-sys-color-primary); }
  .rail-bead {
    position: absolute; top: 50%; transform: translateY(-50%);
    width: 7px; height: 7px; border-radius: 50%;
  }
  .rail-bead.down {
    left: 28%; background: var(--md-sys-color-primary); box-shadow: 0 0 6px var(--md-sys-color-primary);
    animation: zmFlowDownBead var(--flow-down-base, 2.2s) linear infinite;
  }
  .rail-bead.down.lag { left: 58%; animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .rail-bead.up {
    left: 64%; background: var(--md-sys-color-tertiary); box-shadow: 0 0 6px var(--md-sys-color-tertiary);
    animation: zmFlowUpBead var(--flow-up-base, 2.2s) linear infinite;
  }
  .rail-bead.up.lag { left: 30%; animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }

  /* Opsi 5: Wavy M3 Refined */
  .bridge-line { width: 540px; max-width: none; height: 20px; flex-shrink: 0; }
  .bridge-wave { animation: zmFlowDownWave var(--flow-down-base, 2.2s) linear infinite; }
  .bridge-wave-rev { animation: zmFlowUpWave var(--flow-up-base, 2.2s) linear infinite; }
  .wavy-cap {
    position: absolute; transform: translate(-50%, -50%);
    width: 22px; height: 4px; border-radius: var(--md-sys-shape-corner-full);
  }
  .wavy-cap.down {
    top: 7px; left: 24%; background: var(--md-sys-color-primary); opacity: 0.9;
    animation: zmFlowDownBead var(--flow-down-base, 2.2s) linear infinite;
  }
  .wavy-cap.up {
    top: 15px; left: 68%; background: var(--md-sys-color-tertiary); opacity: 0.9;
    animation: zmFlowUpBead var(--flow-up-base, 2.2s) linear infinite;
  }
  .spark-dot-halo { transform-box: fill-box; transform-origin: center; animation: zmM3DotPing 2s ease-in-out infinite; }

  .traffic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .flow-card {
    border-radius: 20px; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; overflow: hidden;
  }
  .flow-card.down,
  .flow-card.up {
    background: var(--md-sys-color-surface-container);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .flow-card.down .flow-lbl .ui-ico { color: var(--md-sys-color-primary); }
  .flow-card.up .flow-lbl .ui-ico { color: var(--md-sys-color-tertiary); }
  .flow-head { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; white-space: nowrap; }
  .flow-lbl { font-size: 11px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .flow-peak { font-size: 10px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .flow-val { font-size: 22px; font-weight: 800; line-height: 1.1; letter-spacing: -0.025em; color: var(--md-sys-color-on-surface); }
  .flow-unit { font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); margin-left: 4px; }
  .spark { width: 100%; height: 38px; display: block; margin-top: 2px; }

  /* ------------------------------------------------------------------
   * M3 Shape-Shifting Drive Bays + Inspector
   * ------------------------------------------------------------------ */
  .faceplate-shell {
    border-radius: 28px; background: var(--md-sys-color-surface-container); padding: 12px;
  }
  .faceplate-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 2px 4px 10px 4px; font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant);
  }
  .faceplate-badge {
    padding: 3px 11px; border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 800;
    background: var(--md-sys-color-success-container); color: var(--md-sys-color-on-success-container);
  }
  .faceplate-badge.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .faceplate { display: grid; grid-template-columns: repeat(var(--bay-count, 3), minmax(0, 1fr)); gap: 8px; }
  .bay-tile {
    position: relative; overflow: hidden;
    display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 11px 6px;
    border-radius: 18px; cursor: pointer;
    background: var(--md-sys-color-surface-container-lowest);
    border: 1.5px solid transparent; min-width: 0;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .bay-tile:hover { transform: translateY(-3px); border-color: var(--md-sys-color-outline); }
  .bay-tile:active { transform: scale(0.95); border-radius: 12px; }
  .bay-tile.selected {
    border-radius: 28px;
    background: var(--md-sys-color-primary-container);
    border-color: var(--md-sys-color-primary);
  }
  .bay-tile.bad { background: var(--md-sys-color-error-container); border-color: var(--md-sys-color-error); }
  .bay-top { display: flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800; max-width: 100%; }
  .bay-led { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .bay-size { font-size: 12px; font-weight: 800; color: var(--md-sys-color-on-surface); }
  .bay-meta { font-size: 10px; font-weight: 600; color: var(--md-sys-color-on-surface-variant); }
  .bay-inspector {
    margin-top: 10px; padding: 13px 15px; border-radius: 24px;
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    animation: zmM3SpringIn 420ms var(--md-sys-motion-spring-default-spatial);
    font-size: 12px;
  }

  /* M3 Expressive Shape Badge Helper */
  .m3-shape-badge {
    position: relative; width: 40px; height: 40px; flex-shrink: 0;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .m3-shape-badge.primary { color: var(--md-sys-color-primary-container); }
  .m3-shape-badge.secondary { color: var(--md-sys-color-secondary-container); }
  .m3-shape-badge.tertiary { color: var(--md-sys-color-tertiary-container); }
  .m3-shape-badge.warn { color: var(--md-sys-color-warning-container); }
  .m3-shape-badge.bad { color: var(--md-sys-color-error-container); }
  .m3-shape-badge.neutral { color: var(--md-sys-color-surface-container-highest); }
  .m3-shape-bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .m3-shape-fg { position: relative; z-index: 1; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; color: var(--md-sys-color-on-surface); }
  .m3-shape-badge.primary .m3-shape-fg { color: var(--md-sys-color-on-primary-container); }
  .m3-shape-badge.secondary .m3-shape-fg { color: var(--md-sys-color-on-secondary-container); }
  .m3-shape-badge.tertiary .m3-shape-fg { color: var(--md-sys-color-on-tertiary-container); }
  .m3-shape-badge.warn .m3-shape-fg { color: var(--md-sys-color-on-warning-container); }
  .m3-shape-badge.bad .m3-shape-fg { color: var(--md-sys-color-on-error-container); }

  /* Quick Stat Bento Tiles */
  .stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
  .stat-tile {
    position: relative; overflow: hidden;
    border-radius: 22px; padding: 12px 8px; text-align: center; cursor: pointer;
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface-variant);
    border: 1px solid var(--md-sys-color-outline-variant);
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-fast-effects),
      border-color 200ms var(--md-sys-motion-spring-fast-effects);
  }
  .stat-tile:hover {
    transform: translateY(-3px); border-radius: 28px;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    border-color: color-mix(in srgb, var(--md-sys-color-primary) 40%, transparent);
  }
  .stat-tile.has-update {
    background: var(--md-sys-color-warning-container);
    color: var(--md-sys-color-on-warning-container);
    border-color: color-mix(in srgb, var(--md-sys-color-warning) 30%, transparent);
  }
  .stat-tile:active { transform: scale(0.94); border-radius: 14px; }
  .stat-num { font-size: 21px; font-weight: 800; line-height: 1.15; letter-spacing: -0.025em; color: var(--md-sys-color-on-surface); }
  .stat-lbl { font-size: 10.5px; font-weight: 700; opacity: 0.92; margin-top: 3px; }

  /* ------------------------------------------------------------------
   * M3 Expressive Segmented Lists & Connected Filter Chips (Apps/Storage/System)
   * ------------------------------------------------------------------ */
  .m3-seg-list { display: flex; flex-direction: column; gap: 3px; }
  .m3-seg-item {
    background: var(--md-sys-color-surface-container);
    padding: 10px 14px;
    border-radius: 6px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      margin 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-seg-item:first-child { border-top-left-radius: 24px; border-top-right-radius: 24px; }
  .m3-seg-item:last-child { border-bottom-left-radius: 24px; border-bottom-right-radius: 24px; }
  .m3-seg-item:only-child { border-radius: 24px; }
  .m3-seg-item.is-expanded {
    border-radius: 24px;
    margin: 5px 0;
    background: var(--md-sys-color-surface-container-high);
  }

  .toolbar { display: flex; flex-direction: column; gap: 9px; margin-bottom: 12px; }
  .search-wrap {
    width: 100%; box-sizing: border-box;
    display: flex; align-items: center; gap: 9px;
    padding: 0 16px; height: 44px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    border: 1.5px solid transparent;
    transition: border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .search-wrap:focus-within { border-color: var(--md-sys-color-primary); background: var(--md-sys-color-surface-container-highest); }
  .search-input {
    width: 100%; border: none; background: transparent; color: var(--md-sys-color-on-surface);
    padding: 8px 0; font-size: 13px; font-weight: 500; outline: none; font-family: inherit;
  }

  .filter-pills { display: flex; gap: 4px; flex-wrap: wrap; }
  .filter-pill {
    position: relative; overflow: hidden;
    padding: 7px 14px; border: none; border-radius: 8px;
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    font-size: 12px; font-weight: 700; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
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
    padding-left: 13px; padding-right: 15px;
  }

  .app-list { max-height: 450px; overflow-y: auto; }
  .app-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .app-left { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; cursor: pointer; }
  .app-img-icon {
    width: 40px; height: 40px; border-radius: 14px; object-fit: cover; flex-shrink: 0;
    background: var(--md-sys-color-primary-container);
  }
  .app-meta { min-width: 0; flex: 1; }
  .app-title { font-size: 13.5px; font-weight: 800; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--md-sys-color-on-surface); }
  .app-sub { font-size: 11px; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .app-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .app-detail {
    margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--md-sys-color-outline-variant);
    font-size: 11px; color: var(--md-sys-color-on-surface-variant);
    display: flex; flex-direction: column; gap: 8px;
    animation: zmM3SpringIn 360ms var(--md-sys-motion-spring-default-spatial);
  }
  .app-detail-actions { display: flex; flex-wrap: wrap; gap: 6px; }

  .mini-btn {
    position: relative; overflow: hidden;
    padding: 6px 12px; border-radius: var(--md-filled-tonal-button-container-shape); border: none;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
    font-size: 11px; font-weight: 700; cursor: pointer; text-decoration: none;
    display: inline-flex; align-items: center; gap: 5px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .mini-btn.icon-only { padding: 7px; border-radius: 50%; }
  .mini-btn:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .mini-btn:active { border-radius: 10px; transform: scale(0.93); }
  .mini-btn.tonal { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .mini-btn.update { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }

  /* Authentic @material/web <md-switch> Anatomy (52x32px) */
  .tg-btn { cursor: pointer; border: none; background: transparent; padding: 0; display: inline-flex; align-items: center; }
  .tg-track {
    position: relative;
    width: var(--md-switch-track-width); height: var(--md-switch-track-height);
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-highest);
    border: 2px solid var(--md-sys-color-outline);
    box-sizing: border-box; flex-shrink: 0;
    display: flex; align-items: center;
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .tg-thumb {
    width: 16px; height: 16px; border-radius: 50%;
    background: var(--md-sys-color-outline);
    color: var(--md-sys-color-surface);
    display: inline-flex; align-items: center; justify-content: center;
    transform: translateX(6px);
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      width 350ms var(--md-sys-motion-spring-fast-spatial),
      height 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .tg-ico { width: 13px; height: 13px; }
  .tg-btn.on .tg-track {
    background: var(--md-sys-color-primary-filled);
    border-color: var(--md-sys-color-primary-filled);
  }
  .tg-btn.on .tg-thumb {
    width: 24px; height: 24px;
    background: var(--md-sys-color-on-primary);
    color: var(--md-sys-color-primary-filled);
    transform: translateX(22px);
  }
  .tg-btn:active .tg-thumb { width: 28px; height: 28px; transform: translateX(0px); }
  .tg-btn.on:active .tg-thumb { width: 28px; height: 28px; transform: translateX(20px); }

  /* Storage & System Containers */
  .group-section { margin-bottom: 14px; }
  .group-section:last-child { margin-bottom: 0; }
  .bar-head { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; font-weight: 700; margin-bottom: 7px; gap: 8px; }
  .kv-seg { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 12px; }
  .kv-seg-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .kv-sub { font-size: 11px; color: var(--md-sys-color-on-surface-variant); margin-top: 2px; }

  .badge {
    display: inline-flex; align-items: center; padding: 3px 10px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 700;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .badge.ok { background: var(--md-sys-color-success-container); color: var(--md-sys-color-on-success-container); }
  .badge.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .badge.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }

  .action-box { background: var(--md-sys-color-surface-container); border-radius: 24px; padding: 14px; }
  .action-groups { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill-group { display: inline-flex; flex-wrap: wrap; gap: 3px; }
  .pill-btn {
    position: relative; overflow: hidden;
    cursor: pointer; border: none;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    border-radius: 10px; padding: 9px 14px; font-size: 12px; font-weight: 700;
    display: inline-flex; align-items: center; gap: 6px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .pill-btn:first-child { border-top-left-radius: var(--md-sys-shape-corner-full); border-bottom-left-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:last-child { border-top-right-radius: var(--md-sys-shape-corner-full); border-bottom-right-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .pill-btn:active { border-radius: 12px; transform: scale(0.94); }
  .pill-btn.tonal-alt { background: var(--md-sys-color-surface-container-highest); color: var(--md-sys-color-on-surface); }
  .pill-btn.danger-tonal { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .pill-btn.spinning .spin-ico { display: inline-flex; animation: zmM3Spin 0.7s linear infinite; }
  .pill-btn.danger-confirm {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-error); color: #ffffff;
  }

  /* M3 Expressive Inline Confirmation Sheet */
  .m3-dialog-card {
    margin-top: 12px; padding: 16px; border-radius: 26px;
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
    animation: zmM3SpringIn 400ms var(--md-sys-motion-spring-default-spatial);
  }
  .m3-dialog-head { display: flex; align-items: center; gap: 11px; margin-bottom: 8px; }
  .m3-dialog-title { font-size: 14px; font-weight: 800; color: var(--md-sys-color-on-surface); }
  .m3-dialog-desc { font-size: 12px; line-height: 1.4; opacity: 0.94; margin-bottom: 12px; }
  .m3-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .dlg-btn {
    position: relative; overflow: hidden; cursor: pointer; border: none;
    padding: 8px 15px; border-radius: var(--md-sys-shape-corner-full); font-size: 12px; font-weight: 800;
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .dlg-btn:active { transform: scale(0.94); }
  .dlg-btn.cancel { background: var(--md-sys-color-surface-container-lowest); color: var(--md-sys-color-on-surface); }
  .dlg-btn.confirm { background: var(--md-sys-color-error); color: #ffffff; }

  .empty-msg { font-size: 12px; color: var(--md-sys-color-on-surface-variant); padding: 16px; text-align: center; background: var(--md-sys-color-surface-container); border-radius: 24px; }

  @media (max-width: 500px) {
    .bento-compute { grid-template-columns: 1fr; }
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
    this._activeRipples = [];
    this._lang = "id";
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

  _startHoldRipple(target, ev) {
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
    this._activeRipples.push(rip);
    return rip;
  }

  _releaseRipples() {
    while (this._activeRipples.length > 0) {
      const rip = this._activeRipples.shift();
      if (!rip) continue;
      if (rip.classList) rip.classList.add("releasing");
      setTimeout(() => {
        if (rip.parentNode) rip.parentNode.removeChild(rip);
      }, 280);
    }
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
          <div id="sec-network-wrap" class="section">
            <div class="section-title"><span id="net-title-lbl">Traffic Jaringan Live</span><span id="net-iface-meta" class="section-meta">LAN</span></div>
            <div class="net-shell">
              <div id="net-bridge-slot" class="flow-bridge"></div>
              <div id="sec-network" class="traffic-grid"></div>
            </div>
          </div>
          <div id="sec-bays" class="section"></div>
          <div id="sec-stats" class="section"></div>
        </div>

        <div id="tab-apps" class="tab-panel section">
          <div class="section-title">
            <span id="apps-title-lbl">Aplikasi Docker</span>
            <span id="apps-count-lbl" class="section-meta"></span>
          </div>
          <div id="sec-apps-toolbar" class="toolbar">
            <div class="search-wrap">
              ${_uiIconSvg("probe")}
              <input id="app-search" class="search-input" type="search" placeholder="Cari aplikasi atau port..." />
            </div>
            <div class="filter-pills" id="app-filters"></div>
          </div>
          <div id="sec-apps" class="app-list m3-seg-list"></div>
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
    root.addEventListener("pointerdown", (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
      if (target && !target.classList.contains("tg-btn")) {
        this._startHoldRipple(target, ev);
      }
    });
    const rel = () => this._releaseRipples();
    root.addEventListener("pointerup", rel);
    root.addEventListener("pointercancel", rel);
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
      osUpdateEntity: null,
      uptime: null,
      cpuUsage: null,
      cpuTemp: null,
      cpuPower: null,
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
      wakeButton: null,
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
        else if (role === "cpu_power" || id.endsWith("_cpu_power")) res.cpuPower = st;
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
      } else if (dom === "update") {
        if (role === "os_update_entity" || id.endsWith("_firmware_update")) res.osUpdateEntity = st;
      } else if (dom === "switch") {
        if (role === "usb_auto_mount" || id.endsWith("_usb_auto_mount")) res.usbAutoMount = st;
        else if (role === "app_switch" && a.app_id) res.appSwitches[a.app_id] = st;
      } else if (dom === "button") {
        if (role === "refresh" || id.endsWith("_refresh_data")) res.refreshButton = st;
        else if (role === "wake" || id.endsWith("_wake_wol") || id.endsWith("_wake")) res.wakeButton = st;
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

  _resolveThemeState() {
    const colorTheme = COLOR_THEMES[this._config.color_theme] ? this._config.color_theme : "auto";
    const themeMode = ["auto", "dark", "light"].includes(this._config.theme_mode) ? this._config.theme_mode : "auto";
    let isDark = false;
    if (themeMode === "dark") {
      isDark = true;
    } else if (themeMode === "light") {
      isDark = false;
    } else if (this._hass && this._hass.themes && typeof this._hass.themes.darkMode === "boolean") {
      isDark = this._hass.themes.darkMode;
    } else {
      let lum = null;
      if (typeof getComputedStyle === "function") {
        try {
          const cs = getComputedStyle(this);
          const bg = cs.getPropertyValue("--ha-card-background") || cs.getPropertyValue("--card-background-color");
          lum = _parseColorLuminance(bg);
        } catch (_err) {
          lum = null;
        }
      }
      if (lum !== null) {
        isDark = lum < 140;
      } else if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        isDark = Boolean(window.matchMedia("(prefers-color-scheme: dark)").matches);
      }
    }
    return { colorTheme, themeMode, isDark, explicit: themeMode !== "auto" };
  }

  _render() {
    this._ensureShell();
    const data = this._discoverEntities();
    this._discovered = data;

    const root = this.shadowRoot;
    const card = root.getElementById("card-root");
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const th = this._resolveThemeState();
    const classes = [`mode-${th.isDark ? "dark" : "light"}`, `theme-${th.colorTheme}`];
    if (th.explicit) classes.push("mode-explicit");
    if (this._config.compact) classes.push("compact");
    if (!online) classes.push("is-offline");
    if (this._config.animations === false) classes.push("no-anim");
    const nextClass = classes.join(" ");
    if (card.className !== nextClass) card.className = nextClass;
    if (card.dataset) {
      card.dataset.colorTheme = th.colorTheme;
      card.dataset.themeMode = th.isDark ? "dark" : "light";
      card.dataset.explicitMode = th.explicit ? "true" : "false";
    }

    const lang = _resolveLang(this._config, this._hass);
    this._lang = lang;

    const netTitleEl = root.getElementById("net-title-lbl");
    if (netTitleEl && netTitleEl.textContent !== _t(lang, "netTitle")) {
      netTitleEl.textContent = _t(lang, "netTitle");
    }
    const appsTitleEl = root.getElementById("apps-title-lbl");
    if (appsTitleEl && appsTitleEl.textContent !== _t(lang, "appsTitle")) {
      appsTitleEl.textContent = _t(lang, "appsTitle");
    }
    const searchEl = root.getElementById("app-search");
    if (searchEl && searchEl.placeholder !== _t(lang, "searchPlaceholder")) {
      searchEl.placeholder = _t(lang, "searchPlaceholder");
    }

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
    const lang = this._lang || "id";
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const title = this._config.title || infoAttrs.hostname || (data.systemInfo && data.systemInfo.state) || "ZimaOS NAS";
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const osVer = (data.osVersion && data.osVersion.state && data.osVersion.state !== "unknown")
      ? data.osVersion.state
      : (infoAttrs.os_version || "");
    const hasUpdate = (data.osUpdate && data.osUpdate.state === "on") || Boolean(infoAttrs.update_available);
    const updEntId = (data.osUpdateEntity && data.osUpdateEntity.entity_id) || (data.osUpdate && data.osUpdate.entity_id) || "";
    const uptimeStr = data.uptime ? _fmtDuration(data.uptime.state, lang) : null;
    const verChip = osVer && osVer !== "Unknown"
      ? (String(osVer).startsWith("v") || String(osVer).startsWith("V") ? osVer : `v${osVer}`)
      : "";

    const fp = `${lang}|${title}|${online}|${osVer}|${hasUpdate}|${updEntId}|${uptimeStr}|${infoAttrs.model || ""}`;
    this._setSectionHtml("sec-header", "header", fp, () => `
      <div class="hero-card">
        <div class="hero-top">
          <div class="hero-meta">
            <div class="hero-eyebrow">
              <span class="pill ${online ? "online" : "offline"}">
                <span class="dot"></span>${_esc(_t(lang, online ? "online" : "offline"))}
              </span>
            </div>
            <div class="hdr-title">${_esc(title)}</div>
            <div class="hdr-sub">
              ${infoAttrs.model ? `<span class="hdr-chip">${_esc(infoAttrs.model)}</span>` : ""}
              ${verChip ? `<span class="hdr-chip pill-shape">${_esc(verChip)}</span>` : ""}
              ${uptimeStr ? `<span class="hdr-chip pill-shape">${_uiIconSvg("clock")} ${_esc(uptimeStr)}</span>` : ""}
            </div>
          </div>
          ${_nasSvg(online)}
        </div>
        ${hasUpdate ? `
          <div class="hero-update-banner ${updEntId ? "is-clickable" : ""}" ${updEntId ? `data-action="more-info" data-entity="${_esc(updEntId)}"` : ""}>
            ${_uiIconSvg("update")}
            <span>${_esc(_t(lang, "updateAvailable"))}</span>
          </div>
        ` : ""}
      </div>
    `);
  }

  _renderTabBar() {
    const lang = this._lang || "id";
    const tabs = [
      ["overview", _t(lang, "tabOverview")],
      ["apps", _t(lang, "tabApps")],
      ["storage", _t(lang, "tabStorage")],
      ["system", _t(lang, "tabSystem")],
    ];
    const fp = `${lang}|${this._activeTab}|${this._config.layout}`;
    this._setSectionHtml("tab-bar", "tabBar", fp, () =>
      tabs.map(([id, lbl]) => `
        <button class="tab-btn ${this._activeTab === id ? "active" : ""}" data-action="tab" data-tab="${id}">
          <span class="m3-nav-pill">${_tabIconSvg(id)}</span>
          <span class="m3-nav-lbl">${_esc(lbl)}</span>
        </button>
      `).join("")
    );
  }

  _renderResources(data) {
    const lang = this._lang || "id";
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
    const cpuSub = cpuAttrs.cores ? `${cpuAttrs.cores} ${_t(lang, "core")}` : "";

    const cpuTemp = data.cpuTemp ? _num(data.cpuTemp.state) : _num(cpuAttrs.temperature);
    const cpuPower = data.cpuPower ? _num(data.cpuPower.state) : _num(cpuAttrs.power_watts);
    const diskMaxTemp = data.diskMaxTemp ? _num(data.diskMaxTemp.state) : null;
    const gpuPct = data.gpuUsage ? _num(data.gpuUsage.state) : null;
    const upsBat = data.upsBattery ? _num(data.upsBattery.state) : null;
    const vmsRun = data.vmsRunning ? _num(data.vmsRunning.state) : null;

    const cpuEnt = data.cpuUsage ? data.cpuUsage.entity_id : "";
    const memEnt = data.memoryUsage ? data.memoryUsage.entity_id : "";
    const stEnt = data.storageUsage ? data.storageUsage.entity_id : "";

    const chips = [];
    if (cpuTemp !== null) chips.push(["temp", `CPU: ${cpuTemp}°C`, (data.cpuTemp && data.cpuTemp.entity_id) || cpuEnt]);
    if (cpuPower !== null) chips.push(["bolt", `CPU: ${cpuPower}W`, (data.cpuPower && data.cpuPower.entity_id) || cpuEnt]);
    if (diskMaxTemp !== null) chips.push(["disk", `${_t(lang, "diskMax")}: ${diskMaxTemp}°C`, data.diskMaxTemp ? data.diskMaxTemp.entity_id : ""]);
    if (gpuPct !== null) chips.push(["gpu", `GPU: ${Math.round(gpuPct)}%`, data.gpuUsage ? data.gpuUsage.entity_id : ""]);
    if (upsBat !== null) chips.push(["ups", `UPS: ${Math.round(upsBat)}%`, data.upsBattery ? data.upsBattery.entity_id : ""]);
    if (vmsRun !== null) chips.push(["vm", `${_t(lang, "vmActive")}: ${vmsRun}`, data.vmsRunning ? data.vmsRunning.entity_id : ""]);

    const fp = `${lang}|${cpuPct}|${memPct}|${stPct}|${memSub}|${stSub}|${cpuSub}|${cpuPower}|${chips.map((c) => c[1]).join(",")}`;
    this._setSectionHtml("sec-resources", "resources", fp, () => {
      const cpuTone = cpuPct !== null && cpuPct > 85 ? "bad" : (cpuPct !== null && cpuPct > 70 ? "warn" : "primary");
      const memTone = memPct !== null && memPct > 85 ? "bad" : (memPct !== null && memPct > 75 ? "warn" : "primary");
      const stTone = stPct !== null && stPct > 90 ? "bad" : (stPct !== null && stPct > 75 ? "warn" : "tertiary");
      const memCardCls = memTone === "bad" ? "bad" : (memTone === "warn" ? "warn" : "mem");
      const stCardCls = stTone === "bad" ? "bad" : (stTone === "warn" ? "warn" : "st");
      return `
        <div class="section-title"><span>${_esc(_t(lang, "resourcesTitle"))}</span></div>
        <div class="bento-compute">
          <div class="bento-hero-cpu ${cpuEnt ? "is-clickable" : ""}" ${cpuEnt ? `data-action="more-info" data-entity="${_esc(cpuEnt)}"` : ""}>
            ${_wavyCircularGaugeSvg(cpuPct, "CPU", cpuSub, cpuTone)}
            ${cpuSub ? `<span class="cpu-core-pill">${_esc(cpuSub)}</span>` : ""}
          </div>
          <div class="bento-stack">
            <div class="bento-metric-card ${memCardCls} ${memEnt ? "is-clickable" : ""}" ${memEnt ? `data-action="more-info" data-entity="${_esc(memEnt)}"` : ""}>
              <div class="bento-metric-head">
                <div>
                  <div class="bento-metric-title">${_esc(_t(lang, "memory"))}</div>
                  ${memSub ? `<div class="bento-metric-sub">${_esc(memSub)}</div>` : ""}
                </div>
                <div class="bento-metric-pct">${memPct !== null ? `${Math.round(memPct)}%` : "--"}</div>
              </div>
              ${_m3ProgressBarHtml(memPct ?? 0, memTone, false)}
            </div>
            <div class="bento-metric-card ${stCardCls} ${stEnt ? "is-clickable" : ""}" ${stEnt ? `data-action="more-info" data-entity="${_esc(stEnt)}"` : ""}>
              <div class="bento-metric-head">
                <div>
                  <div class="bento-metric-title">${_esc(_t(lang, "storage"))}</div>
                  ${stSub ? `<div class="bento-metric-sub">${_esc(stSub)}</div>` : ""}
                </div>
                <div class="bento-metric-pct">${stPct !== null ? `${Math.round(stPct)}%` : "--"}</div>
              </div>
              ${_m3ProgressBarHtml(stPct ?? 0, stTone, true)}
            </div>
          </div>
        </div>
        ${chips.length ? `<div class="hw-chips">${chips.map(([ico, txt, ent]) => `<span class="hw-chip ${ent ? "is-clickable" : ""}" ${ent ? `data-action="more-info" data-entity="${_esc(ent)}"` : ""}>${_uiIconSvg(ico)} ${_esc(txt)}</span>`).join("")}</div>` : ""}
      `;
    });
  }

  _syncNetworkBridgeMotion(bridgeSlot, netStyle, speedMode, downVal, upVal, ifaces, lang = "id") {
    if (!bridgeSlot) return;
    const effectiveMode = this._config.animations === false ? "off" : speedMode;
    const downM = _calcFlowMetrics(downVal, effectiveMode);
    const upM = _calcFlowMetrics(upVal, effectiveMode);

    const classes = ["flow-bridge", `style-${netStyle}`];
    if (effectiveMode === "off") classes.push("bridge-static");
    if (downM.idle) classes.push("is-down-idle");
    if (upM.idle) classes.push("is-up-idle");
    if (downM.idle && upM.idle) classes.push("is-idle");
    const nextCls = classes.join(" ");
    if (bridgeSlot.className !== nextCls) bridgeSlot.className = nextCls;

    if (bridgeSlot.dataset) {
      bridgeSlot.dataset.netStyle = netStyle;
      bridgeSlot.dataset.speedMode = effectiveMode;
      bridgeSlot.dataset.downRate = downM.rate.toFixed(2);
      bridgeSlot.dataset.upRate = upM.rate.toFixed(2);
    }

    if (bridgeSlot.style && typeof bridgeSlot.style.setProperty === "function") {
      const combAmp = Math.max(downM.amp, upM.amp).toFixed(2);
      bridgeSlot.style.setProperty("--flow-amp", combAmp);
      bridgeSlot.style.setProperty("--flow-down-op", String(downM.op));
      bridgeSlot.style.setProperty("--flow-up-op", String(upM.op));

      if (typeof bridgeSlot.getAnimations === "function" && effectiveMode !== "off") {
        bridgeSlot.style.setProperty("--flow-down-base", "2.20s");
        bridgeSlot.style.setProperty("--flow-up-base", "2.20s");
        bridgeSlot.style.setProperty("--flow-spec-base", "1.80s");
        const combRate = Math.max(downM.rate, upM.rate);
        for (const anim of bridgeSlot.getAnimations({ subtree: true })) {
          const name = String(anim.animationName || "");
          try {
            if (name.startsWith("zmFlowDown")) {
              anim.playbackRate = downM.rate;
            } else if (name.startsWith("zmFlowUp")) {
              anim.playbackRate = upM.rate;
            } else if (name.startsWith("zmFlowSpec") || name.startsWith("zmFlowLed")) {
              anim.playbackRate = combRate;
            }
          } catch (_err) {
            // Defensive guard across partial Web Animations implementations
          }
        }
      } else {
        bridgeSlot.style.setProperty("--flow-down-base", downM.dur);
        bridgeSlot.style.setProperty("--flow-up-base", upM.dur);
        const combDur = Math.min(parseFloat(downM.dur), parseFloat(upM.dur));
        bridgeSlot.style.setProperty("--flow-spec-base", `${Math.max(0.45, combDur).toFixed(2)}s`);
      }
    }

    if (netStyle === "rail" && typeof bridgeSlot.querySelector === "function") {
      const pillVal = bridgeSlot.querySelector(".mid-pill-val");
      if (pillVal) {
        const shortIface = String(ifaces || "LAN").split(",")[0].trim() || "LAN";
        const total = (downVal || 0) + (upVal || 0);
        const label = (downVal === null && upVal === null)
          ? shortIface
          : (total < 0.05
              ? `${shortIface} • ${_t(lang, "idle")}`
              : `${shortIface} • ${total >= 10 ? total.toFixed(0) : total.toFixed(1)} Mbps`);
        if (pillVal.textContent !== label) pillVal.textContent = label;
      }
    }
  }

  _renderNetwork(data) {
    const lang = this._lang || "id";
    const wrap = this.shadowRoot.getElementById("sec-network-wrap");
    if (!wrap) return;
    if (this._config.show_network === false) {
      wrap.classList.add("hidden");
      return;
    }
    wrap.classList.remove("hidden");

    const downVal = data.netDownload ? _num(data.netDownload.state) : null;
    const upVal = data.netUpload ? _num(data.netUpload.state) : null;
    const downTs = data.netDownload ? data.netDownload.last_updated || "" : "";
    const upTs = data.netUpload ? data.netUpload.last_updated || "" : "";
    this._recordTraffic(downVal, upVal, downTs, upTs);

    const rawIfaces = data.netDownload && data.netDownload.attributes && data.netDownload.attributes.interfaces;
    const ifaces = (Array.isArray(rawIfaces) ? rawIfaces : []).join(", ") || "LAN";
    const metaEl = this.shadowRoot.getElementById("net-iface-meta");
    if (metaEl && metaEl.textContent !== ifaces) metaEl.textContent = ifaces;

    const netStyle = NETWORK_STYLES[this._config.network_style] ? this._config.network_style : "fiber";
    const speedMode = NETWORK_SPEED_MODES[this._config.network_speed_mode] ? this._config.network_speed_mode : "realtime";
    const bridgeSlot = this.shadowRoot.getElementById("net-bridge-slot");
    if (bridgeSlot) {
      if (netStyle === "none") {
        bridgeSlot.classList.add("hidden");
      } else {
        bridgeSlot.classList.remove("hidden");
        this._setSectionHtml("net-bridge-slot", "netBridge", `${netStyle}|${lang}`, () => _networkBridgeHtml(netStyle, _t(lang, "netLabel")));
        this._syncNetworkBridgeMotion(bridgeSlot, netStyle, speedMode, downVal, upVal, ifaces, lang);
      }
    }

    const downEnt = data.netDownload ? data.netDownload.entity_id : "";
    const upEnt = data.netUpload ? data.netUpload.entity_id : "";
    const peakLbl = _t(lang, "peak");
    const fp = `${lang}|${downVal}|${upVal}|${this._downHistory.join(",")}|${this._upHistory.join(",")}`;
    this._setSectionHtml("sec-network", "network", fp, () => `
      <div class="flow-card down ${downEnt ? "is-clickable" : ""}" ${downEnt ? `data-action="more-info" data-entity="${_esc(downEnt)}"` : ""}>
        <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("down")} ${_esc(_t(lang, "download"))}</span><span class="flow-peak">${_esc(peakLbl)} ${this._peakDown.toFixed(1)}</span></div>
        <div class="flow-val">${downVal !== null ? downVal.toFixed(2) : "--"}<span class="flow-unit">Mbit/s</span></div>
        ${_smoothSparkSvg(this._downHistory, "var(--md-sys-color-primary)", "zmDownGrad")}
      </div>
      <div class="flow-card up ${upEnt ? "is-clickable" : ""}" ${upEnt ? `data-action="more-info" data-entity="${_esc(upEnt)}"` : ""}>
        <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("up")} ${_esc(_t(lang, "upload"))}</span><span class="flow-peak">${_esc(peakLbl)} ${this._peakUp.toFixed(1)}</span></div>
        <div class="flow-val">${upVal !== null ? upVal.toFixed(2) : "--"}<span class="flow-unit">Mbit/s</span></div>
        ${_smoothSparkSvg(this._upHistory, "var(--md-sys-color-tertiary)", "zmUpGrad")}
      </div>
    `);
  }

  _renderBays(data) {
    const lang = this._lang || "id";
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
    const fp = `${lang}|${JSON.stringify(disks)}|${this._selectedBayId}|${allHealthy}`;
    this._setSectionHtml("sec-bays", "bays", fp, () => `
      <div class="section-title"><span>${_esc(_t(lang, "baysTitle"))}</span><span class="section-meta">${_esc(_t(lang, "baysHint"))}</span></div>
      <div class="faceplate-shell">
        <div class="faceplate-bar">
          <span>${_esc(_t(lang, "chassisStorage"))} (${disks.length} ${_esc(_t(lang, "driveUnit"))})</span>
          <span class="faceplate-badge ${allHealthy ? "" : "bad"}">${_esc(_t(lang, allHealthy ? "smartOk" : "checkDrive"))}</span>
        </div>
        <div class="faceplate" style="--bay-count:${Math.min(Math.max(disks.length, 1), 6)}">
          ${disks.map((d) => {
            const ok = d.healthy !== false;
            const sel = this._selectedBayId === d.id;
            const ledColor = !ok
              ? "var(--md-sys-color-error)"
              : (d.temperature && d.temperature >= 55 ? "var(--md-sys-color-warning)" : "var(--md-sys-color-success)");
            const shapeKey = sel
              ? "cookie12_40"
              : (String(d.disk_type || "").toUpperCase() === "NVME" ? "clover4_40" : "squircle_40");
            const toneClass = !ok ? "bad" : (sel ? "primary" : "neutral");
            return `
              <div class="bay-tile ${ok ? "" : "bad"} ${sel ? "selected" : ""}" data-action="inspect-bay" data-bay-id="${_esc(d.id)}">
                <div class="bay-top">
                  <span class="bay-led" style="background:${ledColor}"></span>
                  <span>${_esc(d.name)}</span>
                </div>
                ${_shapeIconBadgeHtml(shapeKey, _uiIconSvg("disk"), toneClass)}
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
            <div style="font-size:11px;margin-top:2px;opacity:0.92">
              Path: ${_esc(selected.path || "-")} • ${_esc(_t(lang, "type"))}: ${_esc(selected.disk_type || "-")} • ${_esc(_t(lang, "capacity"))}: ${_esc(_fmtGb(selected.size_gb))}${selected.power_on_hours ? ` • ${_esc(_t(lang, "powerOn"))} ${selected.power_on_hours} ${_esc(_t(lang, "hours"))}` : ""}${selected.percentage_used !== null && selected.percentage_used !== undefined && ["NVME", "SSD"].includes(String(selected.disk_type || "").toUpperCase()) ? ` • ${_esc(_t(lang, "wear"))} ${selected.percentage_used}%` : ""}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            ${selected.temperature ? `<span class="badge ${selected.temperature >= 55 ? "warn" : "ok"}">${selected.temperature}°C</span>` : ""}
            <span class="badge ${selected.healthy !== false ? "ok" : "bad"}">${_esc(_t(lang, selected.healthy !== false ? "healthy" : "unhealthy"))}</span>
          </div>
        </div>
      ` : ""}
    `);
  }

  _renderStats(data) {
    const lang = this._lang || "id";
    const appsAttrs = (data.appsRunning && data.appsRunning.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const running = _num(data.appsRunning && data.appsRunning.state, 0);
    const totalApps = _num(appsAttrs.total, (appsAttrs.apps || []).length);
    const upgradable = _num(data.appsUpgradable && data.appsUpgradable.state, _num(appsAttrs.upgradable, 0));
    const volumes = (stAttrs.volumes || []).length;
    const raids = (stAttrs.raids || []).length;
    const usbCount = _num(data.usbDrives && data.usbDrives.state, (stAttrs.usb_disks || []).length);

    const fp = `${lang}|${running}|${totalApps}|${upgradable}|${volumes}|${raids}|${usbCount}`;
    this._setSectionHtml("sec-stats", "stats", fp, () => `
      <div class="stat-grid">
        <div class="stat-tile" data-action="jump-apps" data-filter="all">
          <div class="stat-num">${running}/${totalApps}</div>
          <div class="stat-lbl">${_esc(_t(lang, "statApps"))}</div>
        </div>
        <div class="stat-tile ${upgradable > 0 ? "has-update" : ""}" data-action="jump-apps" data-filter="update">
          <div class="stat-num">${upgradable}</div>
          <div class="stat-lbl">${_esc(_t(lang, "statAppUpd"))}</div>
        </div>
        <div class="stat-tile" data-action="jump-tab" data-tab="storage">
          <div class="stat-num">${volumes}</div>
          <div class="stat-lbl">${_esc(_t(lang, "statPools"))}</div>
        </div>
        <div class="stat-tile" data-action="jump-tab" data-tab="storage">
          <div class="stat-num">${raids > 0 ? raids : usbCount}</div>
          <div class="stat-lbl">${_esc(_t(lang, raids > 0 ? "statRaid" : "statUsb"))}</div>
        </div>
      </div>
    `);
  }

  _renderAppsSection(data) {
    const lang = this._lang || "id";
    const el = this.shadowRoot.getElementById("sec-apps");
    if (this._config.show_apps === false) {
      el.innerHTML = `<div class="empty-msg">${_esc(_t(lang, "appsHidden"))}</div>`;
      return;
    }

    const filterDef = [
      ["all", _t(lang, "filterAll")],
      ["running", _t(lang, "filterRunning")],
      ["stopped", _t(lang, "filterStopped")],
      ["update", _t(lang, "filterUpdate")],
    ];
    this._setSectionHtml("app-filters", "appFilters", `${lang}|${this._appFilter}`, () =>
      filterDef.map(([id, lbl]) => {
        const active = this._appFilter === id;
        return `
          <button class="filter-pill ${active ? "active" : ""}" data-action="filter-apps" data-filter="${id}">
            ${active ? _uiIconSvg("check") : ""}
            <span>${_esc(lbl)}</span>
          </button>
        `;
      }).join("")
    );

    this._renderAppsList(data);
  }

  _renderAppsList(data) {
    const lang = this._lang || "id";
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
    if (countLbl) countLbl.textContent = `${shown.length} / ${filtered.length} ${_t(lang, "shownSuffix")}`;

    const fp = `${lang}|${JSON.stringify(shown)}|${this._appFilter}|${q}|${this._expandedAppId}|${[...this._optimistic.entries()].map(([k, v]) => `${k}:${v.target}`).join(",")}`;
    this._setSectionHtml("sec-apps", "appsList", fp, () => {
      if (!shown.length) {
        return `<div class="empty-msg">${_esc(_t(lang, "noMatchingApps"))}</div>`;
      }
      return shown.map((app) => {
        const sw = (data.appSwitches || {})[app.id];
        const running = this._isAppRunning(app, sw);
        const expanded = this._expandedAppId === app.id;
        const iconUrl = _safeUrl(app.icon);
        const mono = _esc((app.title || app.id || "A").slice(0, 2).toUpperCase());
        const webUrl = _safeUrl(app.web_url);
        const swEntity = sw ? sw.entity_id : "";

        const leadingHtml = iconUrl
          ? `<img class="app-img-icon" src="${_esc(iconUrl)}" alt="" loading="lazy" />`
          : _shapeIconBadgeHtml(running ? "clover4_40" : "squircle_40", mono, running ? "primary" : "neutral");

        return `
          <div class="m3-seg-item app-row ${running ? "running" : ""} ${expanded ? "is-expanded" : ""}">
            <div class="app-top">
              <div class="app-left" data-action="expand-app" data-app-id="${_esc(app.id)}">
                ${leadingHtml}
                <div class="app-meta">
                  <div class="app-title">
                    <span>${_esc(app.title || app.id)}</span>
                    ${app.update_available ? `<span class="badge warn">Update</span>` : ""}
                  </div>
                  <div class="app-sub">
                    <span class="badge ${running ? "ok" : ""}">${_esc(_t(lang, running ? "appRunning" : "appStopped"))}</span>
                    ${app.port ? `<span>Port ${_esc(app.port)}</span>` : ""}
                    ${app.cpu_pct !== null && app.cpu_pct !== undefined && running ? `<span>CPU ${app.cpu_pct}%</span>` : ""}
                    ${app.mem_mb ? `<span>RAM ${Math.round(app.mem_mb)} MB</span>` : ""}
                  </div>
                </div>
              </div>
              <div class="app-actions">
                ${app.update_available ? `<button class="mini-btn icon-only update" data-action="update-app" data-app-id="${_esc(app.id)}" title="${_esc(_t(lang, "updateImage"))}" aria-label="Update">${_uiIconSvg("update")}</button>` : ""}
                ${webUrl && running ? `<a class="mini-btn icon-only tonal" href="${_esc(webUrl)}" target="_blank" rel="noopener noreferrer" title="${_esc(_t(lang, "openWebUi"))}" aria-label="Open Web UI">${_uiIconSvg("open")}</a>` : ""}
                ${app.controllable !== false ? `
                  <button class="mini-btn icon-only" data-action="restart-app" data-app-id="${_esc(app.id)}" title="Restart App" aria-label="Restart">${_uiIconSvg("restart")}</button>
                  ${_m3SwitchHtml(running, `data-action="toggle-app" data-app-id="${_esc(app.id)}" data-entity="${_esc(swEntity)}" data-running="${running ? "1" : "0"}" aria-label="Toggle ${_esc(app.title || app.id)}"`)}
                ` : ""}
              </div>
            </div>
            ${expanded ? `
              <div class="app-detail">
                <div>ID: <strong>${_esc(app.id)}</strong> • ${_esc(_t(lang, "type"))}: ${_esc(app.app_type || "v2app")} • Status: ${_esc(app.status || "-")}${webUrl ? ` • ${_esc(webUrl)}` : ""}</div>
                <div class="app-detail-actions">
                  ${webUrl ? `<a class="mini-btn tonal" href="${_esc(webUrl)}" target="_blank" rel="noopener noreferrer">${_esc(_t(lang, "openWebUi"))} ${_uiIconSvg("open")}</a>` : ""}
                  ${app.controllable !== false ? `<button class="mini-btn" data-action="restart-app" data-app-id="${_esc(app.id)}">${_uiIconSvg("restart")} Restart</button>` : ""}
                  ${app.update_available ? `<button class="mini-btn update" data-action="update-app" data-app-id="${_esc(app.id)}">${_uiIconSvg("update")} ${_esc(_t(lang, "updateImage"))}</button>` : ""}
                </div>
              </div>
            ` : ""}
          </div>
        `;
      }).join("");
    });
  }

  _renderStorageTab(data) {
    const lang = this._lang || "id";
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const volumes = Array.isArray(stAttrs.volumes) ? stAttrs.volumes : [];
    const raids = Array.isArray(stAttrs.raids) ? stAttrs.raids : [];
    const disks = Array.isArray(stAttrs.disks) ? stAttrs.disks : [];
    const usbDisks = Array.isArray(stAttrs.usb_disks) ? stAttrs.usb_disks : [];
    const usbAutoOn = data.usbAutoMount ? this._isSwitchOn(data.usbAutoMount) : null;

    const fp = `${lang}|${JSON.stringify(volumes)}|${JSON.stringify(raids)}|${JSON.stringify(disks)}|${JSON.stringify(usbDisks)}|${usbAutoOn}`;
    this._setSectionHtml("sec-storage", "storageTab", fp, () => {
      const volHtml = volumes.length
        ? `<div class="m3-seg-list">${volumes.map((v) => {
            const pct = Math.max(0, Math.min(100, _num(v.used_pct, 0)));
            const tone = pct > 90 ? "bad" : (pct > 75 ? "warn" : "primary");
            return `
              <div class="m3-seg-item">
                <div class="bar-head">
                  <span>${_esc(v.name || v.mount_point)} <span style="color:var(--md-sys-color-on-surface-variant);font-weight:600">(${_esc(v.mount_point)}${v.fs_type ? ` • ${_esc(v.fs_type)}` : ""})</span></span>
                  <span>${_esc(_fmtGb(v.used_gb))} / ${_esc(_fmtGb(v.total_gb))} • <strong>${pct.toFixed(1)}%</strong></span>
                </div>
                ${_m3ProgressBarHtml(pct, tone, true)}
              </div>
            `;
          }).join("")}</div>`
        : `<div class="empty-msg">${_esc(_t(lang, "noVolumes"))}</div>`;

      const raidHtml = raids.length ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "raidArrays"))}</span><span class="section-meta">${raids.length} ${_esc(_t(lang, "arrayUnit"))}</span></div>
          <div class="m3-seg-list">
            ${raids.map((r) => `
              <div class="m3-seg-item kv-seg">
                <div class="kv-seg-left">
                  ${_shapeIconBadgeHtml("squircle_40", _uiIconSvg("raid"), r.healthy !== false ? "primary" : "bad")}
                  <div>
                    <strong>${_esc(r.device || r.name)}</strong> (${_esc(r.level)})
                    <div class="kv-sub">
                      ${r.active_devices}/${r.raid_devices} ${_esc(_t(lang, "active"))} • ${_esc(_fmtGb(r.size_gb))}
                      ${r.sync_progress !== null && r.sync_progress !== undefined ? ` • Sync ${r.sync_progress}%` : ""}
                    </div>
                  </div>
                </div>
                <span class="badge ${r.healthy !== false ? "ok" : "bad"}">${_esc(r.state || "unknown")}</span>
              </div>
            `).join("")}
          </div>
        </div>
      ` : "";

      const diskHtml = `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "disksTitle"))}</span><span class="section-meta">${disks.length} ${_esc(_t(lang, "driveUnit"))}</span></div>
          ${disks.length ? `<div class="m3-seg-list">${disks.map((d) => `
            <div class="m3-seg-item kv-seg">
              <div class="kv-seg-left">
                ${_shapeIconBadgeHtml(
                  String(d.disk_type || "").toUpperCase() === "NVME" ? "clover4_40" : "squircle_40",
                  _uiIconSvg("disk"),
                  d.healthy !== false ? "primary" : "bad",
                )}
                <div>
                  <strong>${_esc(d.model || d.name)}</strong>
                  <div class="kv-sub">${_esc(d.path)} • ${_esc(d.disk_interface || d.disk_type)} • ${_esc(_fmtGb(d.size_gb))}${d.power_on_hours ? ` • ${d.power_on_hours} ${_esc(_t(lang, "hours"))}` : ""}${d.percentage_used !== null && d.percentage_used !== undefined && ["NVME", "SSD"].includes(String(d.disk_type || "").toUpperCase()) ? ` • ${_esc(_t(lang, "wear"))} ${d.percentage_used}%` : ""}</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                ${d.temperature ? `<span class="badge ${d.temperature >= 55 ? "warn" : ""}">${d.temperature}°C</span>` : ""}
                <span class="badge ${d.healthy !== false ? "ok" : "bad"}">${_esc(_t(lang, d.healthy !== false ? "healthy" : "unhealthy"))}</span>
              </div>
            </div>
          `).join("")}</div>` : `<div class="empty-msg">${_esc(_t(lang, "noDisks"))}</div>`}
        </div>
      `;

      const usbHtml = (usbAutoOn !== null || usbDisks.length > 0) ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "usbTitle"))}</span><span class="section-meta">${usbDisks.length} ${_esc(_t(lang, "connected"))}</span></div>
          <div class="m3-seg-list">
            ${usbAutoOn !== null ? `
              <div class="m3-seg-item kv-seg">
                <div class="kv-seg-left">
                  ${_shapeIconBadgeHtml("squircle_40", _uiIconSvg("usb"), "primary")}
                  <span><strong>${_esc(_t(lang, "usbAutoMount"))}</strong></span>
                </div>
                ${_m3SwitchHtml(usbAutoOn, `data-action="toggle-switch" data-entity="${_esc(data.usbAutoMount.entity_id)}"`)}
              </div>
            ` : ""}
            ${usbDisks.map((u) => `
              <div class="m3-seg-item kv-seg">
                <span>${_esc(u.model || u.name)} (${_esc(u.path)})</span>
                <strong>${_esc(_fmtGb(u.size_gb))}</strong>
              </div>
            `).join("")}
          </div>
        </div>
      ` : "";

      return `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "storagePools"))}</span><span class="section-meta">${volumes.length} ${_esc(_t(lang, "volumeUnit"))}</span></div>
          ${volHtml}
        </div>
        ${raidHtml}
        ${diskHtml}
        ${usbHtml}
      `;
    });
  }

  _renderSystemTab(data) {
    const lang = this._lang || "id";
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const baseUrl = _safeUrl(infoAttrs.base_url);
    const gpu = infoAttrs.gpu;
    const ups = infoAttrs.ups;
    const vms = Array.isArray(infoAttrs.vms) ? infoAttrs.vms : [];
    const services = Array.isArray(infoAttrs.services) ? infoAttrs.services : [];
    const hasWake = Boolean(data.wakeButton);

    const hostRows = [
      ["Hostname", infoAttrs.hostname || "-"],
      [_t(lang, "hwModel"), infoAttrs.model || "-"],
      [_t(lang, "arch"), infoAttrs.arch || "-"],
      [_t(lang, "zimaVer"), `${infoAttrs.os_version || "-"}${infoAttrs.os_codename ? ` (${infoAttrs.os_codename})` : ""}`],
    ];
    if (infoAttrs.cpu_model) {
      hostRows.push([_t(lang, "processor"), `${infoAttrs.cpu_model}${infoAttrs.cpu_frequency_ghz ? ` (${infoAttrs.cpu_frequency_ghz} GHz)` : ""}`]);
    }
    if (infoAttrs.memory_type || infoAttrs.memory_frequency) {
      const memParts = [
        infoAttrs.memory_type,
        infoAttrs.memory_frequency,
        infoAttrs.memory_slots_used ? `${infoAttrs.memory_slots_used} Slot` : "",
      ].filter(Boolean);
      hostRows.push([_t(lang, "ramLabel"), memParts.join(" • ")]);
    }
    if (Array.isArray(infoAttrs.gpu_models) && infoAttrs.gpu_models.length) {
      hostRows.push([_t(lang, "gpuLabel"), infoAttrs.gpu_models.join(", ")]);
    }
    if (infoAttrs.kernel_version) hostRows.push([_t(lang, "kernel"), infoAttrs.kernel_version]);
    if (infoAttrs.smb_shares_count !== undefined) {
      hostRows.push([_t(lang, "smbRow"), `${infoAttrs.smb_shares_count} ${_t(lang, "smbShare")} / ${infoAttrs.smb_connections_count || 0} ${_t(lang, "active")}`]);
    }

    const powerAlert = this._rebootPending
      ? {
          action: "reboot",
          title: _t(lang, "confirmRebootTitle"),
          desc: _t(lang, "confirmRebootDesc"),
          confirmLabel: _t(lang, "confirmRebootBtn"),
        }
      : (this._shutdownPending
          ? {
              action: "shutdown",
              title: _t(lang, "confirmShutdownTitle"),
              desc: _t(lang, "confirmShutdownDesc"),
              confirmLabel: _t(lang, "confirmShutdownBtn"),
            }
          : null);

    const fp = `${lang}|${JSON.stringify(infoAttrs)}|${hasWake}|${this._spinning}|${this._rebootPending}|${this._shutdownPending}`;
    this._setSectionHtml("sec-system", "systemTab", fp, () => `
      <div class="group-section">
        <div class="section-title">
          <span>${_esc(_t(lang, "hostInfo"))}</span>
          ${baseUrl ? `<a class="mini-btn tonal" href="${_esc(baseUrl)}" target="_blank" rel="noopener noreferrer">${_esc(_t(lang, "openZimaUi"))} ${_uiIconSvg("open")}</a>` : ""}
        </div>
        <div class="m3-seg-list">
          ${hostRows.map(([k, v]) => `
            <div class="m3-seg-item kv-seg">
              <span style="color:var(--md-sys-color-on-surface-variant)">${_esc(k)}</span>
              <strong>${_esc(v)}</strong>
            </div>
          `).join("")}
        </div>
      </div>

      ${gpu ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "gpuTelemetry"))}</span><span class="section-meta">${_esc(gpu.name || "GPU")}</span></div>
          <div class="m3-seg-list">
            <div class="m3-seg-item kv-seg"><span>${_esc(_t(lang, "gpuUsage"))}</span><strong>${gpu.usage_pct ?? "--"}%</strong></div>
            ${gpu.temperature ? `<div class="m3-seg-item kv-seg"><span>${_esc(_t(lang, "gpuTemp"))}</span><strong>${gpu.temperature}°C</strong></div>` : ""}
          </div>
        </div>
      ` : ""}

      ${ups ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "upsTitle"))}</span><span class="badge ${ups.online ? "ok" : "bad"}">${_esc(_t(lang, ups.online ? "acNormal" : "batteryMode"))}</span></div>
          <div class="m3-seg-list">
            <div class="m3-seg-item kv-seg"><span>${_esc(_t(lang, "upsUnit"))}</span><strong>${_esc(ups.name || "UPS")}</strong></div>
            ${ups.battery_pct !== null && ups.battery_pct !== undefined ? `<div class="m3-seg-item kv-seg"><span>${_esc(_t(lang, "battery"))}</span><strong>${ups.battery_pct}%</strong></div>` : ""}
            ${ups.load_pct !== null && ups.load_pct !== undefined ? `<div class="m3-seg-item kv-seg"><span>${_esc(_t(lang, "powerLoad"))}</span><strong>${ups.load_pct}%</strong></div>` : ""}
          </div>
        </div>
      ` : ""}

      ${vms.length ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "vmTitle"))}</span><span class="section-meta">${vms.length} VM</span></div>
          <div class="m3-seg-list">
            ${vms.map((vm) => `
              <div class="m3-seg-item kv-seg">
                <div class="kv-seg-left">
                  ${_shapeIconBadgeHtml("squircle_40", _uiIconSvg("vm"), vm.running ? "primary" : "neutral")}
                  <div>
                    <strong>${_esc(vm.name)}</strong>
                    <div class="kv-sub">${vm.cpu_cores || "?"} vCPU • ${vm.memory_mb || "?"} MB RAM</div>
                  </div>
                </div>
                <span class="badge ${vm.running ? "ok" : ""}">${_esc(vm.state)}</span>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      ${services.length ? `
        <div class="group-section">
          <div class="section-title"><span>${_esc(_t(lang, "servicesTitle"))}</span></div>
          <div class="action-box">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${services.slice(0, 12).map((s) => {
                const name = typeof s === "string" ? s : (s.name || s.service || "service");
                const st = typeof s === "string" ? "active" : String(s.state || s.status || "active");
                const ok = /active|running|ok|true/i.test(st);
                return `<span class="badge ${ok ? "ok" : "warn"}">${_esc(name)}: ${_esc(st)}</span>`;
              }).join("")}
            </div>
          </div>
        </div>
      ` : ""}

      <div class="group-section">
        <div class="section-title"><span>${_esc(_t(lang, "powerDiagTitle"))}</span></div>
        <div class="action-box">
          <div class="action-groups">
            <div class="pill-group">
              <button class="pill-btn ${this._spinning ? "spinning" : ""}" data-action="refresh">
                <span class="spin-ico">${_uiIconSvg("refresh")}</span> ${_esc(_t(lang, "btnRefresh"))}
              </button>
              <button class="pill-btn tonal-alt" data-action="deep-probe">${_uiIconSvg("probe")} ${_esc(_t(lang, "btnProbe"))}</button>
              ${hasWake ? `<button class="pill-btn tonal-alt" data-action="wake">${_uiIconSvg("bolt")} ${_esc(_t(lang, "btnWake"))}</button>` : ""}
            </div>
            <div class="pill-group">
              <button class="pill-btn danger-tonal ${this._rebootPending ? "danger-confirm" : ""}" data-action="reboot">
                ${_uiIconSvg("restart")} ${_esc(_t(lang, "btnReboot"))}
              </button>
              <button class="pill-btn danger-tonal ${this._shutdownPending ? "danger-confirm" : ""}" data-action="shutdown">
                ${_uiIconSvg("power")} ${_esc(_t(lang, "btnShutdown"))}
              </button>
            </div>
          </div>
          ${powerAlert ? `
            <div class="m3-dialog-card">
              <div class="m3-dialog-head">
                ${_shapeIconBadgeHtml("cookie12_40", _uiIconSvg("warning"), "bad")}
                <div class="m3-dialog-title">${_esc(powerAlert.title)}</div>
              </div>
              <div class="m3-dialog-desc">${_esc(powerAlert.desc)}</div>
              <div class="m3-dialog-actions">
                <button class="dlg-btn cancel" data-action="cancel-power">${_uiIconSvg("close")} ${_esc(_t(lang, "cancel"))}</button>
                <button class="dlg-btn confirm" data-action="${powerAlert.action}">${_esc(powerAlert.confirmLabel)}</button>
              </div>
            </div>
          ` : ""}
        </div>
      </div>
    `);
  }

  _callService(domain, service, data) {
    if (this._hass && typeof this._hass.callService === "function") {
      this._hass.callService(domain, service, data);
    }
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }));
  }

  _handleClick(ev) {
    const target = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
    if (!target) return;
    const action = target.dataset.action;
    const data = this._discovered || PREVIEW_STATES;
    const lang = this._lang || "id";

    if (action === "more-info" && target.dataset.entity) {
      this._openMoreInfo(target.dataset.entity);
      return;
    }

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

    if (action === "cancel-power") {
      this._rebootPending = false;
      this._shutdownPending = false;
      clearTimeout(this._rebootTimer);
      clearTimeout(this._shutdownTimer);
      this._renderHeader(data);
      this._renderSystemTab(data);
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
      this._showToast(_t(lang, "toastRefresh"));
      return;
    }

    if (action === "wake") {
      if (data.wakeButton) {
        this._callService("button", "press", { entity_id: data.wakeButton.entity_id });
      } else {
        const eid = this._entryId();
        this._callService(DOMAIN, "wake", eid && eid !== "preview" ? { entry_id: eid } : {});
      }
      this._showToast(_t(lang, "toastWake"));
      return;
    }

    if (action === "reboot") {
      if (!this._rebootPending) {
        this._shutdownPending = false;
        clearTimeout(this._shutdownTimer);
        this._rebootPending = true;
        this._renderHeader(data);
        this._renderSystemTab(data);
        clearTimeout(this._rebootTimer);
        this._rebootTimer = setTimeout(() => {
          this._rebootPending = false;
          this._renderHeader(this._discovered || data);
          this._renderSystemTab(this._discovered || data);
        }, 6000);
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
      this._showToast(_t(lang, "toastReboot"));
      return;
    }

    if (action === "shutdown") {
      if (!this._shutdownPending) {
        this._rebootPending = false;
        clearTimeout(this._rebootTimer);
        this._shutdownPending = true;
        this._renderHeader(data);
        this._renderSystemTab(data);
        clearTimeout(this._shutdownTimer);
        this._shutdownTimer = setTimeout(() => {
          this._shutdownPending = false;
          this._renderHeader(this._discovered || data);
          this._renderSystemTab(this._discovered || data);
        }, 6000);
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
      this._showToast(_t(lang, "toastShutdown"));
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
      this._showToast(`${_t(lang, wasRunning ? "toastStopping" : "toastStarting")} ${appId}...`);
      return;
    }

    if (action === "restart-app" && target.dataset.appId) {
      const payload = { app_id: target.dataset.appId };
      const eid = this._entryId();
      if (eid && eid !== "preview") payload.entry_id = eid;
      this._callService(DOMAIN, "restart_app", payload);
      this._showToast(`${_t(lang, "toastRestarting")} ${target.dataset.appId}...`);
      return;
    }

    if (action === "update-app" && target.dataset.appId) {
      const payload = { app_id: target.dataset.appId };
      const eid = this._entryId();
      if (eid && eid !== "preview") payload.entry_id = eid;
      this._callService(DOMAIN, "update_app", payload);
      this._showToast(`${_t(lang, "toastUpdating")} ${target.dataset.appId}...`);
      return;
    }

    if (action === "deep-probe") {
      const eid = this._entryId();
      const payload = eid && eid !== "preview" ? { entry_id: eid } : {};
      this._callService(DOMAIN, "deep_probe", payload);
      this._showToast(_t(lang, "toastProbe"));
    }
  }
}

function _cleanDeviceLabel(rawName, fallbackModel = "ZimaOS NAS") {
  const raw = String(rawName || "").trim();
  if (!raw) return fallbackModel;
  const hostMatch = raw.match(/(\s*\([^)]+\))\s*$/);
  const hostSuffix = hostMatch ? hostMatch[1].trimStart() : "";
  const base = hostMatch ? raw.slice(0, hostMatch.index).trim() : raw;
  const low = base.toLowerCase();
  const dirty = (
    !base
    || /[\r\n]/.test(base)
    || low.includes("cat:")
    || low.includes("no such file")
    || low.includes("/proc/")
    || low.includes("/sys/")
    || low.includes("permission denied")
    || low.includes("command not found")
  );
  if (dirty) {
    const fb = String(fallbackModel || "ZimaOS NAS").trim() || "ZimaOS NAS";
    return hostSuffix ? `${fb} ${hostSuffix}` : fb;
  }
  return raw;
}

class ZimaOSCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { ...DEFAULT_CONFIG };
    this._hass = null;
    this._built = false;
    this._devicesFp = null;
    this._edLang = null;
    this._titleTimer = null;
  }

  disconnectedCallback() {
    if (this._titleTimer) {
      clearTimeout(this._titleTimer);
      this._titleTimer = null;
    }
  }

  setConfig(config) {
    this._config = { ...DEFAULT_CONFIG, ...(config || {}) };
    this._ensureShell();
    this._sync();
  }

  set hass(hass) {
    this._hass = hass;
    this._ensureShell();
    this._sync();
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
          const cleanModel = _cleanDeviceLabel(dev.model || "", "ZimaOS NAS").replace(/\s*\([^)]+\)\s*$/, "") || "ZimaOS NAS";
          list.push({
            id: dev.id,
            name: _cleanDeviceLabel(dev.name || dev.model || dev.id, cleanModel),
          });
        }
      }
    }
    return list;
  }

  _ensureShell() {
    if (this._built) return;
    this._built = true;
    const toggleDefs = [
      ["animations", "Animasi Spring M3"],
      ["show_resources", "Gauge CPU, RAM & Storage"],
      ["show_network", "Traffic Jaringan Live"],
      ["show_storage", "Visual Drive Bay & Storage"],
      ["show_apps", "Daftar & Kontrol Aplikasi"],
      ["compact", "Mode Ringkas (Compact)"],
    ];

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --md-ed-primary: var(--primary-color, #0b57d0);
          --md-ed-primary-filled: var(--md-ed-primary);
          --md-ed-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
          --md-ed-text: var(--primary-text-color, #1d1b20);
          --md-ed-muted: var(--secondary-text-color, #49454f);
          --md-ed-container: color-mix(in srgb, var(--md-ed-surface) 92%, var(--md-ed-text) 8%);
          --md-ed-container-high: color-mix(in srgb, var(--md-ed-surface) 86%, var(--md-ed-text) 14%);
          --md-ed-outline: color-mix(in srgb, var(--md-ed-text) 38%, transparent);
        }
        .ed {
          display: flex; flex-direction: column; gap: 12px; padding: 4px 0;
          font-family: "Roboto Flex", "Google Sans", Roboto, "Liberation Sans", Arial, system-ui, sans-serif;
          color: var(--md-ed-text);
        }
        .ed-field {
          background: var(--md-ed-container);
          border-radius: 14px 14px 4px 4px;
          padding: 8px 12px 6px 12px;
          border-bottom: 1.5px solid var(--md-ed-outline);
          transition: border-color 150ms ease, background-color 150ms ease;
          min-width: 0;
        }
        .ed-field:focus-within {
          background: var(--md-ed-container-high);
          border-bottom: 2px solid var(--md-ed-primary);
        }
        .ed-field label {
          display: block; font-size: 11px; font-weight: 700; color: var(--md-ed-muted);
          margin-bottom: 3px; letter-spacing: 0.01em;
        }
        .ed-field label.ed-lbl-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .ed-swatch-dot {
          width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; display: inline-block;
          background: var(--md-ed-primary);
          border: 1px solid color-mix(in srgb, var(--md-ed-text) 25%, transparent);
        }
        .ed-field:focus-within label { color: var(--md-ed-primary); }
        .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        input[type="text"], input[type="number"], select {
          width: 100%; min-width: 0; box-sizing: border-box; border: none; background: transparent;
          color: var(--md-ed-text); font-size: 13px; font-weight: 600; font-family: inherit;
          outline: none; padding: 2px 0;
        }
        .ed-sec-lbl {
          font-size: 12px; font-weight: 800; color: var(--md-ed-text); margin-top: 2px;
        }
        .checks { display: flex; flex-direction: column; gap: 3px; }
        .chk {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          font-size: 12.5px; font-weight: 600; cursor: pointer;
          padding: 10px 14px; border-radius: 6px;
          background: var(--md-ed-container); color: var(--md-ed-text);
        }
        .chk:first-child { border-top-left-radius: 22px; border-top-right-radius: 22px; }
        .chk:last-child { border-bottom-left-radius: 22px; border-bottom-right-radius: 22px; }
        .chk input[type="checkbox"] { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
        .ed-sw-track {
          position: relative; width: 46px; height: 28px; border-radius: 9999px; flex-shrink: 0;
          background: var(--md-ed-container-high); border: 2px solid var(--md-ed-outline);
          box-sizing: border-box; display: inline-flex; align-items: center;
          transition: background-color 180ms ease, border-color 180ms ease;
        }
        .ed-sw-thumb {
          width: 14px; height: 14px; border-radius: 50%; background: var(--md-ed-outline);
          color: #ffffff; display: inline-flex; align-items: center; justify-content: center;
          transform: translateX(5px);
          transition: transform 320ms cubic-bezier(0.42, 1.67, 0.21, 0.90), width 250ms ease, height 250ms ease;
        }
        .chk.is-checked .ed-sw-track { background: var(--md-ed-primary-filled); border-color: var(--md-ed-primary-filled); }
        .chk.is-checked .ed-sw-thumb {
          width: 20px; height: 20px; background: #ffffff;
          color: var(--md-ed-primary);
          transform: translateX(20px);
        }
      </style>
      <div class="ed">
        <div class="ed-field">
          <label id="ed-lbl-title" for="ed-title">Judul Card (Opsional)</label>
          <input id="ed-title" type="text" placeholder="Otomatis dari perangkat ZimaOS" />
        </div>
        <div class="ed-field">
          <label id="ed-lbl-dev" for="ed-dev">Perangkat NAS ZimaOS</label>
          <select id="ed-dev">
            <option id="ed-opt-dev-auto" value="">Otomatis (ZimaOS Pertama)</option>
          </select>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label id="ed-lbl-layout" for="ed-layout">Mode Tampilan</label>
            <select id="ed-layout">
              <option value="tabbed">Tabbed</option>
              <option value="stacked">Stacked</option>
            </select>
          </div>
          <div class="ed-field">
            <label id="ed-lbl-tab" for="ed-tab">Tab Awal</label>
            <select id="ed-tab">
              <option id="ed-opt-tab-overview" value="overview">Ringkasan</option>
              <option id="ed-opt-tab-apps" value="apps">Aplikasi</option>
              <option value="storage">Storage</option>
              <option id="ed-opt-tab-system" value="system">Sistem</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label for="ed-color-theme" class="ed-lbl-row">
              <span id="ed-lbl-color-theme">Tema Warna</span>
              <span class="ed-swatch-dot" id="ed-swatch-dot"></span>
            </label>
            <select id="ed-color-theme">
              ${Object.entries(COLOR_THEMES).map(([k, v]) => `<option value="${_esc(k)}">${_esc(v.label)}</option>`).join("")}
            </select>
          </div>
          <div class="ed-field">
            <label id="ed-lbl-theme-mode" for="ed-theme-mode">Mode Tema</label>
            <select id="ed-theme-mode">
              <option id="ed-opt-mode-auto" value="auto">Otomatis</option>
              <option id="ed-opt-mode-dark" value="dark">Gelap</option>
              <option id="ed-opt-mode-light" value="light">Terang</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label id="ed-lbl-net-style" for="ed-net-style">Gaya Jaringan</label>
            <select id="ed-net-style">
              ${Object.entries(NETWORK_STYLES).map(([k, lbl]) => `<option id="ed-opt-style-${_esc(k)}" value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
            </select>
          </div>
          <div class="ed-field">
            <label id="ed-lbl-net-speed" for="ed-net-speed">Animasi Trafik</label>
            <select id="ed-net-speed">
              ${Object.entries(NETWORK_SPEED_MODES).map(([k, lbl]) => `<option id="ed-opt-speed-${_esc(k)}" value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label id="ed-lbl-lang" for="ed-lang">Bahasa</label>
            <select id="ed-lang">
              <option id="ed-opt-lang-auto" value="auto">Otomatis (HA)</option>
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>
          <div class="ed-field">
            <label id="ed-lbl-max" for="ed-max">Maksimal Aplikasi</label>
            <input id="ed-max" type="number" min="1" max="60" />
          </div>
        </div>
        <div class="ed-sec-lbl" id="ed-sec-opts">Opsi Tampilan & Animasi M3</div>
        <div class="checks">
          ${toggleDefs.map(([k, lbl]) => `
            <label class="chk" id="chk-row-${k}">
              <span id="chk-lbl-${k}">${lbl}</span>
              <input id="chk-inp-${k}" type="checkbox" data-key="${k}" />
              <span class="ed-sw-track">
                <span class="ed-sw-thumb" id="chk-thumb-${k}"></span>
              </span>
            </label>
          `).join("")}
        </div>
      </div>
    `;

    const root = this.shadowRoot;
    const titleEl = root.getElementById("ed-title");
    titleEl.addEventListener("input", () => {
      if (this._titleTimer) clearTimeout(this._titleTimer);
      this._titleTimer = setTimeout(() => {
        this._titleTimer = null;
        if ((this._config.title || "") !== titleEl.value) {
          this._emit({ ...this._config, title: titleEl.value });
        }
      }, 200);
    });
    titleEl.addEventListener("change", (e) => {
      if (this._titleTimer) {
        clearTimeout(this._titleTimer);
        this._titleTimer = null;
      }
      if ((this._config.title || "") !== e.target.value) {
        this._emit({ ...this._config, title: e.target.value });
      }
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
    root.getElementById("ed-color-theme").addEventListener("change", (e) => {
      this._emit({ ...this._config, color_theme: e.target.value });
      this._sync();
    });
    root.getElementById("ed-theme-mode").addEventListener("change", (e) => {
      this._emit({ ...this._config, theme_mode: e.target.value });
      this._sync();
    });
    root.getElementById("ed-net-style").addEventListener("change", (e) => {
      this._emit({ ...this._config, network_style: e.target.value });
      this._sync();
    });
    root.getElementById("ed-net-speed").addEventListener("change", (e) => {
      this._emit({ ...this._config, network_speed_mode: e.target.value });
      this._sync();
    });
    root.getElementById("ed-lang").addEventListener("change", (e) => {
      this._emit({ ...this._config, language: e.target.value });
      this._sync();
    });
    root.getElementById("ed-max").addEventListener("change", (e) => {
      this._emit({ ...this._config, max_apps: Math.max(1, Number(e.target.value || 12)) });
    });
    root.querySelectorAll("input[type='checkbox']").forEach((el) => {
      el.addEventListener("change", (e) => {
        const key = e.target.dataset.key;
        this._emit({ ...this._config, [key]: Boolean(e.target.checked) });
        this._sync();
      });
    });
  }

  _sync() {
    const root = this.shadowRoot;
    if (!root || !this._built) return;
    const c = this._config || DEFAULT_CONFIG;
    const active = root.activeElement || null;
    const lang = _resolveLang(c, this._hass);

    if (this._edLang !== lang) {
      this._edLang = lang;
      this._devicesFp = null;
      const lblMap = {
        "ed-lbl-title": _t(lang, "edTitle"),
        "ed-lbl-dev": _t(lang, "edDev"),
        "ed-lbl-layout": _t(lang, "edLayout"),
        "ed-lbl-tab": _t(lang, "edTab"),
        "ed-lbl-color-theme": _t(lang, "edColorTheme"),
        "ed-lbl-theme-mode": _t(lang, "edThemeMode"),
        "ed-lbl-net-style": _t(lang, "edNetStyle"),
        "ed-lbl-net-speed": _t(lang, "edNetSpeed"),
        "ed-lbl-lang": _t(lang, "edLang"),
        "ed-lbl-max": _t(lang, "edMaxApps"),
        "ed-sec-opts": _t(lang, "edOptionsHdr"),
        "ed-opt-tab-overview": _t(lang, "tabOverview"),
        "ed-opt-tab-apps": _t(lang, "tabApps"),
        "ed-opt-tab-system": _t(lang, "tabSystem"),
        "ed-opt-mode-auto": _t(lang, "optAuto"),
        "ed-opt-mode-dark": _t(lang, "optDark"),
        "ed-opt-mode-light": _t(lang, "optLight"),
        "ed-opt-style-none": _t(lang, "optHide"),
        "ed-opt-speed-constant": _t(lang, "optConstant"),
        "ed-opt-speed-off": _t(lang, "optStatic"),
        "ed-opt-lang-auto": _t(lang, "optAutoHa"),
        "chk-lbl-animations": _t(lang, "tAnimations"),
        "chk-lbl-show_resources": _t(lang, "tResources"),
        "chk-lbl-show_network": _t(lang, "tNetwork"),
        "chk-lbl-show_storage": _t(lang, "tStorage"),
        "chk-lbl-show_apps": _t(lang, "tApps"),
        "chk-lbl-compact": _t(lang, "tCompact"),
      };
      for (const [id, txt] of Object.entries(lblMap)) {
        const node = root.getElementById(id);
        if (node && node.textContent !== txt) node.textContent = txt;
      }
    }

    const titleEl = root.getElementById("ed-title");
    if (titleEl && active !== titleEl) {
      const nextTitle = c.title || "";
      if (titleEl.value !== nextTitle) titleEl.value = nextTitle;
      const nextPh = _t(lang, "edTitlePh");
      if (titleEl.placeholder !== nextPh) titleEl.placeholder = nextPh;
    }

    const devEl = root.getElementById("ed-dev");
    if (devEl) {
      const devs = this._devices();
      const devsFp = `${lang}|${JSON.stringify(devs)}`;
      if (devsFp !== this._devicesFp && active !== devEl) {
        this._devicesFp = devsFp;
        devEl.innerHTML = `<option id="ed-opt-dev-auto" value="">${_esc(_t(lang, "edDevAuto"))}</option>${
          devs.map((d) => `<option value="${_esc(d.id)}" ${c.device_id === d.id ? "selected" : ""}>${_esc(d.name)}</option>`).join("")
        }`;
      }
      const nextDev = c.device_id || "";
      if (active !== devEl && devEl.value !== nextDev) devEl.value = nextDev;
    }

    const langEl = root.getElementById("ed-lang");
    if (langEl && active !== langEl) {
      const nextPrefLang = ["auto", "id", "en"].includes(c.language) ? c.language : "auto";
      if (langEl.value !== nextPrefLang) langEl.value = nextPrefLang;
    }

    const layoutEl = root.getElementById("ed-layout");
    if (layoutEl && active !== layoutEl) {
      const nextLayout = c.layout === "stacked" ? "stacked" : "tabbed";
      if (layoutEl.value !== nextLayout) layoutEl.value = nextLayout;
    }

    const tabEl = root.getElementById("ed-tab");
    if (tabEl && active !== tabEl) {
      const nextTab = c.default_tab || "overview";
      if (tabEl.value !== nextTab) tabEl.value = nextTab;
    }

    const colorEl = root.getElementById("ed-color-theme");
    const nextColor = COLOR_THEMES[c.color_theme] ? c.color_theme : "auto";
    if (colorEl && active !== colorEl && colorEl.value !== nextColor) {
      colorEl.value = nextColor;
    }
    const swatchEl = root.getElementById("ed-swatch-dot");
    if (swatchEl && swatchEl.style) {
      swatchEl.style.background = (COLOR_THEMES[nextColor] && COLOR_THEMES[nextColor].swatch) || "var(--md-ed-primary)";
    }

    const modeEl = root.getElementById("ed-theme-mode");
    if (modeEl && active !== modeEl) {
      const nextMode = ["auto", "dark", "light"].includes(c.theme_mode) ? c.theme_mode : "auto";
      if (modeEl.value !== nextMode) modeEl.value = nextMode;
    }

    const netStyleEl = root.getElementById("ed-net-style");
    if (netStyleEl && active !== netStyleEl) {
      const nextNetStyle = NETWORK_STYLES[c.network_style] ? c.network_style : "fiber";
      if (netStyleEl.value !== nextNetStyle) netStyleEl.value = nextNetStyle;
    }

    const netSpeedEl = root.getElementById("ed-net-speed");
    if (netSpeedEl && active !== netSpeedEl) {
      const nextNetSpeed = NETWORK_SPEED_MODES[c.network_speed_mode] ? c.network_speed_mode : "realtime";
      if (netSpeedEl.value !== nextNetSpeed) netSpeedEl.value = nextNetSpeed;
    }

    const maxEl = root.getElementById("ed-max");
    if (maxEl && active !== maxEl) {
      const nextMax = String(Math.max(1, Number(c.max_apps || 12)));
      if (maxEl.value !== nextMax) maxEl.value = nextMax;
    }

    const checkSvg = '<svg width="12" height="12" viewBox="0 0 24 24"><path d="M9.55 17.65 4.9 13l1.4-1.4 3.25 3.25 7.45-7.45 1.4 1.4-8.85 8.85Z" fill="currentColor"/></svg>';
    for (const k of ["animations", "show_resources", "show_network", "show_storage", "show_apps", "compact"]) {
      const checked = k === "compact" ? Boolean(c[k]) : (c[k] !== false);
      const inp = root.getElementById(`chk-inp-${k}`);
      if (inp) inp.checked = checked;
      const row = root.getElementById(`chk-row-${k}`);
      if (row) row.classList.toggle("is-checked", checked);
      const thumb = root.getElementById(`chk-thumb-${k}`);
      if (thumb && thumb.innerHTML !== (checked ? checkSvg : "")) {
        thumb.innerHTML = checked ? checkSvg : "";
      }
    }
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
      description: "Dashboard NAS ZimaOS Material Design 3 Expressive & Material Web: Wavy gauges, bento grid, drive inspector, traffic, dan kontrol Docker.",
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
