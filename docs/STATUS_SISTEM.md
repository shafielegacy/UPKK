# Status Sistem UPKK SL

Kemas kini terakhir: 2 Januari 2027

Rekod ringkas untuk penyelenggara (manusia atau AI). Fail ini repo awam, jadi **tiada** token, kata laluan, ID spreadsheet, nombor telefon, data murid atau butiran had keselamatan.

## Komponen

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| Portal (frontend) | GitHub Pages, branch `pages/frontend-v1.34` (LIVE commit f5ae450) | Link parent tidak berubah. `master` = dokumentasi + salinan rujukan kod |
| Backend 2026 (Legacy) | Projek GAS **UPKK**, deployment V70 | Jangan deploy HEAD editor ke V70; HEAD bukan kod V70. Trigger eBayar 2026 berjalan atas HEAD |
| Backend 2027 (Native) | Projek GAS **UPKK SL - Native eDaftar 2027**, V52 | Satu deployment aktif sahaja. Rollback ikut log di bawah |
| Data | Google Sheets rasmi UPKK (akaun upkksl) | Jangan tukar dengan BACKUP |

### Fail GAS Native baharu (salinan rujukan dalam `gas/` repo ini)
| Fail | Fungsi | Laluan `doPost` (action) |
| --- | --- | --- |
| `TukarEmel2027.gs` | Tukar E-mel Penjaga (Admin) + e-mel pengesahan | `pagesTukarEmel2027` |
| `AdminMuridDuplikat.gs` | Pengurusan Murid 2026, Scan Duplikat MyKid 2026/2027, ringkasan tunggakan 2026 untuk banner parent | `pagesAdminMurid2026` |
| `Resit2027.gs` | Resit bulanan 2027 untuk parent (kunci sementara + muat turun PDF) | `pagesResit2027` |

Tampalan kecil pada fail sedia ada (tiada dalam repo):
- `NativeCore.gs` → `doPost`: 3 baris laluan baharu di atas.
- `NativeParentExistingLogin2027.gs` → respons login parent 2027 tambah `tunggakan2026` dan `receipts2027` (hanya selepas identiti disahkan).

Ujian: `node tests/<fail>.test.js` (mock spreadsheet; tidak menyentuh data sebenar).

## Keputusan Burn (wajib dipatuhi)
- **Admin:** log masuk Google sahaja. OTP dan kata laluan Admin akan dibuang (lihat Tertunggak).
- **Parent:** kekal e-mel + 6 digit terakhir telefon buat masa ini. Google sign-in parent selepas semua e-mel dibetulkan.
- **E-mel penjaga yang diterima:** Gmail atau DELIMa `@moe-dl.edu.my` (disahkan boleh Google sign-in). `@moe.gov.my`, Yahoo dan e-mel kerajaan lain perlu ditukar.
- **Tunggakan 2026 dikutip, tetapi TIADA sekatan.** UPKK tidak mengunci pendaftaran atau eBayar 2027 kerana tunggakan (berbeza dengan SPKM). Banner parent adalah makluman sahaja.
- **Tukar e-mel penjaga** hanya jika permintaan datang dari nombor WhatsApp yang sama dengan rekod (semak 4 digit akhir dalam skrin Semak).
- Sebahagian rekod 2027 menggunakan e-mel peribadi pengasas; rekod tersebut perlu ditukar ke e-mel penjaga sebenar sebelum Google sign-in parent.

## Log perubahan

### 2 Jan 2027: Jadual murid 2027 + kad Tarik Diri (LIVE, frontend f5ae450)
- **Senarai Murid** (Admin → Pengurusan Murid · 2027): jadual Tahun 3/4/5/Jumlah × Bersemuka/Online/Jumlah. Setiap petak boleh ditekan untuk menapis senarai; dropdown tahun dan mod, petak aktif dan Jana PDF ikut sama. Bilangan ikut carian nama.
- Jadual ini menggantikan 3 kad bilangan yang dilancarkan lebih awal pada hari yang sama (bec2c52).
- **Kiraan:** `APPROVED 2027` sahaja. Mod dibaca tanpa mengira huruf besar/kecil. Rekod ujian DUMMY tidak dikira, disenaraikan atau dimasukkan dalam PDF: `registration_kind` DUMMY jika pelayan menghantarnya, atau nama murid dan nama penjaga kedua-duanya bermula "DUMMY".
- Murid tanpa mod atau di luar Tahun 3–5 disebut pada baris "X daripada Y murid diluluskan".
- **Dashboard Utama 2027:** kad **Tarik Diri** ditambah supaya jumlah kad sama dengan jumlah permohonan. Kiraan datang daripada senarai permohonan, bukan ringkasan pelayan. Kad "Status lain" hanya muncul jika ada status yang tidak dikenali.
- Tarik Diri tidak dikira dalam diluluskan, senarai murid, belum bayar dan peringatan.
- **Belum diputuskan:** "Kutipan disahkan" masih mengira yuran pendaftaran rekod Tarik Diri. Jangan ubah kutipan atau GAS sehingga ada keputusan tentang pemulangan yuran.
- Frontend sahaja (`admin-2027.js`); GAS dan spreadsheet tidak disentuh. `?v=` dan `CACHE_NAME`: `20270102-jadualmurid`.
- Rollback: frontend bec2c52 (versi 3 kad) atau 9b16865 (sebelum kad).

QA:
- PASS (mock): setiap petak sama dengan bilangan nama dalam senarai, melalui petak dan dropdown, dengan dan tanpa carian, pada 375px dan 1024px; PDF ikut senarai; 375px tanpa scroll mendatar.
- PASS (mock): jumlah kad Dashboard sama dengan jumlah permohonan; kutipan tidak berubah; muat semula, log keluar, mod gelap dan tab Permohonan berfungsi.
- PASS: 9 fail ujian repo.
- PASS (live): fail di portal sama dengan commit f5ae450.
- NOT VERIFIED: paparan dengan login Admin sebenar, telefon fizikal, kod GAS live bagi laporan dan peringatan (hanya salinan rujukan disemak).

### 2 Jan 2027: Butang yuran Januari 2027 boleh ditekan (LIVE, frontend 9b16865)
- **Masalah:** dalam dashboard parent 2027, kad Januari memaparkan "BELUM TERSEDIA" dan butang **Semak / bayar yuran** tidak berbuat apa-apa bila ditekan.
- **Punca:** semua kad bulan 2027 selain bulan pertama menggunakan kelas `na`. CSS global `.yc.na` ada `pointer-events:none`, jadi klik tidak sampai ke butang. Tarikh buka bulan dan GAS bukan puncanya.
- **Pembetulan** (`parent-existing-2027.js`):
  - Kelas `na` kini hanya untuk kad tanpa tindakan. CSS global `.yc.na` tidak diubah kerana digunakan di tempat lain.
  - Bulan yang sudah dibuka memaparkan **SEMAK STATUS** sehingga pelayan memberi status sebenar. Bulan akan datang kekal BELUM TERSEDIA tanpa butang.
  - Jika borang tidak dapat dibuka, parent nampak mesej; tiada lagi klik senyap.
- `?v=` dan `CACHE_NAME` dinaikkan ke `20270102-yuranjan`.
- Tidak disentuh: GAS, spreadsheet, aliran Legacy 2026, tunggakan 2026 dan kawalan bayaran berganda.
- **Had sedia ada:** respons login tidak membawa status bulanan, jadi badge bermula dengan SEMAK STATUS setiap kali login sehingga parent menekan butang. Lihat Tertunggak.
- Rollback: frontend c851027.

QA:
- PASS (mock): klik sebenar membuka borang pada PC dan lebar telefon 375px; PIN salah, penolakan pelayan dan jenis fail salah memaparkan mesej; hantar dua kali menghasilkan satu permintaan sahaja.
- PASS (mock tarikh): 2 Jan, 31 Jan 23:59, 1 Feb dan 15 Feb. Januari kekal boleh ditekan, Februari dibuka pada 1 Feb, bulan selepasnya tertutup.
- PASS (mock): butang banner tunggakan 2026 masih dipaparkan; 9 fail ujian repo lulus.
- PASS (live): fail di portal sama dengan commit; klik butang Januari membuka borang tanpa ralat JS (respons pelayan dimock).
- NOT VERIFIED: sebut harga dan hantar slip Januari melalui GAS live, dashboard 2026 dengan login sebenar, telefon fizikal.

### 29 Dis 2026 (malam, akhir): Menu hamburger + popup Muat Versi Baru (LIVE, frontend c851027)
- **Telefon/iPad (<1100px):** togol Sesi 2026|2027 dan butang **☰ Menu** dalam header Admin; bar menu mendatar disorok. ☰ buka laci dari kiri (animasi), 13 menu menegak dengan ikon, tutup bila pilih menu / ✕ / tekan luar / Esc. Label butang tunjuk menu semasa. Nav asal dipindah (handler kekal). PC: sidebar tidak berubah.
- **Popup "Muat Versi Baru"** (semua pengguna: parent & Admin) di tengah skrin bila service worker baharu mengambil alih; butang Muat Versi Baru (reload) / Nanti dahulu. Tidak muncul pada pemasangan pertama. App semak versi baharu bila dibuka semula dari latar belakang. Pengguna yang masih guna index lama akan dapat popup ini mulai kemas kini seterusnya.
- QA: PASS (kotak selebar telefon 412px dalam Chrome): laci 13 menu, bar mendatar tersorok, popup versi baharu muncul sebenar semasa ujian. NOT VERIFIED: peranti fizikal iPad/telefon oleh Burn.
- Rollback: frontend 1bb9c73.

### 29 Dis 2026 (malam): Admin Google sahaja (LIVE, Native V52, frontend 834b879)
- Laluan OTP e-mel Admin (`requestAdminV2Otp`, `verifyAdminV2Otp`) dibuang daripada router `pagesAdminNativeV2ProductionPost_`; fungsi itu kini terus menolak.
- `loginAdminV2` dan `upkkAdminV2Identity_` (kata laluan) ditutup; kod Native tidak lagi membaca kolum PASSWORD.
- `upkkAdminV2Auth_` kini hanya menerima sesi `method: GOOGLE` (sesi lama OTP/kata laluan ditolak).
- Frontend: butang/medan OTP dibuang; mesej gagal Google tidak lagi tawar OTP.
- Tab `ADMIN UPKK`: nilai kolum PASSWORD dikosongkan (B2:B3). Kolum dan pengepala dikekalkan supaya kedudukan EMAIL (A) dan NAMA (C) tidak berubah untuk Legacy V70 dan Native.
- Akaun Admin: 2 e-mel dalam kolum EMAIL (Google sign-in).
- QA: PASS laluan OTP ditolak live; PASS sesi Google sedia ada masih sah selepas V52 dan selepas PASSWORD dikosongkan; PASS ujian repo.
- NOT VERIFIED: log masuk Google baharu selepas V52 (dibuat oleh Burn esok/sesi seterusnya).
- Rollback: Native V51, frontend 449c6a2. (Kata laluan lama tidak disimpan; jangan dipulihkan.)

### 29 Dis 2026 (malam): Fungsi pengasas dalam Admin (LIVE, Native V46–V50, frontend 6e028b2)
Fail GAS baharu (salinan rujukan dalam `gas/`): `LogAktiviti2027.gs`, `ProfilMurid2027.gs`, `LaporanBulanan2027.gs`, `KempenAdmin2027.gs`, `BayaranTunai2027.gs`. Laluan baharu dalam `NativeCore.gs` doPost: `pagesLogAktiviti2027`, `pagesProfilMurid2027`, `pagesLaporan2027`, `pagesKempenAdmin2027`, `pagesBayaranTunai2027`. Semua perlu sesi Admin (`rf27AdminAuth_`).

| Menu | Versi | Fungsi | Tulis data? |
|---|---|---|---|
| Log Aktiviti | V46 | Tab `LOG_AKTIVITI_ADMIN`: log masuk/keluar Google, tukar e-mel, lulus/tolak 2027, yuran, polisi, WhatsApp manual, bayaran tunai | Tab log sahaja |
| Profil Murid | V47 | Cari nama/e-mel → keluarga: anak 2026 + yuran Jan–Nov, permohonan 2027, eBayar 2027. MyKid/telefon 4 digit akhir sahaja | Tidak |
| Laporan Bulanan | V48 | PDF bulanan (dijana dalam pelayar): 2026 Jan–Nov, 2027 mula Dis 2026 | Tidak |
| Kempen WhatsApp | V49 | 2026: status tab `KempenUPKK` (suis HIDUP/STOP tidak diubah dari Admin). 2027: senarai keluarga belum bayar + mesej cadangan, Admin tekan Hantar sendiri | Log klik sahaja |
| Bayaran Tunai | V50 | Rekod tunai sesi 2027 ke `NATIVE_EBAYAR` (KAEDAH CASH, SELESAI, resit ikut turutan, AutoCrat jana PDF) | **Ya** |

Patch dalam GAS (tiada dalam repo): log dalam `finishAdminGoogleV23`, `logoutAdminV2`, `decideAdminV2Application`, `saveAdminV2Fees`, `saveAdminV2Policy`.

Kawalan Bayaran Tunai: guna `upkkNeQuoteCore_` sedia ada (bulan mesti BELUM BAYAR dan sudah dibuka, tiada PENDING/SELESAI lain, bulan pertama semasa daftar dikira), amaun tidak boleh ditaip, LockService, semakan selepas tulis, status belum pasti → butang dikunci, jangan rekod semula. Sesi 2026 tidak disentuh.

QA:
- PASS: ujian mock GAS baharu (log 6, profil 9, laporan 11, kempen 8, tunai 12).
- PASS (backend live, baca sahaja): profil "raisha" 1 keluarga tanpa MyKid penuh/URL slip; laporan Dis 2026 94 murid, 76 sudah, kutipan RM3,800; Nov 2026 tunggakan kumulatif RM16,040 (sama dengan dashboard); kempen 2026 21 DIJADUALKAN, suis HIDUP; 2027 Dis 16 keluarga/18 anak belum bayar; tunai: senarai 94 murid, sebut harga Dis betul, bulan akan datang ditolak.
- NOT VERIFIED: paparan UI semua menu baharu oleh Burn; PDF laporan dibuka; rekod tunai sebenar + resit AutoCrat (perlu GO Burn, menulis data rasmi).
- Rollback: Native V45, frontend 87f7fc6.
- Susulan: popup animasi tengah skrin semasa memuatkan (frontend 34333bd); PDF laporan berbilang halaman dibetulkan — sebelum ini semua halaman memaparkan halaman 1 (frontend 449c6a2); Native V51: mesej peringatan 2027 ada 5 gaya ayat bergilir.
- Akaun Admin aktif (tab ADMIN UPKK): 2 akaun.

### 29 Dis 2026 (malam): Togol sesi + sesi Admin kekal (LIVE, frontend 87f7fc6)
- Pemilih sesi Admin kini togol **Sesi 2026 | Sesi 2027** di bahagian atas sidebar (select lama disorok, dikekalkan untuk keserasian).
- Sesi Admin kekal selepas refresh:
  - Disimpan dalam `sessionStorage` sahaja (hilang bila tab ditutup, tidak dikongsi antara tab).
  - Had keras 30 minit dari masa log masuk; tidak dilanjutkan oleh refresh.
  - Sebelum dipulihkan, token disahkan dengan pelayan (semakan ringan, tiada data dibaca atau ditulis). Token tak sah: terus ke skrin log masuk.
  - Log keluar atau sesi tamat memadam simpanan serta-merta. Pelayan tetap mengesahkan setiap permintaan.
- Rollback: frontend 612efd2.

### 29 Dis 2026 (petang): Resit 2027, graf Kutipan, label banner (LIVE)
- **Resit bulanan 2027 untuk parent:** seksyen "Resit Bayaran Bulanan 2027" dalam dashboard 2027 dengan butang Muat turun PDF. Menu "Resit Digital" sesi 2027 kini membawa ke seksyen ini.
  - Selamat: hanya resit SELESAI milik anak parent (e-mel + MyKid). Kunci rawak 30 minit; ID fail Drive tidak didedahkan; fail kekal PRIVATE.
- **Graf Kutipan 2026** kini berhenti pada November (Dis 2026 = sesi 2027).
- **Banner tunggakan:** label "murid sesi 2026" + panduan "Pilih nama ini dalam borang eBayar" (anak 2026 dan 2027 boleh berbeza).
- GAS V45 (rollback V44). Frontend LIVE commit 2ba89af (rollback 85e59c4).

QA:
- PASS: resit sebenar (DIS 2026, UPKK-M-2026-0001) disenaraikan dan dimuat turun sebagai PDF sah (278 KB); kunci palsu ditolak.
- PASS: 9 semakan `tests/resit-2027-gas.test.js` (resit orang lain tidak dipaparkan, ID Drive tersembunyi).
- PASS: portal live memuatkan versi baharu tanpa ralat console.
- PASS: muat turun resit dalam login parent sebenar (PDF 285 KB, `Resit UPKK-M-2026-0001.pdf`).
- PASS: graf Kutipan 2026 dalam Admin kini 'Jan–Nov 2026', tiada bar Dis.
- Susulan: ikon menu Tukar E-mel dibetulkan (petak kosong) dan `v2-portal.css` yang tidak dirujuk dibuang (frontend 612efd2).

### 29 Dis 2026: Banner tunggakan 2026 + DELIMa (LIVE)
- Dashboard parent 2027 memaparkan **banner makluman** tunggakan yuran 2026 (jumlah RM, bulan per anak, butang ke kad bulan 2026).
- **Makluman sahaja.** Keputusan Burn: UPKK TIDAK mengunci pendaftaran atau eBayar 2027 kerana tunggakan (berbeza dengan SPKM). Jangan tambah sekatan tanpa arahan.
- Data tunggakan dihantar bersama respons login parent 2027 sedia ada (selepas identiti disahkan); cache 5 minit.
- Tukar E-mel kini menerima e-mel baharu **@moe-dl.edu.my (DELIMa)** selain Gmail; @moe.gov.my masih ditolak.
- Banner ada butang **💳 Bayar <bulan>** untuk setiap bulan tertunggak, terus ke borang eBayar 2026 bulan tersebut (aliran Legacy, satu bulan satu slip). Berfungsi walaupun parent log masuk 2027 sahaja (no. telefon 2026 berbeza).
- GAS V44 (rollback V43). Frontend LIVE commit 5dccafe (rollback 2253ad8).

QA:
- PASS: tunggakan contoh RM440 Jan–Nov sama dengan mesej Kempen; e-mel tanpa tunggakan → tiada banner; cache 0.05 s.
- PASS: 15 semakan ujian Tukar E-mel (termasuk DELIMa diterima, moe.gov.my ditolak).
- PASS: portal live memuatkan versi baharu tanpa ralat console.
- PASS: banner dipaparkan dalam login parent sebenar (RM400, 10 bulan); 10 butang Bayar dipetakan tepat ke borang bulan masing-masing.

### 29 Dis 2026: Fasa 2 Admin (LIVE)
- **Pengurusan Murid 2026** kini berfungsi (baca sahaja): murid, penjaga, e-mel, 4 digit akhir telefon, kad yuran Jan–Nov ✓/✗, tapis "Ada tunggakan", jumlah tunggakan (RM40/bulan). Kiraan sama dengan Status Bulanan.
- **Scan Duplikat MyKid** untuk 2026 dan 2027 (2027 tidak kira permohonan ditolak). Keputusan dalam popup 3D.
- Ayat "Admin OTP" dibuang daripada skrin 2026; tiada lagi skrin "terkunci".
- Tukar E-mel lebih laju (V42): setiap tab dibaca sekali.
- GAS: V42 (laju), V43 (`AdminMuridDuplikat.gs`). Rollback: V42 / V41. Frontend LIVE commit 2253ad8 (rollback 8e949ac).

QA:
- PASS: Pengurusan Murid 2026 — 100 murid, 91 ada tunggakan, RM16,040 (sama dengan jumlah BELUM Status Bulanan).
- PASS: Scan Duplikat 2026 (100 rekod, 0 duplikat) dan 2027 (95 rekod, 0 duplikat).
- PASS: Semak Tukar E-mel 7.4 saat (sebelum ±25 saat).
- PASS: 3 ujian repo termasuk `tests/tukar-emel-gas.test.js` (13 semakan).

### 29 Dis 2026: Tukar E-mel Penjaga (LIVE)
- Menu baharu Admin **✉ Tukar E-mel**: Semak (penjaga, murid, 4 digit akhir telefon, kiraan per tab) → Tukar.
- Tukaran serentak dalam 17 tab: DAFTAR UPKK, 12 tab yuran 2026, NATIVE_EDAFTAR_2027, NATIVE_EBAYAR, REFERRAL_2027, REFERRAL_KOD_2027.
- Kawalan: Admin sahaja; e-mel baharu mesti Gmail; disekat jika e-mel baharu milik penjaga lain; lock; semakan selepas simpan; pulih automatik jika gagal; log dalam tab `TUKAR_EMEL_LOG`.
- E-mel pengesahan HTML (header UPKK) ke e-mel baharu + notis keselamatan ke e-mel lama.
- Popup 3D beranimasi untuk sahkan, menyimpan, berjaya dan ralat.
- Peraturan: tukar hanya jika permintaan dari nombor telefon dalam rekod (semak 4 digit akhir).
- GAS: V40 (fungsi), V41 (e-mel pengesahan). Rollback: V40, V39. Frontend LIVE commit 8e949ac (rollback 2d93fd6).

QA:
- PASS: ujian A (e-mel milik keluarga lain disekat), B (tukar 5 rekod), C (pulih; 95 baris sama 100% dengan snapshot asal).
- PASS: tukaran sebenar pertama (penjaga e-mel bukan Gmail) dengan kedua-dua e-mel dihantar.
- Diperbaiki V42: Semak kini ±7 saat.

### 29 Dis 2026: Fasa 1 (keselamatan & kemas)
- `v2-portal.html` dan 5 fail JS yang hanya digunakannya dibuang dari branch Pages; redirect `?v2=1` dibuang; cache SW dinaikkan ke 20261229. LIVE di `pages/frontend-v1.34` (commit 2d93fd6). Rollback: aa6b17a.
- Kolum PASSWORD tab admin: tidak dibaca oleh Legacy V70. Native masih ada laluan login kata laluan Admin, tetapi disekat dalam mod PRODUCTION. Kolum akan dibuang selepas laluan OTP/kata laluan Admin dibuang dari kod.
- Fail QA dalam HEAD GAS Legacy TIDAK dibuang: Code.gs HEAD bergantung padanya, dan trigger `onEbayarUPKKSubmit` berjalan atas HEAD.

Keputusan Burn:
- Admin: Google sign-in sahaja. OTP dan kata laluan Admin akan dibuang selepas Google sign-in stabil.
- Parent: kekal e-mel + 6 digit telefon buat masa ini. Google sign-in parent dirancang kemudian (lihat Tertunggak).

QA:
- PASS: `v2-portal.html` kini 404; `?v2=1` kekal di portal biasa; tiada ralat console.
- PASS: log masuk Admin dan dashboard selepas perubahan.
- PASS: 2 ujian dalam repo.
- PASS: Google sign-in Admin berfungsi. Kes "tersangkut" berpunca daripada popup Google yang tersorok di belakang tetingkap lain, bukan pepijat.

### 29 Dis 2026: Audit fungsi (read-only, tiada perubahan kod)
Semakan repo, kedua-dua projek GAS dan portal live (termasuk dashboard Admin).

QA:
- PASS: log masuk Admin (Google) dan dashboard sesi 2026 serta 2027 dimuatkan.
- PASS: skrin Jemputan WhatsApp 2027 dimuatkan dan status dibaca (penghantaran tidak diuji).
- PASS: job AutoCrat resit bulanan 2027 aktif; PDF dijana dan e-mel dihantar kepada penjaga (trigger masa).
- NOT VERIFIED: data lama dalam tab admin (spreadsheet tidak dibuka).


### 24 Dis 2026: Keselamatan backend 2027
- Fungsi admin dalaman dikunci supaya tidak boleh dipanggil dari luar (V38).
- Had cubaan log masuk penjaga 2027 diperketat (V39, LIVE). Rollback: V38, atau V37 untuk sebelum semua perubahan.
- Deployment lama yang tidak digunakan diarkibkan, dalam kedua-dua projek GAS.
- Parent tidak nampak perubahan: link, halaman dan cara log masuk kekal.

QA:
- PASS: ujian log masuk salah serentak disekat dengan betul.
- PASS: execution selepas perubahan semua Completed.
- PASS: portal dan eDaftar live dimuatkan.
- NOT VERIFIED: log masuk Admin dashboard dan butang WhatsApp admin.

### 24 Dis 2026: Peringatan WhatsApp tunggakan yuran 2026
- Fail baharu `KempenUPKK2027.gs` dalam projek Native 2027. Dijalankan oleh trigger masa (Head), tanpa redeploy.
- Senarai dan status mesej disimpan dalam tab `KempenUPKK` dalam spreadsheet rasmi. Suis HIDUP/STOP ada dalam tab itu.
- Sebelum setiap mesej, sistem semak rekod bayaran bulanan 2026:
  - semua bulan sudah dibayar: dilangkau
  - sebahagian sudah dibayar: ditahan untuk semakan manual
  - belum bayar langsung: dihantar
- Hantar perlahan-lahan pada waktu siang sahaja, dengan had harian, untuk elak nombor WhatsApp disekat.
- Tiada cubaan semula automatik jika gagal.

## Tertunggak
Kemas kini 2 Jan 2027.

Siap 29 Dis 2026: Tukar E-mel Penjaga, Pengurusan Murid 2026, Scan Duplikat 2026/2027, banner tunggakan 2026 + butang Bayar, resit bulanan 2027 untuk parent, graf Kutipan tanpa Dis, buang v2-portal.

Seterusnya (ikut keutamaan):
1. ✅ **Fungsi pengasas dalam Admin** (29 Dis malam). Baki: QA UI oleh Burn + rekod tunai pertama.
2. ✅ **Admin:** OTP dan kata laluan ditutup, nilai PASSWORD dikosongkan (29 Dis malam).
   - ✅ Popup "Muat Versi Baru" siap (29 Dis malam).
3. **Google sign-in parent:**
   a. ✅ menu Tukar E-mel.
   b. Tukar baki e-mel bermasalah (Yahoo, @moe.gov.my, @dvs.gov.my, rekod guna e-mel Syafie Legacy / pengasas) — senarai WhatsApp telah dihantar kepada parent 29 Dis 2026.
   c. Google sign-in parent (QA dahulu), cara lama kekal sebagai sandaran 2 minggu.
   d. Matikan cara lama.
4. *(cadangan)* **Tukar No. Telefon Penjaga** dalam Admin — kes parent dengan no. telefon 2026 berbeza daripada 2027.
5. Resit untuk keluarga yang berkongsi e-mel kelas: perlu e-mel berasingan dahulu.
6. **Status yuran bulanan 2027 dalam respons login (GAS)** supaya badge terus menunjukkan status sebenar, bukan SEMAK STATUS. Kerja berasingan, belum dimulakan.
7. **Yuran pendaftaran rekod Tarik Diri dalam "Kutipan disahkan"**: tunggu keputusan sama ada dipulangkan, kemudian baru ubah kiraan (GAS).

Kemas (berisiko, jangan tergesa):
8. HEAD GAS Legacy masih ada fail QA dan Code.gs berbeza daripada V70. Jangan deploy HEAD. Kemaskan hanya selepas tunggakan 2026 selesai.

## Peraturan kerja
- Baca fail ini dan README sebelum ubah kod.
- Kerja baharu: branch `qa/...` dahulu → ujian → GO Burn → merge ke `pages/frontend-v1.34` / deploy GAS versi baharu atas deployment sedia ada.
- Sebelum deploy GAS, bandingkan HEAD dengan versi live (Project history) supaya tiada kod lain ikut naik.
- Naikkan `?v=` fail JS dalam `index.html` dan `CACHE_NAME` dalam `sw.js` setiap kali frontend berubah.
- Fungsi QA sementara dalam GAS mesti dibuang sebelum deploy.
- Tiada push, deploy atau ubah data live tanpa arahan jelas daripada Burn.
- Setiap deployment GAS mesti ada Description yang jelas.
- Laporan QA: PASS, FAIL dan NOT VERIFIED diasingkan.
