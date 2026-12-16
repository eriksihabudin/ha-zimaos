import assert from "node:assert/strict";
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
        const el = new FakeElement("input");
        el.dataset.key = m[1];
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
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("CPU: 11.8W"));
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
assert.strictEqual(ed2.shadowRoot.getElementById("ed-title"), ed2Title);
assert.equal(ed2Title.value, "Home NAS");
ed2.disconnectedCallback();

card.disconnectedCallback();
console.log("ALL ZIMAOS CARD JS TESTS PASSED");
