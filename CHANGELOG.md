# Changelog

Semua perubahan penting pada integrasi **ZimaOS** dan custom card **ZimaOS Command Center** didokumentasikan di berkas ini.

## v2.6.0 — Zero-Config Wake-on-LAN (Auto-MAC & Offline Hero) & Native ZimaOS SSH Control

### Pembaruan Utama (`v2.6.0`)

#### Zero-Config Wake-on-LAN (`api.py`, `coordinator.py`, `__init__.py`, `button.py`, `config_flow.py`)
- **Deteksi Otomatis MAC Address NIC Fisik (`/v2/zimaos/network/interfaces`):** Menambahkan `get_network_interfaces()` dan helper `extract_primary_mac()` yang memilih NIC fisik paling sesuai (memprioritaskan IP host yang dikonfigurasi, mengabaikan `lo`, `docker*`, `veth*`, `zt*`/remote virtual, multicast, dan MAC nol).
- **Persistensi MAC Tanpa Loop Reload:** `CONF_DETECTED_MAC` otomatis disimpan ke `entry.data` saat setup / `async_setup_entry` (sebelum listener reload didaftarkan) sehingga Wake-on-LAN tetap berfungsi bahkan setelah Home Assistant restart saat NAS dalam kondisi mati. Override manual melalui `mac_address` tetap diprioritaskan.
- **Entitas `System: Wake (WoL)` Selalu Hadir:** `ZimaOSWakeButton` kini selalu didaftarkan dan otomatis aktif begitu MAC terdeteksi atau diisi manual, lengkap dengan atribut `wol_configured`, `mac_source` (`configured`/`auto_detected`/`none`), `interface`, dan `broadcast_address`.

#### Native ZimaOS SSH Control & Diagnostik (`api.py`, `coordinator.py`, `switch.py`, `__init__.py`, `services.yaml`, `diagnostics.py`)
- **API SSH Resmi ZimaOS (`/v2/zimaos/ssh`):** Menambahkan `get_ssh_status()` dan `set_ssh_status(enabled)` (`PUT /v2/zimaos/ssh?status=enable|disable` dengan fallback JSON body pada HTTP `400`/`422`), plus normalisasi status lintas format string/bool/int/dict (`normalize_ssh_status()`).
- **Switch `System: SSH Access` & Service `zimaos.set_ssh`:** Entitas dinamis `ZimaOSSshSwitch` (`EntityCategory.CONFIG`) otomatis muncul bila endpoint SSH didukung host, beserta service `zimaos.set_ssh` (`enabled: bool`).
- **Redaksi Privasi Diperluas:** Menambahkan `/v2/zimaos/network/interfaces` dan `/v2/zimaos/ssh` ke `deep_probe()` serta menyamarkan `mac_address`, `detected_mac` (di `entry` & `options`), `ssh_user`, dan `ssh_command` di `api.py` & `diagnostics.py`.

#### Custom Card: Remote Access (SSH & WoL), Offline Hero CTA & Chip `ssh` (`zimaos-card.js`)
- **Tombol Wake-on-LAN di Offline Hero Banner:** Saat NAS offline dan WoL siap, `.hero-wol-banner` (**Nyalakan NAS (Wake-on-LAN)**) langsung tampil penuh di dalam kartu hero.
- **Bagian Akses Jarak Jauh (SSH & WoL) di Tab Sistem:** Menampilkan switch M3 **Akses SSH** (optimistic UI + toast), perintah SSH monospace (`ssh <user>@<host>`) dengan tombol **Salin**, tautan **Web Terminal (ttyd)** (`http://<host>:7681`), serta status & tombol **Nyalakan** Wake-on-LAN.
- **Chip `ssh` Opsional:** Tersedia pada daftar `header_items` dan `resource_chips` di Visual Card Editor (`Indonesia` & `English`).

#### Dokumentasi, Versi, Screenshot & Pengujian (`2.6.0`)
- Memperbarui versi ke `2.6.0` ([`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`zimaos-card.js`](custom_components/zimaos/frontend/zimaos-card.js)), terjemahan `strings.json` / `en.json` / `id.json`, [`README.md`](README.md), screenshot [`card-system.png`](docs/images/card-system.png) & [`card-light-editor.png`](docs/images/card-light-editor.png), serta pengujian unit Python & JS baru di [`tests/test_api.py`](tests/test_api.py), [`tests/test_coordinator.py`](tests/test_coordinator.py), [`tests/test_entities.py`](tests/test_entities.py), dan [`tests/test_card_js.mjs`](tests/test_card_js.mjs).

## v2.5.4 — Satuan `Mb/s` Native pada Entitas Network: Download & Upload Home Assistant

### Pembaruan Utama (`v2.5.4`)

#### Konsistensi Satuan `Mb/s` di Dialog Detail & Grafik Home Assistant (`sensor.py`)
- **Native Unit `Mb/s` pada Entitas Jaringan:** Mengubah `Network: Download` (`ZimaOSNetDownloadSensor`) dan `Network: Upload` (`ZimaOSNetUploadSensor`) agar langsung menggunakan `_attr_native_unit_of_measurement = "Mb/s"`, `_attr_state_class = SensorStateClass.MEASUREMENT`, dan `_attr_suggested_display_precision = 2` (tanpa `_attr_device_class = SensorDeviceClass.DATA_RATE` yang memaksa label `"Mbit/s"`). Kini dialog **More-Info**, grafik riwayat, serta statistik MIN / MAX / AVERAGE di Home Assistant tampil seragam dalam **`Mb/s`** sama dengan tampilan Custom Card.

#### Dokumentasi, Versi & Uji Entitas (`2.5.4`)
- **Sinkronisasi Metadata, Docs & Tests:** Memperbarui versi integrasi & card asset ke `2.5.4` ([`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`zimaos-card.js`](custom_components/zimaos/frontend/zimaos-card.js), [`README.md`](README.md)), serta menambahkan asersi unit `"Mb/s"` di [`tests/test_entities.py`](tests/test_entities.py) dan [`tests/test_card_js.mjs`](tests/test_card_js.mjs).

## v2.5.3 — Satuan Kecepatan `Mb/s` Default, Opsi `speed_unit` & Perbaikan Teks `Peak` Download/Upload

### Pembaruan Utama (`v2.5.3`)

#### Satuan Kecepatan Jaringan, Normalisasi Unit & Layout Peak (`zimaos-card.js`)
- **Label `Mb/s` Default & Pemilih `speed_unit`:** Mengganti tampilan satuan traffic bawaan card dari `Mbit/s` ke **`Mb/s`** (`speed_unit: "mbps"`), serta menambahkan pemilih **Satuan Kecepatan** / **Speed Unit** di Visual Card Editor dengan 4 mode: **`mbps` (`Mb/s`)**, **`MBps` (`MB/s`, otomatis konversi ÷ 8)**, **`mbit` (`Mbit/s`)**, dan **`auto` (`Kb/s`–`Mb/s`)**.
- **Normalisasi Unit Otomatis (`_toMbps`):** Membaca `unit_of_measurement` entitas `Network: Download` / `Network: Upload` di Home Assistant (`B/s`, `KB/s`, `MB/s`, `GB/s`, `bps`, `kbps`, `Mbps`, `Gbps`) sehingga card selalu menampilkan angka akurat walau pengguna mengubah satuan entitas di pengaturan Home Assistant. *(Sensor backend `sensor.py` tetap memakai `UnitOfDataRate.MEGABITS_PER_SECOND` / `Mbit/s` sesuai standar wajib `SensorDeviceClass.DATA_RATE` Home Assistant & Hassfest, dihitung dari byte counter fisik `/v1/sys/utilization`.)*
- **Header `Download` / `Upload` & `Peak` Rapi Tanpa Terpotong:** Mengganti label Indonesia `Maks` menjadi **`Peak`** secara seragam, menghilangkan `text-overflow: ellipsis` pada `.flow-peak`, menambahkan `flex-wrap: wrap` + alignment `center` pada `.flow-head`, ukuran font `.flow-val` (`21px`) & breakpoint `@container zmcard` (`395px` & `315px`), serta mereset `_peakDown`/`_peakUp` otomatis saat berpindah dari preview editor ke entitas live.

#### Dokumentasi, Versi & Screenshot (`2.5.3`)
- **Sinkronisasi Metadata, Contoh & Visual Preview:** Memperbarui versi di [`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`examples/dashboard.yaml`](examples/dashboard.yaml), [`README.md`](README.md), [`docs/images/card-overview.png`](docs/images/card-overview.png), dan [`docs/images/card-light-editor.png`](docs/images/card-light-editor.png), serta menambah regresi uji lengkap di [`tests/test_card_js.mjs`](tests/test_card_js.mjs).

## v2.5.2 — Penyelarasan Proporsi Hero Header & Layout Card (`ha-ruijie` Parity)

### Pembaruan Utama (`v2.5.2`)

#### Geometri Hero Header & Padding Card (`zimaos-card.js`)
- **Proporsi Header Ringkas & Seragam dengan `ha-ruijie-reyee-eg105g`:** Menyelaraskan padding luar `ha-card` (`15px`, `.compact` `12px`, `container-type: inline-size`), radius & padding `.hero-card` (`24px`, `15px 16px`), jarak `.hero-top` (`10px`) dan `.hero-eyebrow` (`6px`), ukuran judul `.hdr-title` (`20px`), baris chip `.hdr-sub` (`margin-top: 6px; gap: 5px`), `.hdr-chip` (`3px 9px`, `10.5px`), emblem `.nas-badge` (`54px × 54px`), serta `.hero-update-banner` (`8px` atas, `5px 10px`, `11px`) agar identik tinggi dan kerapatannya di Dashboard Home Assistant.

#### Dokumentasi, Versi & Screenshot (`2.5.2`)
- **Sinkronisasi Metadata & Visual Preview:** Memperbarui versi di [`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`README.md`](README.md), [`docs/images/card-overview.png`](docs/images/card-overview.png), dan [`docs/images/card-light-editor.png`](docs/images/card-light-editor.png), serta menambah regresi uji di [`tests/test_card_js.mjs`](tests/test_card_js.mjs).

## v2.5.1 — Telemetry Suhu & Daya CPU Terpadu di Gauge CPU & Kustomisasi `cpu_items`

### Pembaruan Utama (`v2.5.1`)

#### Telemetry Terpadu pada Kotak Gauge CPU (`zimaos-card.js`)
- **Suhu (`°C`) & Daya (`W`) Menyatu di Kotak Gauge CPU:** Pill **Core**, **Suhu CPU (`°C`)** (dengan status warna semantik `warn` ≥ 70°C / `bad` ≥ 80°C), **Daya CPU (`W`)**, serta **Frekuensi CPU** (`freq`, opsional) kini ditampilkan terpadu langsung di dalam `.bento-hero-cpu` — masing-masing interaktif (`hass-more-info`) dan tersinkronisasi penuh melalui fingerprint `#sec-resources`.
- **Bersih Tanpa Duplikasi Default (`DEFAULT_RESOURCE_CHIPS`):** Mengeluarkan `cpu_temp` dan `cpu_power` dari daftar default `resource_chips` (`["disk_temp", "gpu", "ups", "vms"]`) agar tampilan default di bawah *Sumber Daya NAS* rapi tanpa duplikasi, namun tetap tersedia di Visual Editor bagi pengguna `card_mode: chips` atau kustomisasi tambahan.
- **Kustomisasi Per-Chip Gauge CPU (`cpu_items`) di Visual Editor:** Menambahkan grup **Chip Gauge CPU** (`cores`, `temp`, `power`, `freq`) pada Visual Card Editor lengkap dengan klik toggle on/off, *drag & drop* pengurutan, tombol **Default** & **Kosongkan**, serta dukungan multi-bahasa ID/EN.

#### Dokumentasi, Versi & Screenshot (`2.5.1`)
- **Sinkronisasi Metadata, Dokumentasi & Visual Preview:** Memperbarui versi di [`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`examples/dashboard.yaml`](examples/dashboard.yaml), [`README.md`](README.md), [`docs/images/card-overview.png`](docs/images/card-overview.png), dan [`docs/images/card-light-editor.png`](docs/images/card-light-editor.png).

## v2.5.0 — Kustomisasi Individual Semua Chip (Header, Sensor Hardware, Stat Tile) & Card Modular Chip

### Pembaruan Utama (`v2.5.0`)

#### Kustomisasi Penuh Per-Chip & Per-Tile (`zimaos-card.js`)
- **Chip Sensor & Hardware Bisa Diatur Per-Individu (`resource_chips`):** Seluruh chip di bawah bagian **Sumber Daya NAS** kini dapat dinyalakan/dimatikan dan diurutkan per item via klik & *drag & drop* di Visual Editor — mendukung **16 pilihan chip** (`cpu_temp`, `cpu_power`, `disk_temp`, `gpu`, `ups`, `vms`, `cpu`, `memory`, `storage`, `storage_free`, `traffic`, `uptime`, `apps`, `smb`, `usb`, `ip`), lengkap dengan aksi klik grafik riwayat HA (`hass-more-info`) maupun salin cepat IP NAS.
- **Mode Card Modular Baru (`card_mode: chips`):** Menambahkan mode modular khusus barisan chip sensor & hardware (`Modular: Chip Sensor & Hardware`) dengan `getCardSize() === 1` (`min_rows: 1`) sehingga barisan chip bisa dipisahkan menjadi widget mandiri di Dashboard Home Assistant.
- **Tile Ringkasan Stat Dapat Dipilih & Diurutkan (`stat_items`):** Setiap kotak ringkasan (**Aplikasi Aktif**, **Update App**, **Volume Pool**, **RAID / USB (Otomatis)**, **RAID Array** terpisah, **Drive USB** terpisah) dapat dipilih, diseret untuk diurutkan ulang, atau disembunyikan seluruhnya (`--stat-cols` grid menyesuaikan jumlah tile aktif secara otomatis).
- **Perluasan Chip Info Header (`header_items` → 18 Chip) & Aksi Cepat Editor:** Menambahkan 4 chip baru di header (`storage_free`, `gpu`, `ups`, `vms`) serta tombol **`Default`** & **`Kosongkan`** (`Clear`) di samping masing-masing grup chip (**Chip Info Header**, **Chip Sensor & Hardware**, dan **Tile Ringkasan Stat**) pada Visual Card Editor.

#### Dokumentasi, Versi & Contoh Dashboard
- **Sinkronisasi Versi & Dokumentasi (`2.5.0`):** Memperbarui versi di [`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json), [`examples/dashboard.yaml`](examples/dashboard.yaml), [`README.md`](README.md), dan pratinjau Visual Editor.

## v2.4.0 — Card Modular, Drag & Drop Tata Letak, Kustomisasi Chip Header, Klik Riwayat & Stabilitas Editor

### Pembaruan Utama (`v2.4.0`)

#### Mode Card Modular & Tata Letak Bebas (`zimaos-card.js`)
- **Mode Card Modular (`card_mode`):** Menambahkan pemilih **Mode Card (Lengkap / Modular per Bagian)** di Visual Editor (`#ed-card-mode`) & konfigurasi YAML (`full`, `header`, `resources`, `network`, `bays`, `stats`, `apps`, `storage`, `system`), lengkap dengan `getCardSize()` dan `getGridOptions()` adaptif agar setiap bagian bisa dipasang terpisah dan diseret bebas (*drag & drop*) pada Grid/Sections Dashboard Home Assistant.
- **Drag & Drop Urutan Bagian & Chip Header (`section_order` & `header_items`):** Menambahkan daftar **Susunan & Tampilkan Bagian Ringkasan** dengan *HTML5 drag & drop*, tombol geser `↑` / `↓`, serta sakelar tampil/sembunyi per bagian (`show_resources`, `show_network`, `show_storage`, `show_stats`).
- **14 Pilihan Chip Info Header Interaktif:** Menambahkan pemilih & pengurutan *drag & drop* untuk 14 chip real-time di banner header (`model`, `version`, `uptime`, `ip`, `cpu`, `cpu_temp`, `cpu_power`, `memory`, `storage`, `traffic`, `apps`, `disk_temp`, `arch`, `kernel`), serta kontrol elemen global (`show_header`, `show_header_status`, `show_header_icon`, `show_apps`, `show_storage_tab`, `show_system`).

#### Klik Kartu → Grafik Riwayat Home Assistant & Salin Cepat (`hass-more-info`)
- **Dialog Riwayat Native dari Seluruh Metrik:** Menambahkan aksi ketuk `hass-more-info` pada pill **Online/Offline**, chip header, gauge **CPU/Memori/Storage**, kartu **Download/Upload**, badge **S.M.A.R.T.**, tile **Stat** (saat mode modular atau tab target disembunyikan), bar **Volume/RAID/Disk** di tab Storage, serta baris **Host/GPU/UPS/VM** dan tombol **Riwayat** pada detail aplikasi Docker.
- **Salin Cepat ke Clipboard:** Chip **IP / Host**, **Kernel**, serta baris **Hostname** di tab Sistem dapat diklik untuk langsung menyalin nilainya ke clipboard dengan notifikasi toast.

#### Stabilitas Anti-Scroll-Jump pada Visual Card Editor
- **Preservasi Scroll & Fokus Lintas Shadow DOM:** Menambahkan `overflow-anchor: none`, posisi input checkbox terkurung presisi (`position: relative; overflow: hidden;` pada `.chk` & `.sec-sw-wrap` dengan input `inset: 0`), pembaruan `setConfig()` diferensial agar DOM preview bagian lain tidak dibangun ulang saat toggle diklik, serta penyimpanan & pemulihan `scrollTop` kontainer dialog HA (`wheel`/`touchmove` otomatis membatalkan lock) dan pemindahan fokus `{ preventScroll: true }` pada tombol ujung urutan.

#### Dokumentasi, Versi & Contoh Dashboard
- **Sinkronisasi Versi & Contoh Modular:** Memperbarui versi integrasi & card asset cache-busting ke `2.4.0` ([`const.py`](custom_components/zimaos/const.py), [`manifest.json`](custom_components/zimaos/manifest.json)), menambahkan view dashboard modular di [`examples/dashboard.yaml`](examples/dashboard.yaml), serta memperbarui [`README.md`](README.md).

## v2.3.0 — CPU Power (RAPL), Native Updates, Wake-on-LAN, Card i18n/More-Info & HACS CI

### Pembaruan Utama (`v2.3.0`)

#### Fitur Baru & Integrasi Native Home Assistant (`zimaos`)
- **Sensor Konsumsi Daya CPU (`sensor.py`, `coordinator.py`):** Menambahkan sensor `CPU: Power` (`UnitOfPower.WATT`) yang menghitung daya CPU secara otomatis dari delta counter energi mikrojoule Intel RAPL (`value` dan `timestamp`).
- **Entitas Update Native (`update.py`):** Menambahkan platform `update` untuk memantau pembaruan firmware OS (`System: Firmware Update` beserta catatan rilis Markdown) dan pembaruan aplikasi Docker Compose (`App Update`) lengkap dengan tombol instalasi 1-klik (`UpdateEntityFeature.INSTALL`).
- **Dukungan Wake-on-LAN (`button.py`, `config_flow.py`, `services.yaml`):** Menambahkan field opsional `mac_address` dan `wol_broadcast` dengan validasi format MAC (`normalize_mac`) pada alur setup, reconfigure, dan options flow, entitas tombol `System: Wake (WoL)`, serta layanan `zimaos.wake` untuk mengirim magic packet UDP tanpa dependensi tambahan.

#### Performa, Keandalan & Privasi Backend (`coordinator.py`, `diagnostics.py`, `switch.py`, `sensor.py`)
- **Polling Telemetri Paralel (`coordinator.py`):** Mengambil data sistem, penyimpanan, aplikasi, GPU, UPS, dan VM secara paralel per siklus polling untuk menurunkan latensi pembaruan.
- **Diagnostics Redaction (`diagnostics.py`):** Menambahkan dukungan unduhan diagnostik Home Assistant yang otomatis menyensor data sensitif (`password`, `token`, `secret`, `cookie`, `mac_address`, `serial`, `device_code`, `uuid`, `hash`, dan lainnya).
- **Sinkronisasi Entitas Dinamis (`switch.py`, `update.py`, `sensor.py`):** Memastikan status `available` entitas aplikasi mengikuti keberadaan aplikasi aktif pada ZimaOS serta menambahkan sanitasi string model hardware dan metrik daya/suhu secara dinamis.

#### Peningkatan Custom Card & Visual Editor (`zimaos-card.js`)
- **Multi-Bahasa Otomatis (`id` / `en`):** Menambahkan opsi `language` (`auto`, `id`, `en`) pada card dan visual editor yang otomatis mengikuti bahasa Home Assistant sambil tetap menjaga fokus input judul saat mengedit.
- **Aksi Ketuk `hass-more-info` & Tombol WoL:** Menambahkan interaksi klik pada metrik dan indikator update untuk membuka dialog riwayat native Home Assistant, serta tombol **Nyalakan (WoL)** / **Wake NAS (WoL)** di tab Sistem.
- **Tampilan Daya CPU & Status Update:** Menampilkan pembacaan watt CPU pada bagian sumber daya NAS serta lencana **Update Tersedia** / **Update Available** di header card.

#### Dokumentasi & CI/CD HACS
- **Workflow Validasi CI (`.github/workflows/ci.yml`):** Menambahkan GitHub Actions untuk menjalankan uji unit Python (`unittest`), uji custom card JavaScript (`node tests/test_card_js.mjs`), validasi JSON manifest dan terjemahan, `hassfest`, serta `hacs/action`.
- **Contoh Dashboard & Screenshot (`examples/dashboard.yaml`, `docs/images/`):** Menambahkan contoh konfigurasi dashboard YAML dan memperbarui tangkapan layar resolusi tinggi untuk seluruh tab card dan editor visual.

## v2.2.1 — Perbaikan Share Path, Judul Aplikasi Kustom & Deep Probe

- Memperbaiki error blokir kebijakan keamanan pada endpoint `/v2/share/list` dan memperluas ringkasan endpoint pada Deep API Probe.
- Memprioritaskan judul kustom aplikasi (`title.custom`) agar nama aplikasi yang diubah di ZimaOS tampil konsisten pada sensor, switch, dan custom card.

## v2.2.0 — 6 Gaya Bridge Jaringan & Animasi Realtime Kecepatan Trafik

- Menambahkan 6 gaya visualisasi bridge jaringan pada `zimaos-card.js` (`fiber`, `ethernet`, `spectrum`, `rail`, `wavy`, dan `none`).
- Menambahkan opsi kecepatan animasi `network_speed_mode` (`realtime`, `constant`, `off`) yang menyesuaikan laju animasi paket secara langsung terhadap throughput Download/Upload tanpa membangun ulang DOM bridge.
- Menambahkan workflow `.github/workflows/release.yml` untuk menerbitkan GitHub Release otomatis saat tag `v*` di-push.

## v2.1.1 — Dukungan Storage ZimaOS v1.8, S.M.A.R.T. & Hardening Probe

- Memperbaiki parsing struktur `extensions` penyimpanan ZimaOS v1.8+ dan memperkaya pembacaan kesehatan serta informasi S.M.A.R.T. disk.
- Memperketat penyensoran informasi sensitif pada laporan Deep API Probe.

## v2.1.0 — Desain Ulang Tema Tonal M3 & Preset Warna

- Menyelaraskan palet warna tonal Material Design 3 lengkap dengan pilihan preset tema warna dan mode tampilan (otomatis, gelap, terang) langsung dari editor visual.

## v2.0.2 — Stabilitas Fokus Editor & Pemulihan Judul Perangkat

- Memperbaiki bug kehilangan fokus saat mengetik judul card di editor visual serta membersihkan string model perangkat legacy yang tidak valid.

## v2.0.1 — Pembaruan Ikon & Logo Brand M3 Expressive

- Mendesain ulang ikon dan logo integrasi bergaya Material Design 3 Expressive untuk tampilan Home Assistant dan HACS.

## v2.0.0 — Rombak Total Material Design 3 Expressive (`zimaos-card.js`)

- Merombak total antarmuka card, navigasi tab, gauge sumber daya, visualisasi drive bay, kontrol aplikasi Docker Compose, kontrol sistem, serta animasi pegas berbasis Material Design 3 Expressive.
