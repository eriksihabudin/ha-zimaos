# Changelog

Semua perubahan penting pada integrasi **ZimaOS** dan custom card **ZimaOS Command Center** didokumentasikan di berkas ini.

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
