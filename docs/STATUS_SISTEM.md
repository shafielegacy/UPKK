# Status Sistem UPKK SL

Kemas kini terakhir: 29 Disember 2026

Rekod ringkas untuk penyelenggara (manusia atau AI). Fail ini repo awam, jadi **tiada** token, kata laluan, ID spreadsheet, nombor telefon, data murid atau butiran had keselamatan.

## Komponen

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| Portal (frontend) | GitHub Pages, repo ini | Link parent tidak berubah |
| Backend 2026 (Legacy) | Projek GAS **UPKK**, deployment V70 | Jangan deploy HEAD editor ke V70; HEAD bukan kod V70 |
| Backend 2027 (Native) | Projek GAS **UPKK SL - Native eDaftar 2027**, V41 | Satu deployment aktif sahaja |
| Data | Google Sheets rasmi UPKK (akaun upkksl) | Jangan tukar dengan BACKUP |

## Log perubahan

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
- Perlu diperbaiki: Semak/Tukar mengambil ±20–25 saat.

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
Disahkan dalam audit 29 Dis 2026.

Fungsi belum siap:
1. Resit 2027 dalam dashboard parent: PDF resit sudah dijana dan di-e-mel oleh AutoCrat "UPKK SL Native eBayar" (disahkan), tetapi dashboard parent hanya papar nombor resit; butang Resit hanya untuk sesi 2026. Perlu pautan muat turun resit 2027.
2. Resit untuk keluarga yang berkongsi e-mel kelas: perlu e-mel berasingan dahulu.
3. Log masuk Google untuk parent, ikut susunan:
   a. ✅ SIAP 29 Dis 2026: menu Tukar E-mel dalam Admin.
   b. Tukar e-mel bukan Gmail dan rekod yang guna e-mel founder kepada Gmail penjaga sendiri.
   c. Google sign-in parent (QA dahulu), cara lama kekal sebagai sandaran 2 minggu.
   d. Matikan cara lama.
4. Admin sesi 2026: Pengurusan Murid dan Scan Duplikat MyKid masih terkunci (bergantung pada pengesahan Admin OTP lama); perlu disambung kepada log masuk Admin Google.
5. Admin sesi 2027: tiada menu Scan Duplikat MyKid (semakan MyKid semasa eDaftar sudah ada).

Kemas dan buang:
6. Admin: buang laluan OTP dan kata laluan (Google sign-in sudah disahkan berfungsi), kemudian buang kolum PASSWORD.
7. HEAD GAS Legacy masih ada fail QA dan Code.gs berbeza daripada V70. Jangan deploy HEAD. Trigger eBayar 2026 bergantung pada HEAD; kemaskan hanya selepas tunggakan 2026 selesai.
8. Graf Kutipan sesi 2026 memaparkan Dis 2026, sedangkan Dis 2026 dikira sesi 2027.
9. Data lama tab admin = kolum PASSWORD lama (disahkan); dibuang bersama item 6. Kolum EMAIL kekal sebagai senarai Admin yang dibenarkan.

## Peraturan kerja
- Baca fail ini dan README sebelum ubah kod.
- Tiada push, deploy atau ubah data live tanpa arahan jelas daripada Burn.
- Setiap deployment GAS mesti ada Description yang jelas.
- Laporan QA: PASS, FAIL dan NOT VERIFIED diasingkan.
