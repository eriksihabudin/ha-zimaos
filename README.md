<p align="center">
  <img src="custom_components/zimaos/brand/icon.png" alt="ZimaOS Material Design 3 Expressive App Icon" width="112" />
</p>

# ZimaOS untuk Home Assistant

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![Version](https://img.shields.io/badge/Version-2.6.0-2ea44f.svg?style=for-the-badge)](https://github.com/eriksihabudin/ha-zimaos)
[![CI & HACS Validation](https://github.com/eriksihabudin/ha-zimaos/actions/workflows/ci.yml/badge.svg?style=for-the-badge)](https://github.com/eriksihabudin/ha-zimaos/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

Integrasi **100% lokal** (*local polling*) untuk NAS **ZimaOS** (ZimaCube, ZimaBoard, ZimaBlade, maupun server x86_64/ARM berbasis ZimaOS/CasaOS) ke Home Assistant melalui REST API lokal (`/v1` & `/v2`).

> Dibangun khusus untuk **Home Assistant** & **HACS**: pemantauan CPU, daya RAPL (`W`), RAM, suhu, storage pool, disk S.M.A.R.T., RAID, traffic jaringan real-time, kontrol & entitas `update` native untuk OS dan aplikasi Docker Compose, Wake-on-LAN, pemantauan GPU/UPS/VM/SMB (bila tersedia), serta **Custom Dashboard Card interaktif bawaan (`zimaos-card`)**.

---

## 📸 Tampilan Custom Card (`zimaos-card`)

<p align="center">
  <img src="docs/images/card-overview.png" alt="ZimaOS Command Center Card - Ringkasan, Traffic Live, dan Drive Bay Inspector (Dark Mode)" width="460" />
</p>

| Tab Aplikasi (Docker Control & Update) | Tab Storage (Pool, RAID & S.M.A.R.T.) |
| :---: | :---: |
| <img src="docs/images/card-apps.png" alt="Tab Aplikasi Docker ZimaOS" width="420" /> | <img src="docs/images/card-storage.png" alt="Tab Storage Pool, RAID, dan S.M.A.R.T. ZimaOS" width="420" /> |

| Tab Sistem (Host, GPU, UPS, VM & Layanan) | Light Mode & Visual Card Editor |
| :---: | :---: |
| <img src="docs/images/card-system.png" alt="Tab Sistem ZimaOS" width="420" /> | <img src="docs/images/card-light-editor.png" alt="Light Mode dan Visual Editor ZimaOS Card" width="480" /> |

---

## 🔒 Privasi & Autentikasi Lokal

- Semua komunikasi berjalan langsung di jaringan LAN antara Home Assistant dan IP lokal NAS ZimaOS Anda — tidak ada data yang dikirim ke cloud eksternal.
- Autentikasi menggunakan session JWT lokal (`/v1/users/login` & `/v1/users/refresh`) dengan refresh otomatis sebelum token kedaluwarsa serta proteksi terhadap *rate limiter* login ZimaOS (maks 5x/menit).
- Tombol diagnostik `Debug: Deep API Probe` otomatis menyamarkan (*redact*) password, token JWT, serial number, dan MAC sensitif dengan `***REDACTED***`.

---

## 🧩 Struktur & Kategori Entitas Home Assistant (`v2.6.0`)

Entitas yang opsional (seperti suhu CPU jika hardware tidak melaporkannya, daya CPU RAPL, GPU, UPS, RAID, ZVM Virtual Machine, atau SMB) **hanya dibuat otomatis bila endpoint/hardware tersedia** agar dashboard bersih tanpa entitas `Unknown`. Bila aplikasi Docker atau disk dihapus dari ZimaOS, entitas terkait otomatis berubah menjadi `Unavailable`.

### 🎛️ Controls & Native Updates
- **Kontrol Aplikasi Docker:** `App: <Nama Aplikasi>` (`switch` Start / Stop untuk setiap aplikasi Compose / container yang terpasang; aplikasi baru terdeteksi otomatis tanpa restart HA).
- **Native Home Assistant Updates (`update`):** `System: Firmware Update` (lengkap dengan *release notes* Markdown ZimaOS di **Settings → Updates**) dan `App Update: <Nama Aplikasi>` dengan tombol **Update** 1-klik.
- **Power Sistem & Wake-on-LAN:** `System: Reboot`, `System: Shutdown`, dan `System: Wake (WoL)` (`button`, kategori Config; **selalu tersedia** dan MAC address otomatis dideteksi dari `/v2/zimaos/network/interfaces` lalu disimpan persisten agar tetap bisa membangunkan NAS saat mati — tetap mendukung override manual di Config/Options Flow).
- **Akses SSH Native:** `System: SSH Access` (`switch`, kategori Config, muncul otomatis bila ZimaOS mengekspos `/v2/zimaos/ssh` untuk menyalakan/mematikan Developer Mode SSH langsung dari Home Assistant).
- **USB Storage:** `USB: Auto-Mount` (`switch`, kategori Config, muncul bila didukung host).

### 📊 Sensors & Binary Sensors
- **Komputasi:** `CPU: Usage` (`%`), `CPU: Temperature` (`°C`, bila tersedia), `CPU: Power` (`W`, dihitung dari counter energi Intel RAPL & siap dipakai Energy Dashboard bila tersedia), `Memory: Usage` (`%`, dengan atribut `used_gb`, `total_gb`, `available_gb`), `GPU: Usage` (`%`, bila tersedia).
- **Storage & Drive:** `Storage: Usage` (`%`), `Storage: Free Space` (`GB`), `Disk: Max Temperature` (`°C`, bila tersedia), `Volume: <Nama Volume>` (`%`), `Disk: <Nama Disk>` (status kesehatan & suhu), `RAID: <Array>` (`state` & progres sinkronisasi).
- **Kesehatan & Status:** `System: Online` (`binary_sensor`), `Storage: Problem` (`binary_sensor`), `RAID: Problem` (`binary_sensor`, bila ada RAID), `UPS: Power` & `UPS: Battery` (bila UPS terhubung).
- **Jaringan:** `Network: Download` (`Mb/s`) & `Network: Upload` (`Mb/s`) dihitung dari delta counter interface fisik.
- **Aplikasi & VM:** `Apps: Running`, `Apps: Updates Available`, `VMs: Running` (bila ZVM aktif).

### 🩺 Diagnostic
- `Info: System` (model, hostname, arsitektur, OS version, kernel, daftar layanan), `Info: OS Version`, `System: Uptime`, `System: Update Available` (`binary_sensor`), `Apps: Updates Available` (`binary_sensor`), `Storage: USB Drives`, `Network: SMB Shares`, serta tombol `Debug: Refresh Data` dan `Debug: Deep API Probe`.

---

## 🚀 Cara Install via HACS

1. Buka **Home Assistant** → menu **HACS**.
2. Klik **`⋮` → Custom repositories** (atau **`Add from link`**).
3. Masukkan URL repository ini:
   ```text
   https://github.com/eriksihabudin/ha-zimaos
   ```
4. Pada **Category / Type**, pilih **`Integration`**.
5. Klik **Add** → cari **ZimaOS** → klik **Download**.
6. **Restart Home Assistant**.
7. Masuk ke **Settings → Devices & Services → Add Integration** → cari **ZimaOS**.
8. Masukkan **IP / Hostname NAS** (mis. `192.168.1.100`), **Port** (default `80`), **Username** Web UI ZimaOS, **Password**, **Verify SSL** (`false` untuk HTTP/HTTPS self-signed lokal), dan *(opsional)* **MAC Address** (jika dikosongkan, MAC NIC fisik otomatis terdeteksi untuk **Wake-on-LAN**).

> *Catatan Wake-on-LAN (Hardware)*: Agar NAS bisa menyala dari kondisi mati total (*cold shutdown*), pastikan fitur **Wake-on-LAN (WoL)** sudah diaktifkan di BIOS/UEFI motherboard dan pada NIC fisik NAS (mis. `ethtool -s <iface> wol g`).

> *Opsional (Instalasi Manual)*: Anda juga dapat menyalin folder `custom_components/zimaos` langsung ke `<config>/custom_components/zimaos` pada Home Assistant lalu restart HA.

---

## 🎨 Custom Dashboard Card Bawaan (`zimaos-card`)

Integrasi ini otomatis mendaftarkan Lovelace Custom Card interaktif & **Visual Editor** penuh ke Home Assistant (mendukung Storage UI mode melalui `ResourceStorageCollection` maupun YAML mode via `add_extra_js_url`).

### Cara Memasang Card
1. Setelah install/update dan restart Home Assistant, lakukan **Hard Refresh (`Ctrl+Shift+R`)** pada browser atau bersihkan cache Companion App.
2. Buka Dashboard → **Edit Dashboard** → **+ Add Card** → cari **`ZimaOS Command Center Card`**.
3. *(Khusus mode Dashboard YAML manual strict)*: tambahkan resource `/zimaos/zimaos-card.js?v=2.6.0` dengan tipe `module`.

### Fitur Utama Card (`v2.6.0` — Zero-Config Wake-on-LAN & Native SSH Control)
- **Zero-Config Wake-on-LAN + Tombol Hero Saat Offline:** Card otomatis menampilkan status deteksi MAC NIC fisik (`auto_detected` / `configured`) di **Tab Sistem**, serta memunculkan tombol penuh **Nyalakan NAS (Wake-on-LAN)** langsung pada **Offline Hero Banner** agar NAS yang sedang mati bisa dibangunkan dalam 1 klik tanpa berpindah tab.
- **Kontrol SSH Native, Salin Perintah Cepat & Web Terminal (`:7681`):** Bagian **Akses Jarak Jauh (SSH & WoL)** di **Tab Sistem** menyediakan sakelar M3 **Akses SSH** (`switch.zimaos_system_ssh_access` / fallback `zimaos.set_ssh`), baris **Perintah SSH** monospace (`ssh <user>@<host>`) dengan tombol **Salin**, tautan **Web Terminal (ttyd)** langsung ke port `7681`, serta pilihan chip **`ssh`** yang dapat ditambahkan ke `header_items` maupun `resource_chips`.
- **Satuan Kecepatan Jaringan `Mb/s` & Pemilih `speed_unit` (`mbps`, `MBps`, `mbit`, `auto`):** Card menampilkan traffic **Download / Upload** dan chip header/resource dalam satuan `Mb/s` secara default *(atau konversi otomatis ke `MB/s` megabyte/detik, `Mbit/s` standar SI HA, atau `Auto Kb/s–Mb/s`)* — sekaligus menormalisasi unit entitas HA apa pun (`B/s`, `KB/s`, `MB/s`, `kbps`, `Mbps`) lewat `_toMbps()` dan menjaga label **Peak** tetap utuh tanpa terpotong elipsis `...` di kolom sempit.
- **Geometri Hero Header Presisi (`ha-ruijie` Parity):** Banner header mengadopsi proporsi ramping M3 Expressive (`15px` padding luar card, radius banner `24px`, `15px 16px` padding banner, judul `20px`, chip `10.5px`, dan emblem cookie `54px`) agar ringkas dan selaras di grid/column Dashboard Home Assistant.
- **Telemetry Suhu (`°C`) & Daya (`W`) Terpadu di Kotak Gauge CPU (`cpu_items`):** Informasi jumlah core, suhu CPU (`°C`, lengkap dengan indikator warna `warn`/`bad`), konsumsi daya CPU (`W`), serta frekuensi opsional (`freq`) kini menyatu langsung di dalam kotak **Gauge CPU** lengkap dengan aksi klik `hass-more-info` per metrik — sementara chip default di bawah *Sumber Daya NAS* menjadi bersih tanpa duplikasi (`disk_temp`, `gpu`, `ups`, `vms`).
- **Kustomisasi Individual Semua Chip & Stat Tile (`header_items`, `cpu_items`, `resource_chips`, `stat_items`):** Seluruh **Chip Info Header** (**18 pilihan**), **Chip Gauge CPU** (**4 pilihan:** `cores`, `temp`, `power`, `freq`), **Chip Sensor & Hardware** di bawah *Sumber Daya NAS* (**16 pilihan chip**, termasuk `cpu_temp`, `cpu_power`, `disk_temp`, `gpu`, `ups`, `vms`, `cpu`, `memory`, `storage`, `storage_free`, `traffic`, `uptime`, `apps`, `smb`, `usb`, `ip`) serta **Tile Ringkasan Stat** (`apps`, `app_updates`, `pools`, `raid_usb`, `raid`, `usb`) kini bisa diklik on/off per item, diurutkan dengan *drag & drop*, atau di-reset/dikosongkan dengan tombol **`Default`** & **`Kosongkan`**.
- **Mode Card Modular (`card_mode`) & Drag-and-Drop Dashboard HA:** Selain mode `full`, pilih bagian mana saja untuk dipasang terpisah (`header`, `resources`, `chips` khusus barisan chip sensor/hardware ringkas, `network`, `bays`, `stats`, `apps`, `storage`, `system`) dan seret bebas (*drag & drop*) ke mana saja di Grid / Sections Dashboard Home Assistant.
- **Drag & Drop Urutan Bagian & Chip Header (18 Pilihan Chip Header):** Atur urutan tampil bagian Ringkasan lewat *drag & drop* atau tombol `↑` / `↓`, pilih hingga **18 jenis chip real-time di header** (`model`, `version`, `uptime`, `ip`, `cpu`, `cpu_temp`, `cpu_power`, `memory`, `storage`, `storage_free`, `traffic`, `apps`, `disk_temp`, `gpu`, `ups`, `vms`, `arch`, `kernel`), serta kontrol elemen global dan tab (`show_header`, `show_header_status`, `show_header_icon`, `show_resources`, `show_network`, `show_storage`, `show_stats`, `show_apps`, `show_storage_tab`, `show_system`).
- **Tap Kartu Metrik, Chip, Storage & Sistem → Grafik Riwayat HA (`hass-more-info`):** Klik langsung pill status **Online/Offline**, **Banner Update**, **Gauge CPU**, **Memori**, **Storage**, seluruh chip daya/suhu/GPU/UPS/VM, kartu **Download/Upload**, badge **S.M.A.R.T.**, bar **Volume/RAID/Disk**, baris **Host/GPU/UPS/VM** di tab Sistem, serta tombol **Riwayat** di detail aplikasi untuk membuka dialog grafik riwayat bawaan Home Assistant (atau salin **IP / Kernel / Hostname** ke clipboard dengan sekali klik).
- **Visual Card Editor M3 Anti-Scroll-Jump:** Editor konfigurasi mempertahankan posisi scroll kontainer dialog lintas Shadow DOM saat Anda mengklik sakelar atau mengubah urutan bagian, tanpa membangun ulang preview card untuk seksi yang tidak berubah.
- **Dukungan Multi-Bahasa (`Indonesia` & `English` Otomatis):** Mengikuti pengaturan bahasa Home Assistant (`hass.language`) secara otomatis atau dapat dipilih lewat opsi **`language`** di Visual Editor.
- **Harmoni Tema Home Assistant & 7 Preset Warna:** Memakai hierarki netral *Surface Container* M3 (`surface-container-lowest` hingga `highest`) dengan satu keluarga aksen tonal senada agar menyatu alami di Dark Mode maupun Light Mode Home Assistant — lengkap dengan 7 pilihan **Tema Warna** (`Auto HA`, `ZimaOS Blue`, `Teal Ocean`, `Violet Indigo`, `Warm Amber`, `Rose Coral`, `Monochrome Slate`) serta **Mode Tema** (`Otomatis`, `Gelap`, `Terang`) dan token status semantik (`Success`, `Warning`, `Error`) berkontras tinggi.
- **6 Gaya Network Flow Bridge & Animasi Real-Time:** Pemilih visual `network_style` (**Fiber-Optic**, **Ethernet**, **Spectrum**, **Rail + Pill**, **Wavy M3**, atau **Sembunyikan**) serta `network_speed_mode` (**Realtime** menyesuaikan kecepatan Download/Upload Mb/s tanpa stutter lewat `playbackRate`, **Konstan**, atau **Statis**) lengkap dengan grafik sparkline.
- **Editorial Hero Banner & M3 Navigation Bar:** Kartu hero bertingkat dengan status *eyebrow pill*, emblem NAS *12-lobed scalloped cookie*, banner update *soft-burst*, serta bilah **Material 3 Navigation Bar** dengan indikator pill memantul (*spring physics*).
- **Asymmetric Compute Bento & Wavy Progress Indicators:** Tata letak bento asimetris menampilkan **Wavy Circular Progress Ring** pada CPU serta **Wavy & Flat Linear Progress** berjeda dengan *stop dot* pada Memori & Storage.
- **Shape-Shifting Drive Bays:** Visual slot drive NAS dengan *Shape Library* M3 (`clover4`, `squircle`) yang bermorfosis menjadi `cookie12` saat dipilih untuk membuka **Drive Inspector** (kapasitas, tipe interface, suhu, jam nyala & SSD wear).
- **Segmented Lists, Connected Filters & M3 Switches (`52×32px`):** Kotak pencarian pill `44px`, grup tombol filter ber-centang dinamis, **Segmented Lists** rapi khas M3 Expressive pada tab Aplikasi, Storage, dan Sistem, serta switch `@material/web` bertangani centang elastis.
- **Inline M3 Power Confirmation Sheet & Wake-on-LAN:** Tombol **Segarkan Data**, **Deep API Probe**, **Nyalakan (WoL)** *(bila MAC diisi)*, serta kontrol **Reboot / Matikan NAS** yang memunculkan lembar konfirmasi M3 bertombol **Batal** / **Konfirmasi** agar aman dari sentuhan tak sengaja.
- **Filled Material 3 Visual Card Editor:** Editor konfigurasi dengan *filled text fields / selects* (termasuk **Tema Warna**, **Mode Tema**, **Gaya Jaringan**, **Animasi Trafik**, dan **Bahasa**) serta toggle *segmented switch list* yang menjaga fokus input tetap stabil saat HA mengirim update state.

### Opsi Konfigurasi YAML Card
```yaml
type: custom:zimaos-card
title: ZimaOS NAS
card_mode: full
color_theme: auto
theme_mode: auto
network_style: fiber
network_speed_mode: realtime
speed_unit: mbps
language: auto
layout: tabbed
default_tab: overview
animations: true
show_header: true
show_header_status: true
show_header_icon: true
header_items:
  - model
  - version
  - uptime
cpu_items:
  - cores
  - temp
  - power
resource_chips:
  - disk_temp
  - gpu
  - ups
  - vms
stat_items:
  - apps
  - app_updates
  - pools
  - raid_usb
section_order:
  - resources
  - network
  - bays
  - stats
show_resources: true
show_network: true
show_storage: true
show_stats: true
show_apps: true
show_storage_tab: true
show_system: true
compact: false
max_apps: 12
```

| Opsi | Default | Deskripsi |
| :--- | :--- | :--- |
| `title` | *otomatis* | Judul header card (kosongkan untuk memakai nama perangkat NAS). |
| `device_id` | *otomatis* | ID perangkat ZimaOS di HA (opsional jika hanya ada 1 NAS). |
| `card_mode` | `full` | Mode card lengkap (`full`) atau modular per bagian (`header`, `resources`, `chips`, `network`, `bays`, `stats`, `apps`, `storage`, `system`). |
| `color_theme` | `auto` | Preset aksen warna: `auto` (ikut tema HA), `zimaos`, `teal`, `violet`, `amber`, `rose`, atau `monochrome`. |
| `theme_mode` | `auto` | Mode terang/gelap: `auto` (ikut tema HA), `dark`, atau `light`. |
| `network_style` | `fiber` | Gaya bridge trafik jaringan: `fiber`, `ethernet`, `spectrum`, `rail`, `wavy`, atau `none` (sembunyikan). |
| `network_speed_mode` | `realtime` | Kecepatan animasi trafik: `realtime` (sesuai Mb/s live), `constant`, atau `off` (statis). |
| `speed_unit` | `mbps` | Satuan tampilan traffic card: `mbps` (`Mb/s` default), `MBps` (`MB/s` = Mb/s ÷ 8), `mbit` (`Mbit/s`), atau `auto` (`Kb/s`–`Mb/s`). |
| `language` | `auto` | Bahasa card: `auto` (mengikuti bahasa HA), `id` (Indonesia), atau `en` (English). |
| `layout` | `tabbed` | `tabbed` (tab terpisah) atau `stacked` (semua panel terbuka). |
| `default_tab` | `overview` | Tab awal: `overview`, `apps`, `storage`, atau `system`. |
| `animations` | `true` | Aktifkan animasi aliran trafik jaringan, LED bay, dan transisi UI. |
| `show_header` | `true` | Tampilkan atau sembunyikan banner header NAS di mode `full`. |
| `show_header_status` | `true` | Tampilkan pill status **Online/Offline** pada header. |
| `show_header_icon` | `true` | Tampilkan emblem ikon ZimaOS pada header. |
| `header_items` | `["model", "version", "uptime"]` | Daftar & urutan chip info pada header (`model`, `version`, `uptime`, `ip`, `cpu`, `cpu_temp`, `cpu_power`, `memory`, `storage`, `storage_free`, `traffic`, `apps`, `disk_temp`, `gpu`, `ups`, `vms`, `ssh`, `arch`, `kernel`). |
| `cpu_items` | `["cores", "temp", "power"]` | Daftar & urutan chip telemetry yang menyatu di dalam kotak Gauge CPU (`cores`, `temp`, `power`, `freq`). |
| `resource_chips` | `["disk_temp", "gpu", "ups", "vms"]` | Daftar & urutan chip di Sumber Daya NAS / mode `chips` (`cpu_temp`, `cpu_power`, `disk_temp`, `gpu`, `ups`, `vms`, `ssh`, `cpu`, `memory`, `storage`, `storage_free`, `traffic`, `uptime`, `apps`, `smb`, `usb`, `ip`). |
| `stat_items` | `["apps", "app_updates", "pools", "raid_usb"]` | Daftar & urutan tile pada Ringkasan Stat (`apps`, `app_updates`, `pools`, `raid_usb`, `raid`, `usb`). |
| `section_order` | `["resources", "network", "bays", "stats"]` | Urutan bagian pada tab Ringkasan (bisa diurutkan dengan *drag & drop* di Visual Editor). |
| `show_resources` | `true` | Tampilkan gauge CPU, Memory, dan Storage. |
| `show_network` | `true` | Tampilkan grafik sparkline Download/Upload jaringan. |
| `show_storage` | `true` | Tampilkan slot drive bay interaktif & ringkasan disk di Ringkasan (`show_bays` didukung sebagai alias). |
| `show_stats` | `true` | Tampilkan tile ringkasan aplikasi aktif, update app, volume pool, dan RAID/USB. |
| `show_apps` | `true` | Tampilkan atau sembunyikan tab **Aplikasi** beserta kontrol aplikasi Docker. |
| `show_storage_tab` | `true` | Tampilkan atau sembunyikan tab **Storage** detail (Pool, RAID, S.M.A.R.T. & USB). |
| `show_system` | `true` | Tampilkan atau sembunyikan tab **Sistem** (Host, GPU, UPS, VM & kontrol daya). |
| `compact` | `false` | Mode tampilan lebih ringkas. |
| `max_apps` | `12` | Jumlah maksimum aplikasi yang ditampilkan di tab Aplikasi. |

---

## 🛠️ Layanan (Services)

| Service | Kegunaan |
| :--- | :--- |
| `zimaos.start_app` | Menyalakan aplikasi Docker Compose / container (`app_id`). |
| `zimaos.stop_app` | Menghentikan aplikasi Docker Compose / container (`app_id`). |
| `zimaos.restart_app` | Me-restart aplikasi Docker Compose / container (`app_id`). |
| `zimaos.update_app` | Menarik image terbaru dan memperbarui aplikasi Compose (`app_id`). |
| `zimaos.reboot` | Melakukan reboot NAS ZimaOS. |
| `zimaos.shutdown` | Melakukan shutdown NAS ZimaOS dengan aman. |
| `zimaos.wake` | Mengirim paket *Wake-on-LAN* untuk menyalakan NAS yang mati (otomatis memakai MAC terdeteksi/konfigurasi). |
| `zimaos.set_ssh` | Mengaktifkan (`enabled: true`) atau menonaktifkan (`enabled: false`) akses SSH Developer Mode ZimaOS. |
| `zimaos.deep_probe` | Mengecek endpoint ZimaOS v1/v2 read-only (dengan redaksi otomatis) ke Notification HA. |

---

## ⚡ Contoh Otomasi

### 1. Notifikasi Jika Suhu Disk Melebihi 55°C
```yaml
alias: "ZimaOS: Peringatan Suhu Disk Tinggi"
trigger:
  - platform: numeric_state
    entity_id: sensor.zimaos_192_168_1_100_disk_max_temperature
    above: 55
    for: "00:05:00"
action:
  - action: persistent_notification.create
    data:
      title: "Peringatan Suhu Disk ZimaOS"
      message: "Suhu tertinggi harddisk ZimaOS mencapai {{ states('sensor.zimaos_192_168_1_100_disk_max_temperature') }} °C!"
```

### 2. Notifikasi Jika RAID Degraded atau Bermasalah
```yaml
alias: "ZimaOS: Peringatan Masalah RAID / Storage"
trigger:
  - platform: state
    entity_id:
      - binary_sensor.zimaos_192_168_1_100_storage_problem
      - binary_sensor.zimaos_192_168_1_100_raid_problem
    to: "on"
action:
  - action: persistent_notification.create
    data:
      title: "Masalah Penyimpanan ZimaOS"
      message: "Terdeteksi masalah pada disk atau array RAID ZimaOS. Segera periksa dashboard ZimaOS!"
```

### 3. Hentikan Aplikasi Berat Otomatis Saat Tengah Malam
```yaml
alias: "ZimaOS: Matikan Immich/Downloader Malam Hari"
trigger:
  - platform: time
    at: "01:00:00"
action:
  - action: zimaos.stop_app
    data:
      app_id: "qbittorrent"
```

---

## 🧪 Uji Koneksi Lokal (Tanpa Dependensi Tambahan)

Skrip diagnostik mandiri tersedia di [`scripts/test_connection.py`](scripts/test_connection.py) memakai Python standard library untuk menguji login JWT ZimaOS dan memeriksa payload JSON v1/v2 secara lokal:

```bash
python3 scripts/test_connection.py --host 192.168.1.100 --username admin --password "PASSWORD_ANDA"
```

Contoh konfigurasi dashboard lengkap tersedia di [`examples/dashboard.yaml`](examples/dashboard.yaml).
