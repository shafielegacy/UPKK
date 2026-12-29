# Status Sistem UPKK SL

Kemas kini terakhir: 29 Disember 2026

Rekod ringkas untuk penyelenggara (manusia atau AI). Fail ini repo awam, jadi **tiada** token, kata laluan, ID spreadsheet, nombor telefon, data murid atau butiran had keselamatan.

## Komponen

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| Portal (frontend) | GitHub Pages, repo ini | Link parent tidak berubah |
| Backend 2026 (Legacy) | Projek GAS **UPKK**, deployment V70 | Jangan deploy HEAD editor ke V70; HEAD bukan kod V70 |
| Backend 2027 (Native) | Projek GAS **UPKK SL - Native eDaftar 2027**, V39 | Satu deployment aktif sahaja |
| Data | Google Sheets rasmi UPKK (akaun upkksl) | Jangan tukar dengan BACKUP |

## Log perubahan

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
- FAIL (berulang): popup Google Admin kadang-kadang tersangkut atau terbatal; borang OTP muncul sebagai sandaran.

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
   a. Butang "Tukar E-mel Penjaga" dalam Admin (kemas kini semua tab serentak, dengan log; sahkan permintaan dari nombor telefon dalam rekod).
   b. Tukar e-mel bukan Gmail dan rekod yang guna e-mel founder kepada Gmail penjaga sendiri.
   c. Google sign-in parent (QA dahulu), cara lama kekal sebagai sandaran 2 minggu.
   d. Matikan cara lama.
4. Admin sesi 2026: Pengurusan Murid dan Scan Duplikat MyKid masih terkunci (bergantung pada pengesahan Admin OTP lama); perlu disambung kepada log masuk Admin Google.
5. Admin sesi 2027: tiada menu Scan Duplikat MyKid (semakan MyKid semasa eDaftar sudah ada).

Kemas dan buang:
6. Admin: buang laluan OTP dan kata laluan selepas Google sign-in stabil (siasat popup Google yang tersangkut dahulu), kemudian buang kolum PASSWORD.
7. HEAD GAS Legacy masih ada fail QA dan Code.gs berbeza daripada V70. Jangan deploy HEAD. Trigger eBayar 2026 bergantung pada HEAD; kemaskan hanya selepas tunggakan 2026 selesai.
8. Graf Kutipan sesi 2026 memaparkan Dis 2026, sedangkan Dis 2026 dikira sesi 2027.
9. Data lama tab admin = kolum PASSWORD lama (disahkan); dibuang bersama item 6. Kolum EMAIL kekal sebagai senarai Admin yang dibenarkan.

## Peraturan kerja
- Baca fail ini dan README sebelum ubah kod.
- Tiada push, deploy atau ubah data live tanpa arahan jelas daripada Burn.
- Setiap deployment GAS mesti ada Description yang jelas.
- Laporan QA: PASS, FAIL dan NOT VERIFIED diasingkan.
