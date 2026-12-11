<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand-light.svg" />
    <img alt="CASNhub Logo" src="./public/brand-light.svg" width="230" />
  </picture>

  <p><strong>Platform Pemantau, Analisis Saingan Program Studi, &amp; Pembanding Formasi Resmi CASN (CPNS &amp; PPPK) SSCASN BKN</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-18.3-14234a?style=flat-square&logo=react&logoColor=61dafb" alt="React 18" />
    <img src="https://img.shields.io/badge/Vite-6.0-1e3a8a?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-2563eb?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Node.js-20%2B_Gateway-0f766e?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 20+" />
    <img src="https://img.shields.io/badge/SSCASN-Data_Resmi_BKN-0284c7?style=flat-square" alt="SSCASN BKN" />
  </p>

  <p>
    <a href="#tentang-casnhub">Tentang</a> ·
    <a href="#fitur-utama">Fitur Utama</a> ·
    <a href="#arsitektur-sistem">Arsitektur</a> ·
    <a href="#keamanan--pengerasan-sistem">Keamanan</a> ·
    <a href="#instalasi--menjalankan-secara-lokal">Instalasi</a> ·
    <a href="#panduan-hosting--deployment-produksi">Hosting</a> ·
    <a href="#pengembang--kontak">Kontak</a>
  </p>
</div>

---

## Tentang CASNhub

**CASNhub** (`casn-data-tracker`) adalah aplikasi web modern berbasis **React**, **Tailwind CSS v4**, dan **Node.js Hardened Gateway** untuk memantau, memfilter, menganalisis persaingan program studi, serta membandingkan formasi **CASN (CPNS & PPPK)** secara langsung dari portal resmi **SSCASN BKN**.

Berbeda dari antarmuka generik yang lambat saat memuat ribuan baris formasi, CASNhub menggunakan arsitektur **server-side gateway internal** (`/api/sscasn/*`) dengan caching terkompresi (Gzip + LRU) sehingga:
- Data yang ditampilkan selalu berasal dari **portal resmi SSCASN BKN** (tanpa data simulasi fiktif).
- Endpoint upstream BKN tidak pernah diekspos secara langsung ke browser.
- Pencarian ribuan formasi, filter lintas kolom, dan pemuatan detail persyaratan berlangsung cepat, bersih, dan responsif.

---

## Fitur Utama

### 1. Sinkronisasi Data Resmi Multi-Event SSCASN BKN
- Memuat daftar event seleksi aktif langsung dari BKN melalui backend gateway internal (`fetchOfficialEvents` & `fetchOfficialFormasi`) beserta fitur segarkan data (*refresh*) dengan proteksi cooldown.

### 2. Analisis Saingan Program Studi per Formasi
- Memecah dan menormalisasi daftar kualifikasi pendidikan pada setiap jabatan (`prodiList`, `prodiUpper`, `totalProdi`, `sainganProdi`).
- Mengklasifikasikan tingkat keterbukaan prodi secara otomatis:
  - **Eksklusif 1 Prodi** (`0` prodi saingan lain) — peluang lebih fokus.
  - **N Prodi Lain** — menampilkan jumlah program studi pesaing yang juga dapat melamar pada formasi yang sama.
  - **Semua Jurusan** — menandai formasi terbuka untuk seluruh jurusan.

### 3. Bandingkan Formasi Kiri vs Kanan (*Side-by-Side Split View*)
- Pilih **Formasi Kiri** dan **Formasi Kanan** langsung dari kartu, tabel, modal detail, maupun watchlist melalui `CompareBar` mengambang dan tab **Bandingkan** (`CompareSplitView`).
- Menampilkan perbandingan berdampingan dengan indikator otomatis untuk **kuota kursi**, **rentang estimasi gaji**, **jumlah saingan prodi**, **batas usia**, **lokasi penempatan**, serta **kelengkapan dokumen / syarat STR**.

### 4. Filter Pencarian Multi-Kriteria Reaktif
- **Kata Kunci Jabatan / Kode / Unit**: Pencarian cepat lintas nama jabatan, kode jabatan, instansi, dan lokasi.
- **Jenis Pengadaan & Jenis Formasi Khusus**: CPNS, PPPK, serta formasi khusus seperti *Penyandang Disabilitas*, *Cumlaude*, dan *Putra/Putri Daerah*.
- **Tingkat Pendidikan & Autocomplete Prodi / Instansi**: Pencarian cerdas program studi dan instansi pusat/daerah.
- **Lokasi Penempatan & Gaji Minimum**: Filter provinsi/kabupaten/kota/unit kerja serta batas bawah estimasi penghasilan.
- **Filter Cepat & Pengurutan**: Tampilkan formasi sedikit saingan, hanya watchlist, dan urutkan berdasarkan peluang prodi terbaik, kuota terbanyak, atau gaji tertinggi.

### 5. Tampilan Kartu, Tabel, & Modal Detail Lengkap
- Beralih mulus antara **Grid Kartu** dan **Tabel Responsif** dengan pengaturan jumlah baris per halaman (`12`, `18`, `24`, `48`, `96`).
- **Modal Detail Formasi** memuat rincian jabatan, unit kerja, kualifikasi pendidikan, uraian tugas, keahlian spesifik, dokumen wajib/opsional (termasuk aturan otomatis STR Tenaga Kesehatan dan persyaratan Disabilitas), serta tautan resmi ke portal SSCASN.

### 6. Dashboard Statistik, Watchlist, & Ekspor CSV
- Tab **Statistik** (`UnifiedSummaryCard` & `StatsOverviewPanel`) menampilkan total formasi ditemukan, total kuota kursi, distribusi tingkat saingan prodi, komposisi pengadaan, dan instansi dengan formasi terbanyak.
- **Watchlist (`localStorage`)** dengan validasi skema data agar formasi incaran tetap tersimpan aman di browser.
- **Ekspor CSV** dengan dua pilihan pemisah: **Excel Indonesia (`;`)** dan **CSV Standar (`,`)**.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    U["Browser Pengguna<br/>(React 18 + Tailwind CSS v4)"] -->|"/api/sscasn/*<br/>JSON / Gzip"| GW["Node.js Hardened Gateway<br/>(server/index.js + sscasnGateway.js)"]
    GW -->|"LRU Cache 15 Menit<br/>& Rate Limiter"| SEC["OWASP Security Layer<br/>(server/security.js)"]
    GW -->|"HTTPS + Server Headers"| BKN["Portal Resmi SSCASN BKN<br/>(api-rekrutmen.bkn.go.id)"]
```

- **Development (`npm run dev`)**: Vite menjalankan plugin `sscasnBackendPlugin` dari [vite.config.js](file:///d:/dapp/Projects/CASN-Data-Tracker/vite.config.js) sehingga API gateway dan security headers langsung aktif di port `5173`.
- **Production (`npm run build` lalu `npm start`)**: Server HTTP Node.js mandiri di [server/index.js](file:///d:/dapp/Projects/CASN-Data-Tracker/server/index.js) melayani hasil build statis `dist/` sekaligus endpoint `/api/sscasn/*`.

---

## Keamanan & Pengerasan Sistem

Seluruh lapisan backend dan frontend telah melalui audit serta pengerasan keamanan (*security hardening*):

| Lapisan | Mekanisme Proteksi | Lokasi Implementasi |
| :--- | :--- | :--- |
| **HTTP Security Headers (OWASP)** | Strict `Content-Security-Policy` (`script-src 'self'` di produksi, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, dan `HSTS` | [`server/security.js`](file:///d:/dapp/Projects/CASN-Data-Tracker/server/security.js) |
| **Proteksi Static File Server** | Anti-Path-Traversal (`path.resolve` + boundary check), pemblokiran akses dotfiles (`.env`, `.git`), serta proteksi **Anti-Slowloris** (`headersTimeout`, `requestTimeout`, `keepAliveTimeout`) | [`server/index.js`](file:///d:/dapp/Projects/CASN-Data-Tracker/server/index.js) |
| **Proteksi Gateway & Anti-DDoS** | Per-IP Rate Limiter terbatas memori (maks. IP bucket mencegah OOM), cooldown `?refresh=1` 60 detik, timeout upstream 25 detik, batas payload 100 MB, serta LRU cache maksimal 8 event | [`server/sscasnGateway.js`](file:///d:/dapp/Projects/CASN-Data-Tracker/server/sscasnGateway.js) |
| **Validasi & Keamanan Frontend** | Validasi regex ID (`^[a-zA-Z0-9_-]{8,64}$`), bebas `dangerouslySetInnerHTML`, tautan eksternal wajib `rel="noopener noreferrer"`, validasi bentuk data `localStorage` Watchlist, dan sanitasi ekspor CSV | [`src/lib/api.js`](file:///d:/dapp/Projects/CASN-Data-Tracker/src/lib/api.js), [`src/App.jsx`](file:///d:/dapp/Projects/CASN-Data-Tracker/src/App.jsx) |

---

## Teknologi yang Digunakan

| Bagian | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **UI & State** | React `18.3.1`, React Hooks | Functional components, `useMemo`, `useDeferredValue`, custom hooks |
| **Styling & Ikon** | Tailwind CSS `v4.0`, Lucide React | Antarmuka bersih putih/navy dengan tipografi Inter & SVG kustom |
| **Build Tool** | Vite `6.0` (`@vitejs/plugin-react`, `@tailwindcss/vite`) | HMR cepat saat development & bundling optimal untuk produksi |
| **Backend Gateway** | Node.js HTTP Native (`node:http`, `node:zlib`) | Tanpa framework berat; cache Gzip di RAM dan middleware keamanan terintegrasi |

---

## Struktur Direktori Proyek

```text
CASN-Data-Tracker/
├── api/
│   └── index.js                # Entrypoint Vercel Serverless (Web Standard + HTTP Streaming)
├── public/
│   ├── brand-dark.svg          # Logo horizontal mode gelap (untuk README / dokumentasi)
│   ├── brand-light.svg         # Logo horizontal mode terang (untuk README / dokumentasi)
│   ├── favicon.svg             # Favicon tab browser CASNhub
│   └── logo.svg                # Ikon vektor mandiri C-Hub
├── server/
│   ├── index.js                # Server HTTP produksi (static dist + API gateway + anti-Slowloris)
│   ├── security.js             # OWASP headers, CSP, rate limiter terbatas memori, & validasi URL/ID
│   └── sscasnGateway.js        # Gateway API resmi SSCASN BKN + cache Gzip/LRU + cooldown refresh
├── src/
│   ├── components/
│   │   ├── BrandLogo.jsx       # Komponen logo vektor C-Hub & wordmark CASNhub
│   │   ├── CompareModal.jsx    # Floating CompareBar & CompareSplitView (Kiri vs Kanan)
│   │   ├── DetailModal.jsx     # Modal rincian formasi, syarat dokumen, & saingan prodi
│   │   ├── FilterPanel.jsx     # Panel filter multi-kriteria & autocomplete prodi/instansi
│   │   ├── Footer.jsx          # Footer 4 kolom dengan tautan navigasi, kontak, & media sosial
│   │   ├── Header.jsx          # Navbar sticky, pemilih event seleksi, & banner ringkasan
│   │   ├── Results.jsx         # Toolbar, tampilan Grid Kartu, Tabel, & Pagination
│   │   ├── SafeFormattedText.jsx # Renderer teks terstruktur yang aman dari XSS
│   │   ├── Stats.jsx           # Kartu ringkasan & panel visualisasi statistik formasi
│   │   ├── WatchlistDrawer.jsx # Panel drawer daftar formasi favorit tersimpan
│   │   └── ui.jsx              # Komponen Toast & elemen UI bersama
│   ├── data/
│   │   └── references.js       # URL portal resmi SSCASN, opsi filter/urutan, & resolver logo instansi
│   ├── hooks/
│   │   ├── useFormationDetail.js # Hook fetch detail formasi & state loading/error
│   │   └── useLocalStorage.js  # Hook persistensi localStorage dengan validator skema
│   ├── lib/
│   │   ├── api.js              # Klien API /api/sscasn/* & normalisasi data formasi
│   │   └── utils.js            # Utilitas format angka/rupiah, ekspor CSV, & pencocokan prodi
│   ├── App.jsx                 # Root aplikasi & manajemen state utama
│   ├── index.css               # Konfigurasi Tailwind CSS v4 & tema global
│   └── main.jsx                # Entry point React
├── .gitignore
├── index.html
├── package.json
├── vercel.json                 # Konfigurasi deploy Vercel (Vite + Singapore sin1 + rewrites)
├── vite.config.js
└── README.md
```

---

## Instalasi & Menjalankan secara Lokal

### Prasyarat
- **Node.js 20 LTS** atau lebih baru (`fetch` & `AbortSignal.timeout` native)
- **npm** (bawaan Node.js)

### 1. Clone Repository & Pasang Dependensi

```bash
git clone https://github.com/dappahsn/CASN-Data-Tracker.git
cd CASN-Data-Tracker
npm install
```

### 2. Mode Development

```bash
npm run dev
```

Aplikasi beserta backend gateway internal otomatis berjalan di `http://localhost:5173`.

### 3. Build & Mode Produksi Lokal

```bash
npm run build
npm start
```

Server produksi (`node server/index.js`) akan menyajikan hasil build dari folder `dist/` sekaligus API `/api/sscasn/*`.

---

## Konfigurasi Environment Variables & Endpoint Internal

### Environment Variables (`server/index.js` & `server/security.js`)

| Variabel | Default | Deskripsi |
| :--- | :--- | :--- |
| `PORT` | `5173` | Port HTTP server produksi (diisi otomatis oleh PaaS seperti Railway/Render). |
| `HOST` | `localhost` | Alamat bind server. Setel ke **`0.0.0.0`** saat deploy di cloud container/PaaS. |
| `TRUST_PROXY` | *(kosong)* | Setel ke **`1`** apabila berada di balik reverse proxy (Nginx, Cloudflare, Railway, Render) agar rate limiter membaca IP asli dari `X-Forwarded-For`. |
| `NODE_ENV` | *(kosong)* | Setel ke `production` pada lingkungan produksi. |
| `MAX_CACHED_EVENTS` | `2` | Batas maksimum event formasi yang disimpan di cache RAM (disarankan `2` untuk tier 512 MB). |

### Endpoint Backend Internal

| Method & Path | Keterangan |
| :--- | :--- |
| `GET /api/health` | Endpoint health check server (`{"status":"ok"}`) untuk monitoring / Render. |
| `GET /api/sscasn/events` | Mengambil daftar event seleksi CASN aktif (mendukung `?refresh=1` dengan cooldown 60 detik). |
| `GET /api/sscasn/formasi/:eventId` | Mengambil daftar formasi terkompresi/normalisasi untuk `eventId` tertentu (cache 15 menit). |
| `GET /api/sscasn/detail/:eventId/:formationId` | Mengambil detail lengkap formasi termasuk dokumen persyaratan, uraian tugas, dan keahlian. |

---

## Panduan Hosting / Deployment Produksi

Karena **CASNhub** menggunakan arsitektur hybrid frontend + API gateway `/api/sscasn/*` (dengan streaming untuk puluhan ribu data formasi BKN):
- **Gunakan platform yang mendukung Node.js / Streaming Serverless Function** (jangan gunakan static-only hosting seperti GitHub Pages).
- **Pilih region `Singapore`** agar koneksi ke `api-rekrutmen.bkn.go.id` stabil, cepat, dan tidak terblokir firewall regional.

### Opsi A — Vercel (100% Gratis & Tanpa Kartu Kredit — Direkomendasikan)
Repository ini sudah dilengkapi [`vercel.json`](./vercel.json) (region `sin1` Singapore, 60 detik timeout) dan [`api/index.js`](./api/index.js) (HTTP streaming agar 28.000+ data formasi mengalir lancar).
1. Push repository ke GitHub (`git push -u origin main`).
2. Buka **[vercel.com](https://vercel.com)** → login dengan akun **GitHub** Anda (tanpa perlu kartu kredit).
3. Klik **Add New... → Project** → pilih repository `dappahsn/CASN-Data-Tracker` → klik **Import** → langsung klik **Deploy**.

### Opsi B — VPS Ubuntu + PM2 + Nginx (Untuk Trafik Tinggi)
1. Build aplikasi di server:
   ```bash
   npm ci
   npm run build
   ```
2. Jalankan server melalui PM2:
   ```bash
   HOST=127.0.0.1 PORT=3000 TRUST_PROXY=1 NODE_ENV=production pm2 start server/index.js --name casnhub
   pm2 save
   ```
3. Teruskan trafik HTTPS dari Nginx (header `X-Forwarded-For` aktif) ke `http://127.0.0.1:3000`.

---

## Pengembang & Kontak

<div align="left">
  <img src="./public/logo.svg" alt="Ikon CASNhub" width="36" align="left" />
  <p>
    Dikembangkan dan dikelola oleh <strong>Muhammad Daffa Husen</strong>.<br/>
    Terbuka untuk kolaborasi, masukan fitur, maupun pelaporan bug.
  </p>
</div>

| Saluran | Tautan / Alamat |
| :--- | :--- |
| **Email** | [daffahusen10@gmail.com](mailto:daffahusen10@gmail.com) |
| **Website / Portofolio** | [https://daffahusen.my.id/](https://daffahusen.my.id/) |
| **GitHub** | [https://github.com/dappahsn](https://github.com/dappahsn) |
| **LinkedIn** | [https://www.linkedin.com/in/muhammaddaffahusen/](https://www.linkedin.com/in/muhammaddaffahusen/) |
| **Instagram** | [https://www.instagram.com/dappahsn](https://www.instagram.com/dappahsn) |

---

<div align="center">
  <sub>© 2026 Muhammad Daffa Husen · CASNhub — Data tersinkron resmi dengan portal SSCASN BKN</sub>
</div>
