# Status Sistem UPKK SL

Kemas kini terakhir: 24 Disember 2026

Rekod ringkas untuk penyelenggara (manusia atau AI). Fail ini repo awam, jadi **tiada** token, kata laluan, ID spreadsheet, nombor telefon, data murid atau butiran had keselamatan.

## Komponen

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| Portal (frontend) | GitHub Pages, repo ini | Link parent tidak berubah |
| Backend 2026 (Legacy) | Projek GAS **UPKK**, deployment V70 | Jangan deploy HEAD editor ke V70; HEAD bukan kod V70 |
| Backend 2027 (Native) | Projek GAS **UPKK SL - Native eDaftar 2027**, V39 | Satu deployment aktif sahaja |
| Data | Google Sheets rasmi UPKK (akaun upkksl) | Jangan tukar dengan BACKUP |

## Log perubahan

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
1. Resit untuk keluarga yang berkongsi e-mel kelas: perlu e-mel berasingan dahulu.
2. Kemas data lama dalam tab admin (perlu disahkan tidak lagi digunakan).
3. Buang halaman `v2-portal.html` yang lama daripada repo ini.
4. Log masuk Google untuk parent: tunggu e-mel penjaga dibetulkan.

## Peraturan kerja
- Baca fail ini dan README sebelum ubah kod.
- Tiada push, deploy atau ubah data live tanpa arahan jelas daripada Burn.
- Setiap deployment GAS mesti ada Description yang jelas.
- Laporan QA: PASS, FAIL dan NOT VERIFIED diasingkan.
