import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.id = "";
    this.className = "";
    this.value = "";
    this.checked = false;
    this.dataset = {};
    this.style = {
      setProperty: (k, v) => {
        this.style[k] = v;
      },
      getPropertyValue: (k) => this.style[k] || "",
    };
    this.children = [];
    this.parentElement = null;
    this._listeners = {};
    this._innerHTML = "";
    this.classList = {
      _set: new Set(),
      add: (...c) => c.forEach((x) => this.classList._set.add(x)),
      remove: (...c) => c.forEach((x) => this.classList._set.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (this.classList._set.has(c)) this.classList._set.delete(c);
          else this.classList._set.add(c);
        } else if (force) {
          this.classList._set.add(c);
        } else {
          this.classList._set.delete(c);
        }
      },
      contains: (c) => this.classList._set.has(c),
    };
  }
  attachShadow() {
    this.shadowRoot = new FakeShadowRoot(this);
    return this.shadowRoot;
  }
  addEventListener(type, fn) {
    (this._listeners[type] ||= []).push(fn);
  }
  dispatchEvent(ev) {
    for (const fn of this._listeners[ev.type] || []) fn(ev);
    return true;
  }
  set innerHTML(html) {
    this._innerHTML = String(html);
  }
  get innerHTML() {
    return this._innerHTML;
  }
  querySelectorAll() {
    return [];
  }
  closest() {
    return null;
  }
}

class FakeShadowRoot extends FakeElement {
  constructor(host) {
    super("shadow-root");
    this.host = host;
    this._byId = new Map();
  }
  set innerHTML(html) {
    this._innerHTML = String(html);
    this._byId.clear();
    const idRe = /id="([^"]+)"/g;
    let m;
    while ((m = idRe.exec(this._innerHTML)) !== null) {
      if (!this._byId.has(m[1])) {
        const child = new FakeElement("div");
        child.id = m[1];
        this._byId.set(m[1], child);
      }
    }
  }
  get innerHTML() {
    return this._innerHTML;
  }
  getElementById(id) {
    return this._byId.get(id) || null;
  }
  querySelectorAll(selector) {
    if (selector === "input[type='checkbox']") {
      return [...this._innerHTML.matchAll(/data-key="([^"]+)"/g)].map((m) => {
        const key = m[1];
        const existing = this._byId.get(`chk-inp-${key}`);
        if (existing) {
          existing.dataset.key = key;
          return existing;
        }
        const el = new FakeElement("input");
        el.id = `chk-inp-${key}`;
        el.dataset.key = key;
        return el;
      });
    }
    return [];
  }
}

const registry = new Map();
globalThis.HTMLElement = FakeElement;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};
globalThis.customElements = {
  define(tag, cls) {
    registry.set(tag, cls);
  },
  get(tag) {
    return registry.get(tag);
  },
};
globalThis.document = {
  createElement(tag) {
    const Cls = registry.get(tag);
    return Cls ? new Cls() : new FakeElement(tag);
  },
};
globalThis.window = { customCards: [] };

const cardPath = path.resolve("custom_components/zimaos/frontend/zimaos-card.js");
await import(pathToFileURL(cardPath).href);
const ZimaOSCard = registry.get("zimaos-card");
const ZimaOSCardEditor = registry.get("zimaos-card-editor");

// 1. Registration checks
assert.ok(ZimaOSCard);
assert.ok(ZimaOSCardEditor);
assert.equal(globalThis.window.customCards.length, 1);
assert.equal(globalThis.window.customCards[0].type, "zimaos-card");

// 2. Stub config & Visual Editor
const stubCfg = ZimaOSCard.getStubConfig({
  devices: {
    dev1: { id: "dev1", identifiers: [["zimaos", "entry1"]], name: "ZimaCube Pro" },
  },
});
assert.equal(stubCfg.device_id, "dev1");
assert.equal(stubCfg.layout, "tabbed");
assert.equal(stubCfg.color_theme, "auto");
assert.equal(stubCfg.theme_mode, "auto");
assert.equal(stubCfg.network_style, "fiber");
assert.equal(stubCfg.network_speed_mode, "realtime");
assert.equal(stubCfg.language, "auto");

const editor = ZimaOSCard.getConfigElement();
assert.ok(editor instanceof ZimaOSCardEditor);
editor.setConfig(stubCfg);
assert.ok(editor.shadowRoot.innerHTML.includes("Mode Tampilan"));
assert.ok(editor.shadowRoot.innerHTML.includes("Visual Drive Bay &amp; Storage") || editor.shadowRoot.innerHTML.includes("Visual Drive Bay & Storage"));
assert.ok(editor.shadowRoot.getElementById("ed-color-theme"));
assert.ok(editor.shadowRoot.getElementById("ed-theme-mode"));
assert.ok(editor.shadowRoot.getElementById("ed-net-style"));
assert.ok(editor.shadowRoot.getElementById("ed-net-speed"));
assert.ok(editor.shadowRoot.getElementById("ed-lang"));

const editorChanges = [];
editor.addEventListener("config-changed", (ev) => editorChanges.push(ev.detail.config));
const colorSel = editor.shadowRoot.getElementById("ed-color-theme");
const modeSel = editor.shadowRoot.getElementById("ed-theme-mode");
const netStyleSel = editor.shadowRoot.getElementById("ed-net-style");
const netSpeedSel = editor.shadowRoot.getElementById("ed-net-speed");
colorSel.value = "teal";
colorSel.dispatchEvent({ type: "change", target: colorSel });
assert.equal(editorChanges.pop().color_theme, "teal");
assert.equal(editor.shadowRoot.getElementById("ed-swatch-dot").style.background, "#0d9488");
modeSel.value = "light";
modeSel.dispatchEvent({ type: "change", target: modeSel });
assert.equal(editorChanges.pop().theme_mode, "light");
netStyleSel.value = "spectrum";
netStyleSel.dispatchEvent({ type: "change", target: netStyleSel });
assert.equal(editorChanges.pop().network_style, "spectrum");
netSpeedSel.value = "constant";
netSpeedSel.dispatchEvent({ type: "change", target: netSpeedSel });
assert.equal(editorChanges.pop().network_speed_mode, "constant");

// Visual editor preserves active input & DOM identity across repeated hass updates + cleans corrupted device names
const titleInputBefore = editor.shadowRoot.getElementById("ed-title");
const devSelect = editor.shadowRoot.getElementById("ed-dev");
titleInputBefore.value = "My ZimaNAS";
editor.shadowRoot.activeElement = titleInputBefore;
editor.hass = {
  devices: {
    devDirty: {
      id: "devDirty",
      identifiers: [["zimaos", "legacy_entry"]],
      name: "cat: /proc/device-tree/model: No such file or directory (192.168.1.100)",
      model: "ZimaOS NAS",
    },
  },
};
editor.hass = {
  devices: {
    devDirty: {
      id: "devDirty",
      identifiers: [["zimaos", "legacy_entry"]],
      name: "cat: /proc/device-tree/model: No such file or directory (192.168.1.100)",
      model: "ZimaOS NAS",
    },
  },
  states: { "sensor.tick": { state: "42" } },
};
assert.strictEqual(editor.shadowRoot.getElementById("ed-title"), titleInputBefore);
assert.equal(titleInputBefore.value, "My ZimaNAS");
assert.ok(devSelect.innerHTML.includes("ZimaOS NAS (192.168.1.100)"));
assert.ok(!devSelect.innerHTML.includes("/proc/device-tree"));
editor.disconnectedCallback();

// 3. Full card rendering, entity discovery, tabs, inspector, apps, safety controls, XSS & diffing
const card = new ZimaOSCard();
card.setConfig({ type: "custom:zimaos-card" });

const serviceCalls = [];
const mockHass = {
  devices: {
    dev1: { id: "dev1", identifiers: [["zimaos", "entry1"]], name: "ZimaCube Pro" },
  },
  entities: {
    "sensor.z_info": { entity_id: "sensor.z_info", platform: "zimaos", device_id: "dev1" },
    "binary_sensor.z_online": { entity_id: "binary_sensor.z_online", platform: "zimaos", device_id: "dev1" },
    "sensor.z_cpu": { entity_id: "sensor.z_cpu", platform: "zimaos", device_id: "dev1" },
    "sensor.z_cpu_power": { entity_id: "sensor.z_cpu_power", platform: "zimaos", device_id: "dev1" },
    "sensor.z_mem": { entity_id: "sensor.z_mem", platform: "zimaos", device_id: "dev1" },
    "sensor.z_storage": { entity_id: "sensor.z_storage", platform: "zimaos", device_id: "dev1" },
    "sensor.z_down": { entity_id: "sensor.z_down", platform: "zimaos", device_id: "dev1" },
    "sensor.z_up": { entity_id: "sensor.z_up", platform: "zimaos", device_id: "dev1" },
    "sensor.z_apps": { entity_id: "sensor.z_apps", platform: "zimaos", device_id: "dev1" },
    "sensor.z_apps_up": { entity_id: "sensor.z_apps_up", platform: "zimaos", device_id: "dev1" },
    "switch.z_app_immich": { entity_id: "switch.z_app_immich", platform: "zimaos", device_id: "dev1" },
    "switch.z_usb_auto": { entity_id: "switch.z_usb_auto", platform: "zimaos", device_id: "dev1" },
    "button.z_refresh": { entity_id: "button.z_refresh", platform: "zimaos", device_id: "dev1" },
    "button.z_wake": { entity_id: "button.z_wake", platform: "zimaos", device_id: "dev1" },
    "button.z_reboot": { entity_id: "button.z_reboot", platform: "zimaos", device_id: "dev1" },
    "button.z_shutdown": { entity_id: "button.z_shutdown", platform: "zimaos", device_id: "dev1" },
    "update.z_os": { entity_id: "update.z_os", platform: "zimaos", device_id: "dev1" },
  },
  states: {
    "sensor.z_info": {
      entity_id: "sensor.z_info",
      state: "ZimaCube Pro",
      attributes: {
        entity_role: "system_info",
        entry_id: "entry1",
        hostname: "ZimaNAS",
        model: "ZimaCube Pro",
        arch: "amd64",
        os_version: "1.8.1",
        os_codename: "Polaris",
        update_available: true,
        cpu_model: "Intel Core i5-12400",
        cpu_cores: 6,
        cpu_threads: 12,
        cpu_frequency_ghz: "4.40",
        memory_type: "DDR5",
        memory_frequency: "4800 MT/s",
        memory_slots_used: 2,
        gpu_models: ["Intel UHD 730"],
        base_url: "http://192.168.1.100",
        smb_shares_count: 2,
        smb_connections_count: 1,
      },
    },
    "binary_sensor.z_online": { entity_id: "binary_sensor.z_online", state: "on", attributes: { entity_role: "system_online" } },
    "sensor.z_cpu": { entity_id: "sensor.z_cpu", state: "28.4", attributes: { entity_role: "cpu_usage", cores: 8 } },
    "sensor.z_cpu_power": { entity_id: "sensor.z_cpu_power", state: "11.8", attributes: { entity_role: "cpu_power" } },
    "sensor.z_mem": { entity_id: "sensor.z_mem", state: "52.0", attributes: { entity_role: "memory_usage", used_gb: 16.6, total_gb: 32.0 } },
    "sensor.z_storage": {
      entity_id: "sensor.z_storage",
      state: "45.0",
      attributes: {
        entity_role: "storage_usage",
        used_gb: 1800,
        total_gb: 4000,
        free_gb: 2200,
        volumes: [{ id: "data", name: "ZimaOS-HD", mount_point: "/DATA", fs_type: "ext4", used_gb: 1800, total_gb: 4000, used_pct: 45.0, healthy: true }],
        disks: [
          {
            id: "nvme0",
            name: "nvme0n1",
            path: "/dev/nvme0n1",
            model: "Crucial NVMe M.2",
            disk_type: "NVME",
            disk_interface: "NVMe M.2",
            size_gb: 500,
            temperature: 42,
            healthy: true,
            power_on_hours: 1200,
            percentage_used: 2,
          },
          { id: "sda", name: "sda", path: "/dev/sda", model: "WD Red 4TB", disk_type: "HDD", size_gb: 4000, temperature: 36, healthy: true, power_on_hours: 3400, percentage_used: 0 },
        ],
        raids: [{ id: "md0", name: "md0", device: "/dev/md0", level: "RAID1", state: "clean", healthy: true, size_gb: 4000, raid_devices: 2, active_devices: 2 }],
        usb_disks: [],
      },
    },
    "sensor.z_down": { entity_id: "sensor.z_down", state: "85.2", attributes: { entity_role: "net_download", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "14.6", attributes: { entity_role: "net_upload", interfaces: ["enp2s0"] } },
    "sensor.z_apps": {
      entity_id: "sensor.z_apps",
      state: "1",
      attributes: {
        entity_role: "apps_running",
        total: 2,
        running: 1,
        upgradable: 1,
        apps: [
          { id: "immich", title: "<script>xss</script> Immich", status: "running", running: true, port: "2283", web_url: "http://192.168.1.100:2283", update_available: false },
          { id: "plex", title: "Plex", status: "exited", running: false, port: "32400", web_url: "http://192.168.1.100:32400", update_available: true },
        ],
      },
    },
    "sensor.z_apps_up": { entity_id: "sensor.z_apps_up", state: "1", attributes: { entity_role: "apps_upgradable" } },
    "switch.z_app_immich": { entity_id: "switch.z_app_immich", state: "on", attributes: { entity_role: "app_switch", app_id: "immich" } },
    "switch.z_usb_auto": { entity_id: "switch.z_usb_auto", state: "on", attributes: { entity_role: "usb_auto_mount" } },
    "button.z_refresh": { entity_id: "button.z_refresh", state: "unknown", attributes: { entity_role: "refresh" } },
    "button.z_wake": { entity_id: "button.z_wake", state: "unknown", attributes: { entity_role: "wake" } },
    "button.z_reboot": { entity_id: "button.z_reboot", state: "unknown", attributes: { entity_role: "reboot" } },
    "button.z_shutdown": { entity_id: "button.z_shutdown", state: "unknown", attributes: { entity_role: "shutdown" } },
    "update.z_os": { entity_id: "update.z_os", state: "on", attributes: { entity_role: "os_update_entity" } },
  },
  callService(domain, service, data) {
    serviceCalls.push({ domain, service, data });
  },
};

card.hass = mockHass;
const sr = card.shadowRoot;
assert.ok(sr.getElementById("sec-header").innerHTML.includes("ZimaNAS"));
assert.ok(sr.getElementById("sec-header").innerHTML.includes("Update Tersedia"));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="reboot"'));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="shutdown"'));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="refresh"'));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="wake"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="refresh"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="wake"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="deep-probe"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="reboot"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="shutdown"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes("1.8.1 (Polaris)"));
assert.ok(sr.getElementById("sec-system").innerHTML.includes("Intel Core i5-12400 (4.40 GHz)"));
assert.ok(sr.getElementById("sec-system").innerHTML.includes("DDR5 • 4800 MT/s • 2 Slot"));
assert.ok(sr.getElementById("sec-system").innerHTML.includes("Intel UHD 730"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("28%"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("cpu-meta-pill"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("11.8W"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_cpu_power"'));
assert.ok(!sr.getElementById("sec-resources").innerHTML.includes("CPU: 11.8W"));
assert.ok(!sr.getElementById("sec-resources").innerHTML.includes("Unknown"));
assert.ok(sr.getElementById("sec-network").innerHTML.includes("85.20"));
assert.ok(sr.getElementById("sec-bays").innerHTML.includes("sda"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("RAID1"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("1200 jam"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("Wear 2%"));

// Material 3 Expressive v2.0.0 + Material Web anatomy checks
const shadowStyle = sr.innerHTML;
assert.ok(shadowStyle.includes("--md-sys-motion-spring-fast-spatial"));
assert.ok(shadowStyle.includes("--md-sys-color-surface-container"));
// v2.5.2: Header & card shell geometry parity with ha-ruijie-reyee-eg105g
assert.ok(shadowStyle.includes("container-type: inline-size;"));
assert.ok(shadowStyle.includes("padding: 15px;"));
assert.ok(shadowStyle.includes("border-radius: 24px;\n    padding: 15px 16px;"));
assert.ok(shadowStyle.includes("font-size: 20px;"));
assert.ok(shadowStyle.includes("padding: 3px 9px; border-radius: var(--md-sys-shape-corner-small); font-size: 10.5px;"));
assert.ok(shadowStyle.includes("width: 54px; height: 54px;"));
// v2.5.3: Non-truncating Download/Upload Peak header & @container zmcard breakpoints
assert.ok(shadowStyle.includes("align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px 6px;"));
assert.ok(!shadowStyle.includes(".flow-peak { font-size: 10px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }"));
assert.ok(shadowStyle.includes("@container zmcard (max-width: 395px)"));
assert.ok(sr.getElementById("sec-header").innerHTML.includes("nas-cookie-bg"));
assert.ok(sr.getElementById("tab-bar").innerHTML.includes("m3-nav-pill"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("wavy-ring-arc"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("m3-seg-list"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("m3-wave-svg"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("m3-stop-dot"));
assert.ok(sr.getElementById("sec-apps").innerHTML.includes("tg-thumb"));

// Fingerprint diffing skips redundant DOM writes
const hdrEl = sr.getElementById("sec-header");
const prevHdr = hdrEl.innerHTML;
let hdrWrites = 0;
Object.defineProperty(hdrEl, "innerHTML", {
  configurable: true,
  get: () => prevHdr,
  set: () => { hdrWrites += 1; },
});
card.hass = mockHass;
assert.equal(hdrWrites, 0);
delete hdrEl.innerHTML;

// Bay inspector click
card._handleClick({ target: { closest: () => ({ dataset: { action: "inspect-bay", bayId: "sda" } }) } });
assert.ok(sr.getElementById("sec-bays").innerHTML.includes("WD Red 4TB"));

// Jump to apps & verify XSS escaping
card._handleClick({ target: { closest: () => ({ dataset: { action: "jump-apps", filter: "all" } }) } });
assert.equal(sr.getElementById("tab-apps").classList.contains("hidden"), false);
assert.ok(sr.getElementById("sec-apps").innerHTML.includes("&lt;script&gt;xss&lt;/script&gt; Immich"));
assert.ok(!sr.getElementById("sec-apps").innerHTML.includes("<script>xss</script>"));

// Optimistic app toggle calls switch.toggle
card._handleClick({ target: { closest: () => ({ dataset: { action: "toggle-app", appId: "immich", entity: "switch.z_app_immich", running: "1" } }) } });
assert.equal(serviceCalls.pop().service, "toggle");

// App restart & update actions
card._handleClick({ target: { closest: () => ({ dataset: { action: "restart-app", appId: "immich" } }) } });
const restartCall = serviceCalls.pop();
assert.equal(restartCall.domain, "zimaos");
assert.equal(restartCall.service, "restart_app");
assert.equal(restartCall.data.app_id, "immich");

card._handleClick({ target: { closest: () => ({ dataset: { action: "update-app", appId: "plex" } }) } });
const updateCall = serviceCalls.pop();
assert.equal(updateCall.service, "update_app");
assert.equal(updateCall.data.app_id, "plex");

// 2-step safe reboot & shutdown + M3 inline confirmation sheet cancel
const rebootBtn = { dataset: { action: "reboot" } };
card._handleClick({ target: { closest: () => rebootBtn } });
assert.equal(serviceCalls.length, 0);
assert.equal(card._rebootPending, true);
assert.ok(sr.getElementById("sec-system").innerHTML.includes("m3-dialog-card"));
card._handleClick({ target: { closest: () => ({ dataset: { action: "cancel-power" } }) } });
assert.equal(card._rebootPending, false);
assert.ok(!sr.getElementById("sec-system").innerHTML.includes("m3-dialog-card"));
card._handleClick({ target: { closest: () => rebootBtn } });
assert.equal(card._rebootPending, true);
card._handleClick({ target: { closest: () => rebootBtn } });
assert.equal(serviceCalls.pop().data.entity_id, "button.z_reboot");

const shutBtn = { dataset: { action: "shutdown" } };
card._handleClick({ target: { closest: () => shutBtn } });
assert.equal(card._shutdownPending, true);
card._handleClick({ target: { closest: () => shutBtn } });
assert.equal(serviceCalls.pop().data.entity_id, "button.z_shutdown");

// Deep probe & refresh actions (in System tab)
card._handleClick({ target: { closest: () => ({ dataset: { action: "deep-probe" } }) } });
const probeCall = serviceCalls.pop();
assert.equal(probeCall.domain, "zimaos");
assert.equal(probeCall.service, "deep_probe");

card._handleClick({ target: { closest: () => ({ dataset: { action: "refresh" } }) } });
const refCall = serviceCalls.pop();
assert.equal(refCall.domain, "button");
assert.equal(refCall.service, "press");
assert.equal(refCall.data.entity_id, "button.z_refresh");

// Theme auto-detection (HA darkMode) & explicit color_theme / theme_mode overrides
mockHass.themes = { darkMode: true };
card.hass = mockHass;
const cardRoot = sr.getElementById("card-root");
assert.ok(cardRoot.className.includes("mode-dark"));
assert.ok(cardRoot.className.includes("theme-auto"));
assert.equal(cardRoot.dataset.themeMode, "dark");
assert.equal(cardRoot.dataset.explicitMode, "false");

card.setConfig({ type: "custom:zimaos-card", color_theme: "teal", theme_mode: "light" });
card.hass = mockHass;
assert.ok(cardRoot.className.includes("theme-teal"));
assert.ok(cardRoot.className.includes("mode-light"));
assert.ok(cardRoot.className.includes("mode-explicit"));
assert.equal(cardRoot.dataset.colorTheme, "teal");
assert.equal(cardRoot.dataset.themeMode, "light");
assert.equal(cardRoot.dataset.explicitMode, "true");

// All 6 network_style options & real-time speed-reactive animation engine
const bridgeSlot = sr.getElementById("net-bridge-slot");
assert.ok(bridgeSlot);
for (const [styleKey, expectedMarker] of [
  ["fiber", "fiber-comet"],
  ["ethernet", "eth-chev"],
  ["spectrum", "sp-bar"],
  ["rail", "mid-pill"],
  ["wavy", "wavy-cap"],
]) {
  card.setConfig({ type: "custom:zimaos-card", network_style: styleKey, network_speed_mode: "realtime" });
  card.hass = mockHass;
  assert.equal(bridgeSlot.classList.contains("hidden"), false);
  assert.ok(bridgeSlot.innerHTML.includes(expectedMarker), `Missing ${expectedMarker} for style ${styleKey}`);
}

card.setConfig({ type: "custom:zimaos-card", network_style: "none" });
card.hass = mockHass;
assert.equal(bridgeSlot.classList.contains("hidden"), true);

// Real-time idle -> burst speed reactivity without rebuilding bridge DOM
card.setConfig({ type: "custom:zimaos-card", network_style: "fiber", network_speed_mode: "realtime" });
mockHass.states["sensor.z_down"].state = "0";
mockHass.states["sensor.z_up"].state = "0";
card.hass = mockHass;
assert.ok(bridgeSlot.className.includes("is-idle"));
assert.equal(bridgeSlot.dataset.downRate, "0.22");

const prevBridgeHtml = bridgeSlot.innerHTML;
let bridgeWrites = 0;
Object.defineProperty(bridgeSlot, "innerHTML", {
  configurable: true,
  get: () => prevBridgeHtml,
  set: () => {
    bridgeWrites += 1;
  },
});
mockHass.states["sensor.z_down"].state = "250.0";
mockHass.states["sensor.z_up"].state = "80.0";
card.hass = mockHass;
assert.equal(bridgeWrites, 0);
assert.equal(bridgeSlot.className.includes("is-idle"), false);
assert.ok(Number(bridgeSlot.dataset.downRate) > 2.5);
assert.ok(Number(bridgeSlot.dataset.upRate) > 2.0);
delete bridgeSlot.innerHTML;

card.setConfig({ type: "custom:zimaos-card", network_style: "fiber", network_speed_mode: "constant" });
card.hass = mockHass;
assert.equal(bridgeSlot.dataset.downRate, "1.00");

card.setConfig({ type: "custom:zimaos-card", network_style: "fiber", network_speed_mode: "off" });
card.hass = mockHass;
assert.ok(bridgeSlot.className.includes("bridge-static"));

// v2.3.0: Wake button click, hass-more-info on metric tap, and auto ID/EN i18n
card._handleClick({ target: { closest: () => ({ dataset: { action: "wake" } }) } });
const wakeCall = serviceCalls.pop();
assert.equal(wakeCall.domain, "button");
assert.equal(wakeCall.service, "press");
assert.equal(wakeCall.data.entity_id, "button.z_wake");

const moreInfoEvents = [];
card.addEventListener("hass-more-info", (ev) => moreInfoEvents.push(ev.detail));
card._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.z_cpu_power" } }) } });
card._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "update.z_os" } }) } });
assert.deepEqual(moreInfoEvents, [{ entityId: "sensor.z_cpu_power" }, { entityId: "update.z_os" }]);

// Language switching via hass.language ("en") & editor label sync preserving title input identity
mockHass.language = "en";
card.setConfig({ type: "custom:zimaos-card", language: "auto" });
card.hass = mockHass;
assert.ok(sr.getElementById("sec-header").innerHTML.includes("Update Available"));
assert.ok(sr.getElementById("tab-bar").innerHTML.includes("Overview"));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("NAS Resources"));
assert.ok(sr.getElementById("sec-system").innerHTML.includes("Wake NAS (WoL)"));
assert.equal(sr.getElementById("net-title-lbl").textContent, "Live Network Traffic");

const ed2 = ZimaOSCard.getConfigElement();
ed2.setConfig({ ...stubCfg, language: "auto" });
const ed2Title = ed2.shadowRoot.getElementById("ed-title");
ed2Title.value = "Home NAS";
ed2.shadowRoot.activeElement = ed2Title;
ed2.hass = { language: "en", devices: mockHass.devices };
assert.equal(ed2.shadowRoot.getElementById("ed-lbl-layout").textContent, "Layout Mode");
assert.equal(ed2.shadowRoot.getElementById("ed-lbl-card-mode").textContent, "Card Mode (Full / Modular Section)");
assert.equal(ed2.shadowRoot.getElementById("hdr-chip-lbl-cpu_power").textContent, "CPU Power");
assert.equal(ed2.shadowRoot.getElementById("chk-lbl-show_header").textContent, "Show NAS Header Banner");
assert.equal(ed2.shadowRoot.getElementById("chk-lbl-show_stats").textContent, "Stat & Pool Summary");
assert.strictEqual(ed2.shadowRoot.getElementById("ed-title"), ed2Title);
assert.equal(ed2Title.value, "Home NAS");
ed2.disconnectedCallback();

// v2.4.0: Stub config, 14 Hero Header Chips, Modular Cards, Drag & Drop, All More-Info & Scroll-Jump Stability
assert.equal(stubCfg.card_mode, "full");
assert.deepEqual(stubCfg.header_items, ["model", "version", "uptime"]);
assert.deepEqual(stubCfg.section_order, ["resources", "network", "bays", "stats"]);
assert.equal(stubCfg.show_header, true);
assert.equal(stubCfg.show_header_status, true);
assert.equal(stubCfg.show_header_icon, true);
assert.equal(stubCfg.show_stats, true);
assert.equal(stubCfg.show_storage_tab, true);
assert.equal(stubCfg.show_system, true);

// Extend mockHass with per-volume, per-disk, per-raid, app update, uptime, GPU, UPS, VM, SMB, and diskTemp entities
const v24Hass = {
  ...mockHass,
  entities: {
    ...mockHass.entities,
    "sensor.z_uptime": { entity_id: "sensor.z_uptime", platform: "zimaos", device_id: "dev1" },
    "sensor.z_cpu_temp": { entity_id: "sensor.z_cpu_temp", platform: "zimaos", device_id: "dev1" },
    "sensor.z_disk_max": { entity_id: "sensor.z_disk_max", platform: "zimaos", device_id: "dev1" },
    "sensor.z_vol_data": { entity_id: "sensor.z_vol_data", platform: "zimaos", device_id: "dev1" },
    "sensor.z_disk_sda": { entity_id: "sensor.z_disk_sda", platform: "zimaos", device_id: "dev1" },
    "sensor.z_raid_md0": { entity_id: "sensor.z_raid_md0", platform: "zimaos", device_id: "dev1" },
    "sensor.z_gpu": { entity_id: "sensor.z_gpu", platform: "zimaos", device_id: "dev1" },
    "sensor.z_ups_bat": { entity_id: "sensor.z_ups_bat", platform: "zimaos", device_id: "dev1" },
    "binary_sensor.z_ups_on": { entity_id: "binary_sensor.z_ups_on", platform: "zimaos", device_id: "dev1" },
    "sensor.z_vms": { entity_id: "sensor.z_vms", platform: "zimaos", device_id: "dev1" },
    "sensor.z_smb": { entity_id: "sensor.z_smb", platform: "zimaos", device_id: "dev1" },
    "sensor.z_usb": { entity_id: "sensor.z_usb", platform: "zimaos", device_id: "dev1" },
    "binary_sensor.z_st_prob": { entity_id: "binary_sensor.z_st_prob", platform: "zimaos", device_id: "dev1" },
    "binary_sensor.z_raid_prob": { entity_id: "binary_sensor.z_raid_prob", platform: "zimaos", device_id: "dev1" },
    "update.z_app_plex": { entity_id: "update.z_app_plex", platform: "zimaos", device_id: "dev1" },
  },
  states: {
    ...mockHass.states,
    "sensor.z_info": {
      ...mockHass.states["sensor.z_info"],
      attributes: {
        ...mockHass.states["sensor.z_info"].attributes,
        kernel_version: "6.18.9",
        gpu: { name: "Intel UHD 730", usage_pct: 12, temperature: 45 },
        ups: { name: "APC UPS", online: true, battery_pct: 100, load_pct: 15 },
        vms: [{ name: "VM-Test", state: "running", running: true, cpu_cores: 2, memory_mb: 2048 }],
      },
    },
    "sensor.z_down": { entity_id: "sensor.z_down", state: "85.2", attributes: { entity_role: "net_download", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "14.6", attributes: { entity_role: "net_upload", interfaces: ["enp2s0"] } },
    "sensor.z_uptime": { entity_id: "sensor.z_uptime", state: "7200", attributes: { entity_role: "uptime" } },
    "sensor.z_cpu_temp": { entity_id: "sensor.z_cpu_temp", state: "46", attributes: { entity_role: "cpu_temperature" } },
    "sensor.z_disk_max": { entity_id: "sensor.z_disk_max", state: "42", attributes: { entity_role: "disk_max_temp" } },
    "sensor.z_vol_data": { entity_id: "sensor.z_vol_data", state: "45.0", attributes: { entity_role: "volume_usage", volume_id: "data" } },
    "sensor.z_disk_sda": { entity_id: "sensor.z_disk_sda", state: "Healthy", attributes: { entity_role: "disk_status", disk_id: "sda" } },
    "sensor.z_raid_md0": { entity_id: "sensor.z_raid_md0", state: "clean", attributes: { entity_role: "raid_status", raid_id: "md0" } },
    "sensor.z_gpu": { entity_id: "sensor.z_gpu", state: "12", attributes: { entity_role: "gpu_usage" } },
    "sensor.z_ups_bat": { entity_id: "sensor.z_ups_bat", state: "100", attributes: { entity_role: "ups_battery" } },
    "binary_sensor.z_ups_on": { entity_id: "binary_sensor.z_ups_on", state: "on", attributes: { entity_role: "ups_online" } },
    "sensor.z_vms": { entity_id: "sensor.z_vms", state: "1", attributes: { entity_role: "vms_running" } },
    "sensor.z_smb": { entity_id: "sensor.z_smb", state: "2", attributes: { entity_role: "smb_shares" } },
    "sensor.z_usb": { entity_id: "sensor.z_usb", state: "0", attributes: { entity_role: "usb_drives" } },
    "binary_sensor.z_st_prob": { entity_id: "binary_sensor.z_st_prob", state: "off", attributes: { entity_role: "storage_problem" } },
    "binary_sensor.z_raid_prob": { entity_id: "binary_sensor.z_raid_prob", state: "off", attributes: { entity_role: "raid_problem" } },
    "update.z_app_plex": { entity_id: "update.z_app_plex", state: "on", attributes: { entity_role: "app_update_entity", app_id: "plex" } },
  },
};

// All 14 header_items chips + copy-text + header visibility toggles
const hdrCard = document.createElement("zimaos-card");
const allHeaderItems = [
  "model", "version", "uptime", "ip", "cpu", "cpu_temp", "cpu_power",
  "memory", "storage", "traffic", "apps", "disk_temp", "arch", "kernel",
];
hdrCard.setConfig({ type: "custom:zimaos-card", header_items: allHeaderItems, language: "id" });
hdrCard.hass = v24Hass;
const allHdrHtml = hdrCard.shadowRoot.getElementById("sec-header").innerHTML;
for (const expectedText of [
  "ZimaCube Pro", "v1.8.1", "2j 0m", "192.168.1.100", "CPU 28%",
  "46°C", "11.8W", "RAM 52%", "Storage 45%", "85.2", "14.6 Mb/s",
  "1/2 App", "Disk 42°C", "AMD64", "6.18.9",
]) {
  assert.ok(allHdrHtml.includes(expectedText), `Missing header chip text: ${expectedText}`);
}
assert.ok(allHdrHtml.includes('data-action="copy-text" data-value="192.168.1.100"'));
assert.ok(allHdrHtml.includes('data-action="copy-text" data-value="6.18.9"'));
assert.ok(allHdrHtml.includes('data-action="jump-apps"'));
assert.ok(allHdrHtml.includes('data-action="more-info" data-entity="binary_sensor.z_online"'));

hdrCard._handleClick({ target: { closest: () => ({ dataset: { action: "copy-text", value: "192.168.1.100", label: "IP NAS" } }) } });
assert.ok(hdrCard.shadowRoot.getElementById("sec-toast").innerHTML.includes("192.168.1.100"));

hdrCard.setConfig({
  type: "custom:zimaos-card",
  header_items: [],
  show_header_status: false,
  show_header_icon: false,
});
const bareHdrHtml = hdrCard.shadowRoot.getElementById("sec-header").innerHTML;
assert.ok(!bareHdrHtml.includes("hdr-sub"));
assert.ok(!bareHdrHtml.includes("hero-eyebrow"));
assert.ok(!bareHdrHtml.includes("nas-cookie-bg"));
assert.ok(bareHdrHtml.includes("ZimaNAS"));
hdrCard.disconnectedCallback();

// Editor v2.4.0: card_mode, header_items toggle & drag/drop, section_order arrows & drag/drop, global checkboxes
const modEd = ZimaOSCard.getConfigElement();
const modEdEvents = [];
modEd.addEventListener("config-changed", (ev) => modEdEvents.push(ev.detail.config));
modEd.setConfig({ ...stubCfg, header_items: ["model", "version", "uptime"] });

const edModeSel = modEd.shadowRoot.getElementById("ed-card-mode");
edModeSel.dispatchEvent({ type: "change", target: { value: "network" } });
assert.equal(modEdEvents.at(-1).card_mode, "network");
assert.equal(modEd.shadowRoot.getElementById("ed-mod-hint").classList.contains("hidden"), false);
edModeSel.dispatchEvent({ type: "change", target: { value: "full" } });
assert.equal(modEd.shadowRoot.getElementById("ed-mod-hint").classList.contains("hidden"), true);

modEd.shadowRoot.getElementById("sec-up-network").dispatchEvent({ type: "click" });
assert.deepEqual(modEdEvents.at(-1).section_order, ["network", "resources", "bays", "stats"]);

const rowNet = modEd.shadowRoot.getElementById("sec-row-network");
const rowStats = modEd.shadowRoot.getElementById("sec-row-stats");
rowNet.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
rowStats.dispatchEvent({ type: "drop", preventDefault() {} });
assert.deepEqual(modEdEvents.at(-1).section_order, ["resources", "bays", "stats", "network"]);

const chipPower = modEd.shadowRoot.getElementById("hdr-chip-cpu_power");
const chipModel = modEd.shadowRoot.getElementById("hdr-chip-model");
chipPower.dispatchEvent({ type: "click" });
assert.deepEqual(modEdEvents.at(-1).header_items, ["model", "version", "uptime", "cpu_power"]);
chipPower.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
chipModel.dispatchEvent({ type: "drop", preventDefault() {} });
assert.deepEqual(modEdEvents.at(-1).header_items, ["cpu_power", "model", "version", "uptime"]);

const chkHdr = modEd.shadowRoot.getElementById("chk-inp-show_header");
chkHdr.checked = false;
chkHdr.dispatchEvent({ type: "change", target: chkHdr });
assert.equal(modEdEvents.at(-1).show_header, false);

// Anti-scroll-jump regression & boundary focus prevention checks
const edHtmlFull = modEd.shadowRoot.innerHTML;
assert.ok(edHtmlFull.includes("overflow-anchor: none"));
assert.ok(edHtmlFull.includes("position: relative; overflow: hidden;"));
assert.ok(edHtmlFull.includes("inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0;"));
modEd.disconnectedCallback();

const scrollEd = ZimaOSCard.getConfigElement();
const fakeScroller = { scrollHeight: 1700, clientHeight: 620, scrollTop: 320, parentElement: null };
scrollEd.getRootNode = () => ({ host: fakeScroller });
scrollEd.setConfig({ ...stubCfg, header_items: ["model", "version"] });
scrollEd.addEventListener("config-changed", () => {
  fakeScroller.scrollTop = 1100;
});
scrollEd.shadowRoot.getElementById("hdr-chip-cpu_power").dispatchEvent({ type: "click" });
assert.equal(fakeScroller.scrollTop, 320);

scrollEd.setConfig({ ...stubCfg, section_order: ["resources", "network", "bays", "stats"] });
const upNetBtn = scrollEd.shadowRoot.getElementById("sec-up-network");
const dnNetBtn = scrollEd.shadowRoot.getElementById("sec-down-network");
scrollEd.shadowRoot.activeElement = upNetBtn;
let focusOpts = null;
dnNetBtn.focus = (opts) => {
  focusOpts = opts;
};
upNetBtn.dispatchEvent({ type: "click" });
assert.equal(upNetBtn.disabled, true);
assert.deepEqual(focusOpts, { preventScroll: true });
scrollEd.disconnectedCallback();

// Full mode section ordering, tab hiding, differential setConfig, modular card isolation & all more-info targets
const modCard = document.createElement("zimaos-card");
modCard.setConfig({
  type: "custom:zimaos-card",
  show_header: false,
  layout: "stacked",
  section_order: ["bays", "stats", "network", "resources"],
  show_apps: false,
  show_storage_tab: true,
  show_system: false,
});
modCard.hass = v24Hass;
const msr = modCard.shadowRoot;
assert.ok(msr.innerHTML.includes("overflow-anchor: none"));
assert.equal(msr.getElementById("sec-header").classList.contains("hidden"), true);
assert.equal(msr.getElementById("tab-apps").classList.contains("hidden"), true);
assert.equal(msr.getElementById("tab-system").classList.contains("hidden"), true);
assert.equal(msr.getElementById("tab-storage").classList.contains("hidden"), false);
assert.equal(msr.getElementById("sec-bays").style.getPropertyValue("order"), "0");
assert.equal(msr.getElementById("sec-stats").style.getPropertyValue("order"), "1");
assert.equal(msr.getElementById("sec-network-wrap").style.getPropertyValue("order"), "2");
assert.equal(msr.getElementById("sec-resources").style.getPropertyValue("order"), "3");
assert.equal(msr.getElementById("sec-bays").classList.contains("no-top-gap"), true);

// Clickable more-info assertions in Resources, Network, Bays, Storage, System, and App detail
assert.ok(msr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_cpu"'));
assert.ok(msr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_cpu_power"'));
assert.ok(msr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_mem"'));
assert.ok(msr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_storage"'));
assert.ok(msr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.z_uptime"'));
assert.equal(msr.getElementById("net-iface-meta").dataset.action, "more-info");
assert.equal(msr.getElementById("net-iface-meta").dataset.entity, "sensor.z_down");
assert.ok(msr.getElementById("sec-network").innerHTML.includes('data-action="more-info" data-entity="sensor.z_down"'));
assert.ok(msr.getElementById("sec-network").innerHTML.includes('data-action="more-info" data-entity="sensor.z_up"'));
assert.ok(msr.getElementById("sec-bays").innerHTML.includes('data-action="more-info" data-entity="binary_sensor.z_st_prob"'));
assert.ok(msr.getElementById("sec-storage").innerHTML.includes('data-action="more-info" data-entity="sensor.z_vol_data"'));
assert.ok(msr.getElementById("sec-storage").innerHTML.includes('data-action="more-info" data-entity="sensor.z_disk_sda"'));
assert.ok(msr.getElementById("sec-storage").innerHTML.includes('data-action="more-info" data-entity="sensor.z_raid_md0"'));
assert.ok(msr.getElementById("sec-system").innerHTML.includes('data-action="copy-text" data-value="ZimaNAS"'));
assert.ok(msr.getElementById("sec-system").innerHTML.includes('data-action="more-info" data-entity="sensor.z_gpu"'));
assert.ok(msr.getElementById("sec-system").innerHTML.includes('data-action="more-info" data-entity="sensor.z_ups_bat"'));
assert.ok(msr.getElementById("sec-system").innerHTML.includes('data-action="more-info" data-entity="sensor.z_vms"'));

// Differential setConfig skips rewriting unchanged bays section and toggles show_apps cleanly
const baysEl = msr.getElementById("sec-bays");
const origBaysHtml = baysEl.innerHTML;
let baysWrites = 0;
Object.defineProperty(baysEl, "innerHTML", {
  configurable: true,
  get: () => origBaysHtml,
  set: () => {
    baysWrites += 1;
  },
});
modCard.setConfig({
  type: "custom:zimaos-card",
  show_header: false,
  layout: "stacked",
  section_order: ["bays", "stats", "network", "resources"],
  show_apps: false,
  show_storage_tab: true,
  show_system: false,
});
assert.equal(baysWrites, 0);
assert.ok(msr.getElementById("sec-apps").innerHTML.includes("hidden in card configuration"));
modCard.setConfig({
  type: "custom:zimaos-card",
  show_header: false,
  layout: "stacked",
  section_order: ["bays", "stats", "network", "resources"],
  show_apps: true,
  show_storage_tab: true,
  show_system: false,
});
assert.ok(msr.getElementById("sec-apps").innerHTML.includes("Immich"));
delete baysEl.innerHTML;

modCard._handleClick({ target: { closest: () => ({ dataset: { action: "expand-app", appId: "plex" } }) } });
assert.ok(msr.getElementById("sec-apps").innerHTML.includes('data-action="more-info" data-entity="update.z_app_plex"'));

// Every standalone modular mode sizing, isolation, and click behavior
const modularExpectations = [
  ["header", 2, { columns: 12, min_columns: 6, rows: 2, min_rows: 2 }, "sec-header"],
  ["resources", 4, { columns: 6, min_columns: 4, rows: 4, min_rows: 3 }, "sec-resources"],
  ["network", 4, { columns: 6, min_columns: 4, rows: 4, min_rows: 3 }, "sec-network-wrap"],
  ["bays", 3, { columns: 6, min_columns: 4, rows: 3, min_rows: 2 }, "sec-bays"],
  ["stats", 2, { columns: 6, min_columns: 4, rows: 2, min_rows: 1 }, "sec-stats"],
  ["apps", 5, { columns: 12, min_columns: 6, rows: 5, min_rows: 3 }, "tab-apps"],
  ["storage", 5, { columns: 12, min_columns: 6, rows: 5, min_rows: 3 }, "tab-storage"],
  ["system", 5, { columns: 12, min_columns: 6, rows: 5, min_rows: 3 }, "tab-system"],
];
for (const [modeName, expSize, expGrid, expectedDomId] of modularExpectations) {
  modCard.setConfig({
    type: "custom:zimaos-card",
    card_mode: modeName,
    header_items: ["apps", "cpu_power"],
    show_network: false,
    show_apps: false,
  });
  modCard.hass = v24Hass;
  assert.equal(msr.getElementById("card-root").classList.contains("is-modular"), true);
  assert.equal(msr.getElementById("tab-bar").classList.contains("hidden"), true);
  assert.equal(modCard.getCardSize(), expSize, `Card size mismatch for ${modeName}`);
  assert.deepEqual(modCard.getGridOptions(), expGrid, `Grid options mismatch for ${modeName}`);
  assert.equal(msr.getElementById(expectedDomId).classList.contains("hidden"), false, `${expectedDomId} should be visible in ${modeName}`);
}

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "stats" });
modCard.hass = v24Hass;
assert.ok(msr.getElementById("sec-stats").innerHTML.includes('data-action="more-info" data-entity="sensor.z_apps"'));
assert.ok(msr.getElementById("sec-stats").innerHTML.includes('data-action="more-info" data-entity="sensor.z_apps_up"'));
assert.ok(msr.getElementById("sec-stats").innerHTML.includes('data-action="more-info" data-entity="sensor.z_storage"'));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "header", header_items: ["apps", "cpu_power"] });
modCard.hass = v24Hass;
assert.ok(msr.getElementById("sec-header").innerHTML.includes('data-action="more-info" data-entity="sensor.z_apps"'));
assert.ok(msr.getElementById("sec-header").innerHTML.includes('data-action="more-info" data-entity="sensor.z_cpu_power"'));

// v2.5.0 & v2.5.1: Per-chip customization across Header (18 chips), CPU Gauge (4 chips), Resource Chips (16 chips + modular chips card), and Stat Tiles (6 tiles)
assert.deepEqual(stubCfg.cpu_items, ["cores", "temp", "power"]);
assert.deepEqual(stubCfg.resource_chips, ["disk_temp", "gpu", "ups", "vms"]);
assert.deepEqual(stubCfg.stat_items, ["apps", "app_updates", "pools", "raid_usb"]);

// 4 new header chips (storage_free, gpu, ups, vms)
modCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "header",
  header_items: ["storage_free", "gpu", "ups", "vms"],
  language: "id",
});
modCard.hass = v24Hass;
const newHdrHtml = msr.getElementById("sec-header").innerHTML;
assert.ok(newHdrHtml.includes("Bebas 2.15 TB"));
assert.ok(newHdrHtml.includes("GPU 12%"));
assert.ok(newHdrHtml.includes("UPS 100%"));
assert.ok(newHdrHtml.includes("VM 1"));
assert.ok(newHdrHtml.includes('data-action="more-info" data-entity="sensor.z_storage"'));
assert.ok(newHdrHtml.includes('data-action="more-info" data-entity="sensor.z_gpu"'));
assert.ok(newHdrHtml.includes('data-action="more-info" data-entity="sensor.z_ups_bat"'));
assert.ok(newHdrHtml.includes('data-action="more-info" data-entity="sensor.z_vms"'));

// Custom subset & order of resource_chips inside Resources card, empty resource_chips, and standalone card_mode: "chips"
modCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "resources",
  resource_chips: ["cpu_power", "storage_free", "ip"],
  language: "id",
});
modCard.hass = v24Hass;
const customResHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(customResHtml.includes("CPU: 11.8W"));
assert.ok(customResHtml.includes("Bebas: 2.15 TB"));
assert.ok(customResHtml.includes('data-action="copy-text" data-value="192.168.1.100"'));
assert.ok(!customResHtml.includes("CPU: 46°C"));
assert.ok(!customResHtml.includes("Disk Maks: 42°C"));
assert.ok(customResHtml.indexOf("CPU: 11.8W") < customResHtml.indexOf("Bebas: 2.15 TB"));
assert.ok(customResHtml.indexOf("Bebas: 2.15 TB") < customResHtml.indexOf("192.168.1.100"));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", resource_chips: [] });
modCard.hass = v24Hass;
assert.ok(!msr.getElementById("sec-resources").innerHTML.includes("hw-chips"));

modCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "chips",
  resource_chips: [
    "cpu_temp", "cpu_power", "disk_temp", "gpu", "ups", "vms",
    "cpu", "memory", "storage", "storage_free", "traffic", "uptime",
    "apps", "smb", "usb", "ip",
  ],
  language: "id",
});
modCard.hass = v24Hass;
assert.equal(modCard.getCardSize(), 1);
assert.deepEqual(modCard.getGridOptions(), { columns: 6, min_columns: 3, rows: 1, min_rows: 1 });
assert.equal(msr.getElementById("tab-chips").classList.contains("hidden"), false);
assert.equal(msr.getElementById("tab-overview").classList.contains("hidden"), true);
const allChipsHtml = msr.getElementById("sec-chips").innerHTML;
assert.ok(allChipsHtml.includes("hw-chips standalone"));
for (const expectedChip of [
  "CPU: 46°C", "CPU: 11.8W", "Disk Maks: 42°C", "GPU: 12%", "UPS: 100%", "VM Aktif: 1",
  "CPU: 28%", "RAM: 52%", "Storage: 45%", "Bebas: 2.15 TB", "↓85.2 ↑14.6 Mb/s",
  "Uptime: 2j 0m", "Apps: 1/2", "SMB:", "USB: 0 Drive", "192.168.1.100",
]) {
  assert.ok(allChipsHtml.includes(expectedChip), `Missing modular chip: ${expectedChip}`);
}
modCard.setConfig({ type: "custom:zimaos-card", card_mode: "chips", resource_chips: [] });
modCard.hass = v24Hass;
assert.ok(msr.getElementById("sec-chips").innerHTML.includes("empty-msg"));

// Custom stat_items subset, explicit raid + usb separation, and empty state in full vs modular stats
modCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "full",
  stat_items: ["apps", "usb"],
  language: "id",
});
modCard.hass = v24Hass;
const customStatHtml = msr.getElementById("sec-stats").innerHTML;
assert.ok(customStatHtml.includes("--stat-cols:2"));
assert.ok(customStatHtml.includes("Aplikasi Aktif"));
assert.ok(customStatHtml.includes("Drive USB"));
assert.ok(!customStatHtml.includes("Volume Pool"));

modCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "stats",
  stat_items: ["raid", "usb"],
  language: "id",
});
modCard.hass = v24Hass;
const sepStatHtml = msr.getElementById("sec-stats").innerHTML;
assert.ok(sepStatHtml.includes("RAID Array"));
assert.ok(sepStatHtml.includes("Drive USB"));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "full", stat_items: [], language: "id" });
modCard.hass = v24Hass;
assert.equal(msr.getElementById("sec-stats").classList.contains("hidden"), true);
modCard.setConfig({ type: "custom:zimaos-card", card_mode: "full", stat_items: ["pools"], language: "id" });
modCard.hass = v24Hass;
assert.equal(msr.getElementById("sec-stats").classList.contains("hidden"), false);
assert.ok(msr.getElementById("sec-stats").innerHTML.includes("Volume Pool"));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "stats", stat_items: [] });
modCard.hass = v24Hass;
assert.ok(msr.getElementById("sec-stats").innerHTML.includes("empty-msg"));

// Editor v2.5.0: resource_chips & stat_items toggle, drag & drop reorder, Clear/Default buttons, EN i18n
const chipEd = ZimaOSCard.getConfigElement();
const chipEdEvents = [];
chipEd.addEventListener("config-changed", (ev) => chipEdEvents.push(ev.detail.config));
chipEd.hass = { language: "en", devices: mockHass.devices };
chipEd.setConfig({ ...stubCfg, language: "en" });

assert.equal(chipEd.shadowRoot.getElementById("ed-lbl-res-chips").textContent, "Sensor & Hardware Chips");
assert.equal(chipEd.shadowRoot.getElementById("ed-lbl-stat-chips").textContent, "Quick Stat Tiles");
assert.equal(chipEd.shadowRoot.getElementById("res-clear").textContent, "Clear");
assert.equal(chipEd.shadowRoot.getElementById("res-reset").textContent, "Default");
assert.equal(chipEd.shadowRoot.getElementById("res-chip-lbl-storage_free").textContent, "Free Storage");
assert.equal(chipEd.shadowRoot.getElementById("ed-opt-cm-chips").textContent, "Modular: Sensor & Hardware Chips");

// Toggle & drag-and-drop reorder resource_chips
chipEd.shadowRoot.getElementById("res-chip-ip").dispatchEvent({ type: "click" });
assert.ok(chipEdEvents.at(-1).resource_chips.includes("ip"));
const resIpBtn = chipEd.shadowRoot.getElementById("res-chip-ip");
const resFirstBtn = chipEd.shadowRoot.getElementById("res-chip-disk_temp");
resIpBtn.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
resFirstBtn.dispatchEvent({ type: "drop", preventDefault() {} });
assert.equal(chipEdEvents.at(-1).resource_chips[0], "ip");

// Clear & Reset resource_chips, stat_items, and header_items
chipEd.shadowRoot.getElementById("res-clear").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).resource_chips, []);
chipEd.shadowRoot.getElementById("res-reset").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).resource_chips, ["disk_temp", "gpu", "ups", "vms"]);

chipEd.shadowRoot.getElementById("stat-chip-raid").dispatchEvent({ type: "click" });
assert.ok(chipEdEvents.at(-1).stat_items.includes("raid"));
chipEd.shadowRoot.getElementById("stat-clear").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).stat_items, []);
chipEd.shadowRoot.getElementById("stat-reset").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).stat_items, ["apps", "app_updates", "pools", "raid_usb"]);

chipEd.shadowRoot.getElementById("hdr-clear").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).header_items, []);
chipEd.shadowRoot.getElementById("hdr-reset").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).header_items, ["model", "version", "uptime"]);

// v2.5.1: Editor #ed-cpu-chips EN labels, toggle, drag & drop reorder, Clear & Default
assert.equal(chipEd.shadowRoot.getElementById("ed-lbl-cpu-chips").textContent, "CPU Gauge Chips");
assert.equal(chipEd.shadowRoot.getElementById("cpu-chip-lbl-cores").textContent, "CPU Cores");
assert.equal(chipEd.shadowRoot.getElementById("cpu-chip-lbl-freq").textContent, "CPU Frequency");
assert.equal(chipEd.shadowRoot.getElementById("cpu-clear").textContent, "Clear");
assert.equal(chipEd.shadowRoot.getElementById("cpu-reset").textContent, "Default");

chipEd.shadowRoot.getElementById("cpu-chip-freq").dispatchEvent({ type: "click" });
assert.ok(chipEdEvents.at(-1).cpu_items.includes("freq"));
const cpuFreqBtn = chipEd.shadowRoot.getElementById("cpu-chip-freq");
const cpuCoresBtn = chipEd.shadowRoot.getElementById("cpu-chip-cores");
cpuFreqBtn.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
cpuCoresBtn.dispatchEvent({ type: "drop", preventDefault() {} });
assert.equal(chipEdEvents.at(-1).cpu_items[0], "freq");

chipEd.shadowRoot.getElementById("cpu-clear").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).cpu_items, []);
chipEd.shadowRoot.getElementById("cpu-reset").dispatchEvent({ type: "click" });
assert.deepEqual(chipEdEvents.at(-1).cpu_items, ["cores", "temp", "power"]);
chipEd.disconnectedCallback();

// v2.5.1: Unified CPU temperature & power inside .bento-hero-cpu, thermal tones, fingerprint updates & cpu_items ordering
modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", language: "id" });
modCard.hass = v24Hass;
const unifiedResHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(unifiedResHtml.includes("cpu-core-pill"));
assert.ok(unifiedResHtml.includes("8 Core"));
assert.ok(unifiedResHtml.includes("cpu-telemetry-row"));
assert.ok(unifiedResHtml.includes('data-entity="sensor.z_cpu_temp"'));
assert.ok(unifiedResHtml.includes("46°C"));
assert.ok(unifiedResHtml.includes('data-entity="sensor.z_cpu_power"'));
assert.ok(unifiedResHtml.includes("11.8W"));
assert.ok(!unifiedResHtml.includes("CPU: 46°C"));
assert.ok(!unifiedResHtml.includes("CPU: 11.8W"));
assert.ok(unifiedResHtml.includes("Disk Maks: 42°C"));

// Thermal tone checks + live fingerprint updates with empty resource_chips
modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", resource_chips: [], language: "id" });
modCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_cpu_temp": { ...v24Hass.states["sensor.z_cpu_temp"], state: "72" },
  },
};
const warnResHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(warnResHtml.includes("cpu-meta-pill warn"));
assert.ok(warnResHtml.includes("72°C"));

modCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_cpu_temp": { ...v24Hass.states["sensor.z_cpu_temp"], state: "84" },
    "sensor.z_cpu_power": { ...v24Hass.states["sensor.z_cpu_power"], state: "19.4" },
  },
};
const badResHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(badResHtml.includes("cpu-meta-pill bad"));
assert.ok(badResHtml.includes("84°C"));
assert.ok(badResHtml.includes("19.4W"));

// Custom cpu_items ordering & empty state
modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", cpu_items: ["power", "freq", "temp"], language: "id" });
modCard.hass = v24Hass;
const customCpuHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(!customCpuHtml.includes("cpu-core-pill"));
assert.ok(customCpuHtml.includes("4.40 GHz"));
assert.ok(customCpuHtml.indexOf("11.8W") < customCpuHtml.indexOf("4.40 GHz"));
assert.ok(customCpuHtml.indexOf("4.40 GHz") < customCpuHtml.indexOf("46°C"));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", cpu_items: ["temp", "power", "cores"], language: "id" });
modCard.hass = v24Hass;
const reversedCpuHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(reversedCpuHtml.indexOf("cpu-telemetry-row") < reversedCpuHtml.indexOf("cpu-core-pill"));

modCard.setConfig({ type: "custom:zimaos-card", card_mode: "resources", cpu_items: [], language: "id" });
modCard.hass = v24Hass;
const emptyCpuHtml = msr.getElementById("sec-resources").innerHTML;
assert.ok(!emptyCpuHtml.includes("cpu-core-pill"));
assert.ok(!emptyCpuHtml.includes("cpu-telemetry-row"));

// v2.5.3: Default Mb/s unit, speed_unit variants (MBps/mbit/auto), _toMbps normalization, Peak label, preview reset & Editor #ed-speed-unit
assert.equal(stubCfg.speed_unit, "mbps");

const flowCard = document.createElement("zimaos-card");
flowCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "network",
  network_style: "rail",
  language: "id",
});
flowCard.hass = null; // trigger PREVIEW_STATES (112.40 Mb/s, peak 112.4)
const fsr = flowCard.shadowRoot;
const flowMidPill = { textContent: "" };
fsr.getElementById("net-bridge-slot").querySelector = (sel) => (sel === ".mid-pill-val" ? flowMidPill : null);
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("112.40"));
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("Mb/s"));
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("Peak 112"));
assert.ok(!fsr.getElementById("sec-network").innerHTML.includes("Maks"));

// Transition from preview -> live resets preview peak cleanly (_hadPreviewTraffic)
flowCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_down": { entity_id: "sensor.z_down", state: "5.0", last_updated: "l1", attributes: { entity_role: "net_download", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "2.0", last_updated: "l1", attributes: { entity_role: "net_upload", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
  },
};
assert.equal(flowCard._peakDown, 5);
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("Peak 5.0"));
assert.ok(!fsr.getElementById("sec-network").innerHTML.includes("Peak 112"));

// Live 3-digit peak formatting (>= 100 drops decimals) & rail bridge pill unit
flowCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_down": { entity_id: "sensor.z_down", state: "420.5", last_updated: "l2", attributes: { entity_role: "net_download", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "148.4", last_updated: "l2", attributes: { entity_role: "net_upload", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
  },
};
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("Peak 421"));
assert.ok(fsr.getElementById("sec-network").innerHTML.includes("Peak 148"));
assert.ok(flowMidPill.textContent.includes("Mb/s"));

// speed_unit: MBps converts Mbit/s / 8 -> MB/s (on a clean card using 85.2 / 14.6)
const unitCard = document.createElement("zimaos-card");
const usr = unitCard.shadowRoot;
unitCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "network",
  network_style: "rail",
  speed_unit: "MBps",
  language: "id",
});
const unitMidPill = { textContent: "" };
usr.getElementById("net-bridge-slot").querySelector = (sel) => (sel === ".mid-pill-val" ? unitMidPill : null);
unitCard.hass = v24Hass;
assert.ok(usr.getElementById("sec-network").innerHTML.includes("10.65"));
assert.ok(usr.getElementById("sec-network").innerHTML.includes("MB/s"));
assert.ok(unitMidPill.textContent.includes("MB/s"));

// speed_unit: mbit displays Mbit/s
unitCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "header",
  header_items: ["traffic"],
  speed_unit: "mbit",
  language: "id",
});
unitCard.hass = v24Hass;
assert.ok(usr.getElementById("sec-header").innerHTML.includes("14.6 Mbit/s"));
unitCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "network",
  speed_unit: "mbit",
  language: "id",
});
unitCard.hass = v24Hass;
assert.ok(usr.getElementById("sec-network").innerHTML.includes("Mbit/s"));

// speed_unit: auto formats sub-1 Mb/s into Kb/s & keeps >=1 Mb/s as Mb/s (on fresh card)
const autoCard = document.createElement("zimaos-card");
const asr = autoCard.shadowRoot;
autoCard.setConfig({
  type: "custom:zimaos-card",
  card_mode: "network",
  speed_unit: "auto",
  language: "id",
});
autoCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_down": { entity_id: "sensor.z_down", state: "0.45", last_updated: "a1", attributes: { entity_role: "net_download", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "14.6", last_updated: "a1", attributes: { entity_role: "net_upload", unit_of_measurement: "Mbit/s", interfaces: ["enp2s0"] } },
  },
};
const autoNetHtml = asr.getElementById("sec-network").innerHTML;
assert.ok(autoNetHtml.includes("450"));
assert.ok(autoNetHtml.includes("Kb/s"));
assert.ok(autoNetHtml.includes("Peak 450 Kb/s"));
assert.ok(autoNetHtml.includes("14.60"));
assert.ok(autoNetHtml.includes("Mb/s"));

// _toMbps unit_of_measurement normalization: MB/s and kbit/s
const normCard = document.createElement("zimaos-card");
const nsr = normCard.shadowRoot;
normCard.setConfig({ type: "custom:zimaos-card", card_mode: "network", speed_unit: "mbps", language: "id" });
normCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_down": { entity_id: "sensor.z_down", state: "10", last_updated: "n1", attributes: { entity_role: "net_download", unit_of_measurement: "MB/s", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "500", last_updated: "n1", attributes: { entity_role: "net_upload", unit_of_measurement: "kbit/s", interfaces: ["enp2s0"] } },
  },
};
assert.ok(nsr.getElementById("sec-network").innerHTML.includes("80.00"));
assert.ok(nsr.getElementById("sec-network").innerHTML.includes("0.50"));
normCard.hass = {
  ...v24Hass,
  states: {
    ...v24Hass.states,
    "sensor.z_down": { entity_id: "sensor.z_down", state: "25.5", last_updated: "n2", attributes: { entity_role: "net_download", unit_of_measurement: "Mb/s", interfaces: ["enp2s0"] } },
    "sensor.z_up": { entity_id: "sensor.z_up", state: "12.0", last_updated: "n2", attributes: { entity_role: "net_upload", unit_of_measurement: "Mb/s", interfaces: ["enp2s0"] } },
  },
};
assert.ok(nsr.getElementById("sec-network").innerHTML.includes("25.50"));
assert.ok(nsr.getElementById("sec-network").innerHTML.includes("Mb/s"));

// Visual Editor #ed-speed-unit ID & EN labels + change event
const suEd = ZimaOSCard.getConfigElement();
const suEvents = [];
suEd.addEventListener("config-changed", (ev) => suEvents.push(ev.detail.config));
suEd.hass = { language: "id", devices: mockHass.devices };
suEd.setConfig({ ...stubCfg, language: "id" });
assert.equal(suEd.shadowRoot.getElementById("ed-lbl-speed-unit").textContent, "Satuan Kecepatan");
assert.equal(suEd.shadowRoot.getElementById("ed-opt-su-mbit").textContent, "Mbit/s (Standar HA)");
suEd.shadowRoot.getElementById("ed-speed-unit").dispatchEvent({ type: "change", target: { value: "MBps" } });
assert.equal(suEvents.at(-1).speed_unit, "MBps");
suEd.hass = { language: "en", devices: mockHass.devices };
suEd.setConfig({ ...stubCfg, language: "en" });
assert.equal(suEd.shadowRoot.getElementById("ed-lbl-speed-unit").textContent, "Speed Unit");
assert.equal(suEd.shadowRoot.getElementById("ed-opt-su-mbit").textContent, "Mbit/s (HA Standard)");

suEd.disconnectedCallback();
normCard.disconnectedCallback();
autoCard.disconnectedCallback();
unitCard.disconnectedCallback();
flowCard.disconnectedCallback();

// v2.6.0: Wake-on-LAN offline Hero CTA, SSH switch, SSH command copy, Web Terminal & ssh chip
const v26CardSrc = fs.readFileSync(path.resolve("custom_components/zimaos/frontend/zimaos-card.js"), "utf8");
assert.ok(v26CardSrc.includes('const CARD_VERSION = "2.6.0";'));
const v26Calls = [];
const v26Hass = {
  language: "id",
  themes: { darkMode: true },
  devices: mockHass.devices,
  entities: {
    ...mockHass.entities,
    "switch.z_ssh": { entity_id: "switch.z_ssh", platform: "zimaos", device_id: "dev1" },
    "button.z_wake": { entity_id: "button.z_wake", platform: "zimaos", device_id: "dev1" },
  },
  states: {
    ...mockHass.states,
    "sensor.z_info": {
      entity_id: "sensor.z_info",
      state: "ZimaCube Pro",
      attributes: {
        ...mockHass.states["sensor.z_info"].attributes,
        base_url: "http://192.168.1.100:80",
        ssh_enabled: true,
        ssh_host: "192.168.1.100",
        ssh_port: 22,
        ssh_command: "ssh admin@192.168.1.100",
        web_terminal_url: "http://192.168.1.100:7681",
        wol_configured: true,
        wol_mac_source: "auto_detected",
        wol_interface: "enp2s0",
      },
    },
    "switch.z_ssh": {
      entity_id: "switch.z_ssh",
      state: "on",
      attributes: {
        entity_role: "ssh_access",
        ssh_port: 22,
        ssh_host: "192.168.1.100",
        ssh_command: "ssh admin@192.168.1.100",
        web_terminal_url: "http://192.168.1.100:7681",
      },
    },
    "button.z_wake": {
      entity_id: "button.z_wake",
      state: "unknown",
      attributes: {
        entity_role: "wake",
        wol_configured: true,
        mac_source: "auto_detected",
        interface: "enp2s0",
      },
    },
  },
  callService: (d, s, p) => v26Calls.push({ d, s, p }),
};

const sys26 = document.createElement("zimaos-card");
const s26r = sys26.shadowRoot;
sys26.setConfig({
  type: "custom:zimaos-card",
  default_tab: "system",
  header_items: ["model", "ssh"],
  resource_chips: ["disk_temp", "ssh"],
  language: "id",
});
sys26.hass = v26Hass;
const sys26Html = s26r.getElementById("sec-system").innerHTML;
assert.ok(sys26Html.includes("Akses Jarak Jauh (SSH &amp; WoL)"));
assert.ok(sys26Html.includes("ssh admin@192.168.1.100"));
assert.ok(sys26Html.includes("http://192.168.1.100:7681"));
assert.ok(sys26Html.includes("MAC terdeteksi otomatis"));
assert.ok(s26r.getElementById("sec-header").innerHTML.includes("SSH ON"));
assert.ok(s26r.getElementById("sec-resources").innerHTML.includes("SSH: ON"));

// Toggle SSH switch optimistically
sys26._handleClick({
  target: {
    closest: (sel) => (sel === "[data-action]" ? { dataset: { action: "toggle-switch", entity: "switch.z_ssh" } } : null),
  },
});
assert.equal(v26Calls.at(-1).d, "switch");
assert.equal(v26Calls.at(-1).s, "toggle");
assert.equal(v26Calls.at(-1).p.entity_id, "switch.z_ssh");
assert.ok(s26r.getElementById("sec-toast").innerHTML.includes("Menonaktifkan akses SSH"));
assert.ok(s26r.getElementById("sec-header").innerHTML.includes("SSH OFF"));

// Copy SSH command triggers toast
sys26._handleClick({
  target: {
    closest: (sel) => (sel === "[data-action]" ? { dataset: { action: "copy-text", value: "ssh admin@192.168.1.100", label: "SSH" } } : null),
  },
});
assert.ok(s26r.getElementById("sec-toast").innerHTML.includes("disalin ke clipboard"));

// Offline Hero banner shows Wake-on-LAN CTA button
const offHass = {
  ...v26Hass,
  states: {
    ...v26Hass.states,
    "binary_sensor.z_online": { entity_id: "binary_sensor.z_online", state: "off", attributes: { entity_role: "system_online" } },
  },
};
sys26.hass = offHass;
const offHdrHtml = s26r.getElementById("sec-header").innerHTML;
assert.ok(offHdrHtml.includes("hero-wol-banner"));
assert.ok(offHdrHtml.includes("Nyalakan NAS (Wake-on-LAN)"));
sys26._handleClick({
  target: {
    closest: (sel) => (sel === "[data-action]" ? { dataset: { action: "wake" } } : null),
  },
});
assert.equal(v26Calls.at(-1).d, "button");
assert.equal(v26Calls.at(-1).s, "press");
assert.equal(v26Calls.at(-1).p.entity_id, "button.z_wake");

// Offline Hero hides WoL banner when wake button is unavailable
sys26.hass = {
  ...offHass,
  states: {
    ...offHass.states,
    "button.z_wake": { entity_id: "button.z_wake", state: "unavailable", attributes: { entity_role: "wake", wol_configured: false } },
  },
};
assert.ok(!s26r.getElementById("sec-header").innerHTML.includes("hero-wol-banner"));

sys26.disconnectedCallback();
modCard.disconnectedCallback();
card.disconnectedCallback();
console.log("ALL ZIMAOS CARD JS TESTS PASSED");
