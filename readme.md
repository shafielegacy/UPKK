# 📚 Sistem eDaftar · eBayar · eSemak

> **1 Disember 2026 (MYT) — December Production Milestone Achieved.** Snapshot 17:42 MYT: 5 transaksi Native eBayar SELESAI (RM250), 5 PDF dan e-mel dihantar menurut log; 3 resit melalui time trigger (**LIVE VERIFIED**). Paparan Parent daftar Disember RM100 (SELESAI, tiada butang bayar) dan RM50 (BELUM BAYAR, butang bayar tersedia) **DUAL SCENARIO LIVE PASS**. Inbox Parent belum disahkan; hotfix Admin Pages deployment berjaya tetapi LIVE acceptance pending. **NO CHANGE REQUIRED · STRICT PRODUCTION LOCK · NO QA.** [Milestone petang 1 Disember](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#1-disember-2026--december-ebayar-automation--first-month-credit-milestone).

> **1 Disember 2026 — Admin Session & Smart Refresh hotfix (`2.0-RC3-AdminSessionRefresh1`).** Frontend-only: explicit expired-session re-login, accurate payment errors/count and refresh on Senarai Bayaran entry; LIVE acceptance pending. No GAS, ledger, AutoCrat or Parent changes. [Hotfix checkpoint](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#1-disember-2026--admin-session--smart-refresh-reliability-hotfix).

> **CHECKPOINT SEJARAH PAGI — 1 Disember 2026 (MYT) — Native eBayar LIVE milestone.** Kad Disember aktif automatik, amaun RM50 disahkan, dua transaksi sebenar diluluskan (RM100) dengan nombor resit unik; AutoCrat production Z–AC merekodkan dua PDF dan e-mel dihantar (manual run). Snapshot susulan: 3 transaksi RM150, 2 selesai / 1 pending. Automasi time trigger dan penerimaan inbox masih **NOT VERIFIED**. Audit P–Y: **NO CHANGE REQUIRED**, kekalkan struktur lejar. **NO QA; tiada perubahan fungsi atau deployment GAS.** [Milestone 1 Disember](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#1-disember-2026--native-ebayar-live-production-milestone).

> **CHECKPOINT SEJARAH — 26 November 2026 (MYT) — Production Stability Lock.** Native V28 disahkan aktif. Status Bulanan Admin menunjukkan **EXPECTED BEHAVIOUR**. Native eBayar Disember **SOURCE-VERIFIED · READY · NO CHANGE REQUIRED** dan dibuka mengikut tarikh MYT. Flag, lejar, folder bukti dan konfigurasi AutoCrat bulanan disahkan. Kadar sebenar RM50, padanan trigger khusus dan transaksi Disember masih menunggu pengesahan. **NO QA**. Parent Google Sign-In dan AutoCrat Fast Delivery kekal **HOLD**. [Milestone dan backlog 26 November](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#26-november-2026--production-stability-lock).

> **CHECKPOINT KUOTA — 25 NOVEMBER 2026 (MYT):** Kuota Native eDaftar 2027 dinaikkan kepada **40 Fizikal / 30 Online** bagi setiap Tahun 3, 4 dan 5 (**210 kapasiti keseluruhan**). GAS production **V28** dan GitHub Pages LIVE telah dikemas kini. Screenshot pemilik mengesahkan baki Tahun 3 **34/26**, Tahun 4 **32/25**, Tahun 5 **24/19** (Fizikal/Online). Tiada menu Admin Tetapan Kuota dibina; fungsi lain dikekalkan. **Ini ujian paparan baki sahaja, bukan regression penuh.** Isu editor GAS dan had paparan frontend telah diselesaikan, tetapi deployment sejarah V1–V4 masih menjadi risiko terbuka dan **tidak disentuh**. Lihat [checkpoint release dan troubleshooting terperinci](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md).


> **Checkpoint SEJARAH Telegram 17→18 Nov (bukan status semasa):** 21/21 mock PASS menurut Work; trigger retry Head **berjaya dipasang** setiap 5 minit. **Pada ketika checkpoint ini, Native V26 masih LIVE — belum publish pembetulan; versi production terkini ialah V28 seperti direkod di atas.** Esok semak Executions dan edit deployment sedia ada sahaja. AutoCrat kekal HOLD. [Checkpoint terkini](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#telegram-reliability--checkpoint-tutup-17-nov-sambung-18-nov-2026-myt).

> **SMART SESSION SELECTOR — USER ACCEPTANCE PASS (17 NOV 2026).** Keluaran PWA `2.0-RC3-Parent-S1.1` (commit `7633c963`): Parent Legacy sahaja nampak **Sesi 2026 sahaja**; Parent yang diluluskan Native 2027 boleh membuka **Sesi 2027** selepas pengesahan identiti. Pemilik mengesahkan dua keadaan ini melalui screenshot LIVE. Sidebar eBayar Yuran redundan juga tiada; AutoCrat kekal HOLD. [Penerimaan, had ujian dan TODO](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#smart-session-selector-parent--17-november-2026-myt).

> **Dashboard Admin No. 6 LIVE — 17 November 2026.** Keluaran `2.0-RC3-Admin-D6.1` dan Native V26 memaparkan Dashboard Utama, Status Bulanan dan Kutipan per Bulan untuk Sesi 2027. [Milestone dan semakan angka](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#dashboard-admin-no-6--17-november-2026-myt).

> **Slip Parent 2027 LIVE — 17 November 2026.** Keluaran `2.0-RC3-Parent-P0.3` dengan Native V25 menambah butang **Lihat Slip Pendaftaran** di bahagian **Permulaan Sesi**. Pemilik mengesahkan paparan butang pada kad **November 2026** di portal LIVE selepas pengesahan sesi. [Milestone dan cara buka slip](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md#slip-pendaftaran-parent-sesi-2027--17-november-2026-myt).

> **CHECKPOINT PENUTUP — 16 NOV 2026 (MALAM):** Parent eDaftar Google dan Admin Google V23.2 berjalan LIVE; Admin/Ustaz telah meluluskan permohonan sebenar, Parent boleh masuk dashboard selepas disahkan, dan PWA update popup PASS. Susulan **OPEN**: Telegram approval kadangkala tidak tiba, buang item sidebar `eBayar Yuran` yang terus membuka form Legacy, dan AutoCrat slip mengambil ~1 jam sehingga pemilik terpaksa run manual. **Status checkpoint terdahulu di bawah ialah rekod sejarah.** [Milestone & handoff esok](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md).

> **MILESTONE ADMIN — 16 NOVEMBER 2026:** Google Sign-In Admin V23.2 **PASS pada desktop dan telefon Android**; pengesahan Google menggunakan popup dan kembali ke dashboard GitHub Pages tanpa melayari Apps Script. `Pengurusan Murid · 2027` memaparkan permohonan PENDING dan kawalan semak bukti/sahkan/tolak. **Kelulusan transaksi sebenar belum dibuktikan dalam checkpoint ini.** [Laporan dan TODO terkini](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md).
> **KEMAS KINI LIVE — 16 NOVEMBER 2026:** Native eDaftar 2027 menggunakan **Google Sign-In Parent** (Google-only pada frontend). Penghantaran pendaftaran/slip dan Telegram disahkan oleh pemilik semasa ujian LIVE; paparan success V22.3 telah di-commit dan menunggu semakan telefon pada permohonan sebenar berikutnya. **Pendaftaran belum diluluskan hanya kerana borang diterima.** [Laporan milestone terkini](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md).
>
> **Nota sejarah:** Perihal Google Form/QA 3 November dalam README panjang di bawah ialah rekod baseline V1 atau pembangunan terdahulu, bukan status semasa eDaftar 2027. Admin menggunakan **Google Sign-In V23.1**; pemilik telah berjaya membuka dashboard sesi 2027. Fungsi OTP backend masih wujud sebagai fallback dan isu popup *kemas kini tersedia* telah ditampal dalam kod tetapi belum disahkan selesai pada peranti.
## Kelas Pengajian Bahasa Arab UPKK
### Sekolah Rendah Agama Paya Rumput, Masjid Tanah, Melaka

> **Live:** `shafielegacy.github.io/UPKK`

> **Pembangunan V2 (3 Nov 2026):** Native eDaftar telah lulus ujian Google terkawal dalam GAS/Sheets **BACKUP**; **belum dikeluarkan ke LIVE**. Baca [Laporan Milestone Native eDaftar V2](docs/UPKK_V2_NATIVE_EDAFTAR_MILESTONE_2026-11-03.md). Kod calon berada pada branch `feature/native-edaftar-v1-qa`; penerangan Google Form di bawah ialah **baseline V1 LIVE** sehingga release yang diluluskan.

---

## 🗂️ Ringkasan Projek

Sistem pengurusan digital bersepadu untuk Kelas Pengajian Bahasa Arab peperiksaan **UPKK (Ujian Penilaian Kelas Kafa)** yang merangkumi tiga modul utama:

| Modul | Fungsi |
|-------|--------|
| **eDaftar** | Pendaftaran murid baharu secara dalam talian melalui Google Form |
| **eBayar** | Pengemukaan bukti bayaran yuran bulanan oleh ibu bapa/penjaga |
| **eSemak** | Semakan status pendaftaran dan rekod pembayaran yuran |

---

## 🏗️ Seni Bina Sistem

```
Frontend (GitHub Pages)          Backend (Google Apps Script)
shafielegacy.github.io/UPKK  ←→  GAS Web App (API)
        │                                │
        │                                ▼
        │                      Google Sheets (Database)
        │                      Google Drive (Fail & Resit)
        └──── Role-based view ──→ Admin Panel / Parent View
```

**Stack:**
- **Frontend:** `index.html` di GitHub Pages (`github.com/shafielegacy/UPKK`)
- **Backend API:** Google Apps Script (GAS)
- **Database:** Google Sheets
- **Storage:** Google Drive

---

## 🔧 Infrastruktur Google Workspace

### Komponen Utama

| Komponen | Fungsi | Lokasi Rujukan |
|----------|--------|----------------|
| **Spreadsheet Utama** | Pangkalan data murid, bayaran, admin dan sync log | `PRIVATE.md` lokal sahaja |
| **GAS Project** | Backend API, trigger automasi dan sync Google Forms | `PRIVATE.md` lokal sahaja |
| **Template Resit / Daftar** | Dokumen sumber untuk jana slip dan resit | `PRIVATE.md` lokal sahaja |
| **Google Drive Folder** | Simpan fail resit, slip dan bahan berkaitan | `PRIVATE.md` lokal sahaja |

### Tab dalam Spreadsheet Utama

| Tab | Fungsi |
|-----|--------|
| `ADMIN UPKK` | Akaun admin (EMAIL, PASSWORD, NAMA) |
| `DAFTAR UPKK` | Rekod lengkap semua murid berdaftar |
| `UPKK JAN 2026` hingga `UPKK DIS 2026` | Rekod yuran bulanan (12 tab; Julai menggunakan nama tab `UPKK JULAI 2026`) |

---

## 📋 Struktur Data

### Tab `DAFTAR UPKK`

| # | Lajur | Penerangan |
|---|-------|------------|
| 1 | `Timestamp` | Tarikh & masa pendaftaran |
| 2 | `Email address` | Emel ibu bapa / penjaga |
| 3 | `NAMA PENJAGA` | Nama penuh penjaga |
| 4 | `NAMA MURID` | Nama penuh murid |
| 5 | `NO. MYKID` | No. kad pengenalan murid |
| 6 | `UMUR` | Umur murid |
| 7 | `NO. TELEFON` | No. telefon penjaga |
| 8 | `ALAMAT` | Alamat kediaman |
| 9 | `MUAT NAIK RESIT BAYARAN` | Resit bayaran pendaftaran |
| 10 | `NO RESIT` | Nombor resit |
| 11 | `STATUS` | Status pendaftaran |
| 12–15 | `Merged Doc *` | ID, URL, Link, Status dokumen daftar |
| 16 | `tarikhDaftar` | Tarikh pendaftaran (untuk logik N/A yuran) |

### Tab Yuran Bulanan

| # | Lajur | Penerangan |
|---|-------|------------|
| 1 | `Timestamp` | Tarikh & masa penyerahan |
| 2 | `Email address` | Emel ibu bapa / penjaga |
| 3 | `NAMA PENUH MURID` | Nama penuh murid |
| 4 | `BAYARAN YURAN BAGI BULAN` | Bulan yang dibayar |
| 5 | `TAHUN` | Tahun berkenaan |
| 6 | `TARIKH BAYARAN DIBUAT` | Tarikh bayaran sebenar |
| 7 | `JUMLAH BAYARAN (RM)` | Amaun dalam Ringgit Malaysia |
| 8 | `MUAT NAIK RESIT BAYARAN` | URL resit dimuat naik |
| 9 | `NO RESIT` | Nombor resit rasmi |
| 10 | `STATUS` | SELESAI / BELUM DISAHKAN |
| 11 | `Merged Doc ID` | ID dokumen resit dijana |
| 12 | `Merged Doc URL` | URL dokumen resit *(index 11)* |
| 13 | `Link to merged Doc` | Pautan aktif resit |
| 14 | `Document Merge Status` | Status penjanaan resit |

---

## 🔄 Aliran Kerja Sistem

```
IBU BAPA / PENJAGA
       │
       ▼
┌─────────────────┐
│   eDaftar       │ ← Google Form → tab: DAFTAR UPKK
│  (Pendaftaran)  │   Auto-jana dokumen daftar via Autocrat
└────────┬────────┘
         │ (Murid Berdaftar)
         ▼
┌─────────────────┐
│   eBayar        │ ← Google Form yuran bulanan
│  (Pembayaran)   │   Simpan ke tab: UPKK [BULAN] 2026
└────────┬────────┘
         │ (Rekod Bayaran)
         ▼
┌─────────────────┐
│  Autocrat       │ ← Jana resit & STATUS=SELESAI
│  + Admin Panel  │   Admin pantau, semak, sync form
└────────┬────────┘
         │ (Resit Dijana)
         ▼
┌─────────────────┐
│   eSemak        │ ← Ibu bapa log masuk → semak status & resit
│  (Semakan)      │
└─────────────────┘
```

---

## 👤 Panel Admin

Admin panel tersedia dalam URL yang sama (`index.html`) dengan role-based view detection.

**Login:** Email + 6 digit terakhir nombor telefon

**Tab Admin:**
| Tab | Fungsi |
|-----|--------|
| Dashboard | Ringkasan murid, kutipan, status bulanan, dan senarai murid perlu tindakan |
| Senarai Bayaran | Semak rekod SELESAI / BELUM mengikut bulan dan carian nama |
| Sync Murid | Rebuild pilihan nama dalam 12 Google Form eBayar berdasarkan murid belum bayar sahaja |

---

## 🔁 Logik Khas

### N/A untuk Bulan Sebelum Daftar
Murid yang mendaftar lewat dalam tahun tidak akan dikira sebagai "BELUM BAYAR" untuk bulan-bulan sebelum tarikh daftar mereka. Logik ini menggunakan `tarikhDaftar` dan `CUTOFF_DATES`.

### Bulan Daftar Mengikut Jumlah Bayaran
Bulan di mana murid mendaftar hanya dikira `SELESAI` secara automatik jika bayaran daftar ialah RM80 atau lebih, iaitu yuran daftar + yuran bulan pertama. Jika bayaran daftar kurang daripada RM80, murid masih perlu muncul dalam Google Form eBayar untuk bulan daftar tersebut.

### Sync Murid ke Google Forms
GAS menggunakan `FormApp.openById()` untuk sync pilihan nama murid dalam 12 borang yuran menggunakan Form Edit IDs. Sejak v1.20, sync hanya memasukkan murid yang layak bayar bulan tersebut dan belum `SELESAI` dalam tab yuran bulan itu. Ini mengelakkan nama yang sudah bayar muncul semula selepas admin tekan "Sync Sekarang" atau selepas auto-sync eDaftar.

### Status Bayaran: SELESAI / BELUM Sahaja
Tiada status "MENUNGGU" — Autocrat trigger automatik bila borang eBayar dihantar, terus jana resit dan tetapkan STATUS=SELESAI tanpa pengesahan manual admin. Bayaran pendaftaran (eDaftar) hanya dikira sebagai yuran bulan pertama jika jumlah bayaran daftar ialah RM80 atau lebih.

### Auto-Kemas Form eBayar
Trigger `onEbayarUPKKSubmit()` dipasang pada spreadsheet utama. Bila rekod eBayar baru masuk, sistem kesan bulan, baca nama yang sudah `SELESAI`, dan buang nama tersebut daripada pilihan Google Form eBayar bulan yang sama. Nama murid dinormalisasi dari segi huruf besar/kecil dan ruang berganda sebelum dipadankan.

### Sync Log — Pengesanan Murid Baru
Tab `SYNC_LOG` (auto-cipta) menyimpan snapshot senarai nama murid daripada sync terakhir. Setiap kali "Sync Sekarang" dijalankan, sistem membandingkan senarai semasa dengan snapshot — nama yang belum ada dalam snapshot dipaparkan dalam modal popup "🎉 Murid Baru Disync", kemudian `SYNC_LOG` dikemaskini dengan senarai semasa untuk perbandingan seterusnya.
---

## 📁 Konvensyen Penamaan

| Item | Format |
|------|--------|
| Tab Yuran | `UPKK [BULAN SINGKATAN] [TAHUN]` kecuali Julai: `UPKK JULAI 2026` |
| Resit Dokumen | `RESIT UPKK [BULAN SINGKATAN] [TAHUN]` |
| Nama Fail Resit | `RESIT_[NAMA MURID]_[BULAN]_[TAHUN]` |

---

## 👥 Pengguna Sistem

| Peranan | Akses |
|---------|-------|
| **Ibu Bapa / Penjaga** | eDaftar, eBayar, eSemak |
| **Guru / Admin** | Semua di atas + Admin Panel |
| **Superadmin** | Akaun dalaman projek (rujukan dalam `PRIVATE.md`) |

---

## 🛠️ Tools & Deployment

| Tool | Kegunaan |
|------|----------|
| `clasp` | Deploy GAS dari local |
| GitHub Pages | Host `index.html` (frontend) |
| Autocrat | Mail merge → jana resit PDF (13 jobs) |
| Google Forms | eDaftar + 12 borang yuran bulanan |

**`.claspignore` rules:** Exclude `sw.js`, `manifest.json`, `readme.md` — jangan exclude `index.html`

### Release Frontend / PWA

Setiap kali deploy versi frontend baharu:

1. Update `APP_VERSION` dalam `index.html`.
2. Update `version` dalam `version.json`.
3. Update `CACHE_NAME` dalam `sw.js` jika ada perubahan asset/cache.
4. Commit perubahan.
5. Deploy ke GitHub Pages.

Cadangan commit message:

```text
chore: bump app version to v1.x.x
```

---

## 🛡️ Keselamatan Data

- Spreadsheet & Drive folder dimiliki akaun Google Workspace dalaman, akses terhad
- General access: **Restricted** (bukan public link)
- Login sistem: email + 6 digit terakhir telefon (dimasked)
- ID sensitif, URL editor, folder dalaman, dan credentials **tidak** didedahkan dalam README awam; rujuk `PRIVATE.md` lokal sahaja

---

## 🔗 Debugging & Akses Developer

Maklumat akses developer, perkongsian Google Drive, dan rujukan ID dalaman disimpan dalam `PRIVATE.md` lokal sahaja. README awam ini tidak menyimpan ID Google Workspace atau maklumat akaun dalaman.

---

## 📞 Maklumat Pentadbiran

**Institusi:** Sekolah Rendah Agama Paya Rumput
**Lokasi:** Masjid Tanah, Melaka
**Program:** Kelas Pengajian Bahasa Arab UPKK
**Tahun:** 2026

---

## ⚠️ Nota Penting / Pengajaran

- **Column `STATUS` (idx11) dalam tab `DAFTAR UPKK` ialah `ARRAYFORMULA`** — `=ARRAYFORMULA(IF(ROW(H:H)=1,"STATUS",IF(LEN(H:H),"SELESAI","")))`. **HARAM guna `setValue()`** pada column ini — ia pecahkan formula jadi `#REF!` untuk seluruh column (lihat v1.31/v1.32 dalam Log Versi). Guna formatting (cth. `setFontLine`) bukan `setValue` kalau perlu tanda baris tertentu.
- **Column Q/R/S/T** (`UMUR 10/11/12 TAHUN` + jiran) — `COUNTIF(F2:F, 9/10/11/12)` statistik umur murid. Jangan padam atau tulis nilai manual pada column ini.
- **Column U kosong & selamat digunakan** — lokasi dicadangkan untuk `FLAG_DUP` pada masa depan (lihat To Do di bawah).
- **Deploy: elak `clasp deploy` CLI** — pernah cetuskan isu rate-limit 403. Guna Apps Script UI (Deploy ▸ Manage deployments ▸ edit deployment sedia ada ▸ Version: New version ▸ Deploy). Test SEKALI je selepas deploy, tunggu 3–5 minit sebelum retest kalau perlu — elak spam yang boleh cetuskan rate-limit.

---

## 📌 To Do

- [x] Paparkan tarikh mula daftar untuk setiap murid dalam dashboard penjaga, termasuk pilihan anak jika satu akaun penjaga mempunyai lebih daripada seorang murid.
- [x] Tambah tab admin `Murid` untuk paparan semua murid berdaftar bersama tarikh mula daftar dan carian nama/penjaga.
- [x] Kemas logik eBayar bulan daftar: bayaran daftar RM80+ cover yuran bulan pertama, bayaran RM40 kekal dalam senarai eBayar bulan daftar.
- [ ] Halang slip Autocrat + email pendaftaran untuk duplikat No. MyKid. Autocrat job "DAFTAR UPKK 2026" ialah form-trigger (race dengan kod — slip duplikat masih lolos sebelum kod sempat detect). Pilihan:
  - (a) Column U `FLAG_DUP`=`'DUP'` (kod tulis) + Autocrat Step 7 condition (`FLAG_DUP is NULL`) + tukar Autocrat DAFTAR ke time-trigger.
  - (b) Embed janaan slip dalam kod guna `SlidesApp` (template `1zPnyAQx7MEESNMgNqMWdZS-SNw43tdMGX-DLYAF3CoI`, tag `<<NAMA>>`/`<<RM>>`/`<<SIRI>>`/`<<TIMESTAMP>>`), matikan Autocrat DAFTAR sepenuhnya.
  - Nota: email amaran duplikat ke admin+parent DAH WUJUD & aktif (`notifyAdminsDuplicateMyKid_` / `notifyParentDuplicateMyKid_`) — item ni khusus untuk halang slip/dokumen rasmi, bukan alert.

---

## 📝 Log Versi

| Versi | Tarikh | Perubahan |
|-------|--------|-----------|
| v1.33 | 9 Jul 2026 | Tambah `version.json`, paparan versi app kecil di login/dashboard/admin, popup "Kemaskini tersedia" dengan butang Reload Sekarang/Kemudian, serta cache service worker berasaskan versi dan tidak cache `version.json` secara keras |
| v1.32 | 5 Jul 2026 | Revert `setValue` STATUS (label commit: v1.25) — column STATUS (idx11) dalam `DAFTAR UPKK` ialah `ARRAYFORMULA`, `setValue()` padanya pecahkan formula jadi `#REF!`. Ganti dengan `setFontLine('line-through')` pada seluruh baris duplikat baru dalam `onEdaftarFormSubmit` — formatting sahaja, tidak sentuh formula. Diuji live: baris duplikat tercoret, STATUS kekal SELESAI, email amaran admin+parent sampai |
| v1.31 | 5 Jul 2026 | GAGAL & direvert (label commit: v1.24) — cubaan auto-tag `STATUS='DUPLIKASI'` pada baris duplikat baru serta skip baris DUPLIKASI dari `getAdminDashboard` dan `login`. Pecahkan `#REF!` sebab column STATUS ARRAYFORMULA-driven; lihat v1.32 untuk fix |
| v1.30 | Jun 2026 | Scan Duplikat MyKid — admin panel (label commit: v1.22): `scanDuplikasiIC` + butang admin, read-only, paparkan senarai No. MyKid berganda dalam tab `DAFTAR UPKK` |
| v1.29 | 30 Jun 2026 | Fix `onEdaftarFormSubmit`: guna scan-backward dari `getLastRow()` untuk cari row data sebenar terakhir (tidak reliable bila ada row kosong/formatting residual dalam tab DAFTAR UPKK); tambah `notifyParentDuplicateMyKid_()` — alert ke parent juga bila duplicate No. MyKid dikesan, wording mesra/explainable berbanding notifikasi admin; PR `codex/rm40-registration-rule` ditutup tanpa merge (kandungan sudah diapply manual melalui `af1edc3`, redundant dengan master v1.25–v1.29) |
| v1.28 | 30 Jun 2026 | Tukar nama sekolah SKA→SRA Paya Rumput, Sekolah Kebangsaan Agama→Sekolah Rendah Agama dalam semua teks dan emel; tambah pengesanan duplicate No. MyKid (`checkDuplicateMyKid_`, `notifyAdminsDuplicateMyKid_`) dalam `onEdaftarFormSubmit` — alert admin bila No. MyKid sama dikesan semasa pendaftaran baru |
| v1.27 | 30 Jun 2026 | Test end-to-end (Execution log GAS) sahkan: fallback `e.namedValues['BAYARAN YURAN BAGI BULAN']` dalam `onEbayarUPKKSubmit` berfungsi betul bila `e.range.getSheet().getName()` kosong; submit Form eBayar Julai berjaya (totalMurid=78, dahBayar=1, namaInForm=76); tarikhDaftar dashboard penjaga (sejak v1.22) disahkan berfungsi |
| v1.26 | 29 Jun 2026 | Deploy GAS Version 55 dengan gabungan `Code.gs` terkini: sync eBayar kekalkan murid daftar bulan sama yang hanya bayar RM40, keluarkan murid daftar bulan sama yang bayar RM80+, dan kekalkan response sync nama eBayar terkini |
| v1.25 | Jun 2026 | Ubah rule bulan daftar: hanya bayaran daftar RM80+ auto-cover yuran bulan pertama; bayaran kurang RM80 kekal wajib bayar dan nama murid dimasukkan ke Google Form eBayar bulan daftar |
| v1.24 | Jun 2026 | Tambah fallback JSONP untuk panggilan GitHub Pages → GAS apabila browser menyekat `fetch`, supaya login/admin API tidak gagal akibat CORS/network client |
| v1.23 | Jun 2026 | Admin panel: tambah tab `Murid` dengan API `getSenaraiMuridDaftar`, paparan semua murid berdaftar, tarikh mula daftar, maklumat penjaga, dan carian nama/penjaga/email |
| v1.22 | Jun 2026 | Parent dashboard: tambah paparan tarikh mula daftar murid pada kad murid dan child selector; ringkasan status yuran kini refresh semula bila penjaga bertukar anak |
| v1.0 | Nov 2025 | Pelancaran sistem eDaftar, eBayar, eSemak |
| v1.1 | Nov 2025 | Penambahan ciri penjanaan dokumen diperibadikan (Autocrat) |
| v1.2 | Jan 2026 | Admin panel, role-based view, sync murid ke 12 Forms, N/A logic, bulan daftar auto-SELESAI |
| v1.3 | Jun 2026 | MCP Google Drive integration untuk debugging, audit kepemilikan GD, README restructure |
| v1.4 | Jun 2026 | Fix sync counter (form JAN checkbox), fix JUMLAH MURID count (GAS logic), dashboard cleanup (remove BELUM BAYAR & BAYARAN SELESAI cards), debug Logger.log removed from Code.gs |
| v1.5 | Jun 2026 | Admin dashboard: tambah bar chart (kutipan per bulan), senarai "Tiada Bayaran" & "Konsisten" (getTiadaBayarDanKonsisten); responsive chart sizing, guard aktivCount>0, nama normalize; buang status MENUNGGU sepenuhnya (sistem auto-SELESAI via Autocrat on form submit); fix FORM_ID constant (sebelum ini salah arah ke form YURAN JUN, sekarang betul ke "DAFTAR KELAS UPKK BAHASA ARAB 2026") dan sahkan FORM_EDIT_IDS.JUN ("YURAN UPKK JUN 2026") adalah betul |
| v1.6 | Jun 2026 | Tambah PWA icons (72–512px + maskable 192/512) dari logo SRA Paya Rumput, fix manifest.json (rujukan icon betul, buang field screenshots yang rosak) — install "Add to Home Screen" disahkan berfungsi di mobile |
| v1.7 | Jun 2026 | Fitur "Murid Baru Disync": syncMuridToForms() kini track tab SYNC_LOG (auto-cipta) untuk bandingkan senarai murid setiap sync; murid baru (belum ada dalam snapshot lalu) dipaparkan dalam modal popup melayang 🎉 selepas Sync Sekarang — senyap jika tiada murid baru. Diuji end-to-end di /exec. |
| v1.8 | Jun 2026 | Auto-sync murid baru ke 12 Google Form eBayar bila eDaftar dihantar (installable trigger pada Form eDaftar, guna syncMuridToForms() sedia ada); email notification automatik ke semua admin (dari tab ADMIN UPKK) bila murid baru dikesan |
| v1.9 | Jun 2026 | Fix bug: rekod eBayar dengan nama gabungan (adik-beradik dihantar serentak via checkbox multi-select dalam satu submission) gagal dipadankan kerana exact-string-match — tambah splitMuridNames() helper, ubah getDashboard/getSenaraiByuran/getTiadaBayarDanKonsisten untuk membership-check bukan exact-match |
| v1.10 | Jun 2026 | (Dilangkau — digabung ke dalam v1.15/v1.16) |
| v1.11 | Jun 2026 | (Dilangkau — fix login adik-beradik diselesaikan secara manual via data fix, bukan kod) |
| v1.12 | Jun 2026 | Fix regresi: getDashboard() throw ReferenceError senyap (rujukan rowNama tertinggal selepas fix splitMuridNames v1.9) menyebabkan dashboard ibu bapa tunjuk semua bulan BELUM walaupun ada rekod SELESAI sah |
| v1.13 | Jun 2026 | Admin dashboard: gantikan senarai "Bayar Penuh" dengan "Sebahagian" (murid dengan campuran SELESAI/BELUM, disusun peratus bayaran terendah dulu) — fokus kepada murid yang perlu tindakan admin, bukan murid yang dah elok |
| v1.14 | Jun 2026 | Tukar "Kutipan per Bulan" chart dan ACTIVE_BULAN (getTiadaBayarDanKonsisten) daripada hardcoded 6 bulan kepada dinamik — auto-extend ikut bulan kalendar semasa (getCurrentMonthNum()), elak bulan akan datang yang belum bermula dikira sebagai wajib bayar |
| v1.15 | Jun 2026 | Tambah butang "↻ Muat Semula" dalam admin dashboard (panggil semula getAdminDashboard tanpa logout); fix auto-logout bila page refresh — session kini disimpan dalam localStorage dan dipulihkan automatik, keluar hanya bila tekan "Log Keluar" |
| v1.16 | Jun 2026 | Fix bug: restore session (localStorage, v1.15) gagal untuk role admin selepas F5 — punca: restore code jalan synchronous sebelum #page-admin wujud dalam DOM (element tu selepas tag </script>); fix bungkus restore logic dalam DOMContentLoaded |
| v1.17 | Jun 2026 | Hapuskan flash page-login semasa F5 restore session — sorok page-login synchronous (inline script) sebelum paint jika localStorage ada sesi tersimpan, loading overlay kekal terbuka sehingga restore data selesai (bukan ikut timer 2.5s sedia ada); tambah safety-net 12s fallback ke page-login kalau restore gagal/timeout supaya skrin tak kekal kosong |
| v1.18 | Jun 2026 | Fix durable: tab DAFTAR UPKK kini dibaca melalui lookup header dinamik (buildColDaftar) bukan index tetap hardcoded — soalan baru ditambah ke Form eDaftar di masa depan (tak kira kedudukan) tidak lagi akan rosakkan sistem secara senyap seperti isu v1.17 |
| v1.19 | Jun 2026 | Auto-kemas Google Form eBayar: tambah `kemasFormEbayar()` + trigger `onEbayarUPKKSubmit` (pada spreadsheet UPKK utama, berbeza dari `onEdaftarFormSubmit` yang pada Form eDaftar) — bila ibu bapa submit bayaran, nama disingkir automatik dari checkbox form bulan berkenaan; butang manual via endpoint `kemasFormEbayar` disediakan untuk penggunaan admin |
| v1.20 | Jun 2026 | (ChatGPT) Improve admin dashboard: action panel dark navy dengan 3 kad klikable (Belum Bayar, Tiada Bayar, Sebahagian), kad bulan Status Bulanan kini klikable (openAdminMonth()) terus jump ke Senarai Bayaran dengan filter, progress bar dalam setiap kad bulan, fail test baru tests/admin-dashboard.test.js |
| v1.21 | Jun 2026 | UI Batch 1 — 4 penambahbaikan admin panel: (1) sorting Senarai Bayaran (terbaru/nama/tertinggi, cache tanpa API call semula), (2) progress bar % kutipan dalam Status Bulanan dengan warna threshold (merah <30%, oren 30–69%, hijau ≥70%), (3) badge murid baru 🔔 dalam topbar (defensive — res.muridBaru \|\| [], sedia untuk backend), (4) dark mode toggle 🌙/☀️ scoped pada #page-admin.adm-dark dengan localStorage persist |
---

## ⚠️ Known Technical Debt

- **Hardcoded year (2026)**: `TAB`, `FORM_EDIT_IDS`, `CUTOFF_MS` dalam Code.gs
  semua hardcode tahun 2026. Perlu manual update setiap tahun sebelum
  1 Januari. Lihat comment block di Code.gs baris ~10 untuk checklist penuh.
- **Inconsistent date-filtering**: Hanya `getTiadaBayarDanKonsisten()` yang
  filter ikut bulan semasa (`getCurrentMonthNum()`). Fungsi lain
  (`getDashboard`, `getAdminDashboard`, `submitBayaran`) proses semua 12
  bulan tanpa validate tarikh — bergantung sepenuhnya pada input client/trigger.

---

*Sistem ini dibangunkan menggunakan Google Workspace (Google Forms, Google Sheets, Google Docs, Google Apps Script) untuk kemudahan pengurusan kelas UPKK Bahasa Arab SRA Paya Rumput.*
