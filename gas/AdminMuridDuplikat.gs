/**
 * AdminMuridDuplikat.gs — Fasa 2 Admin (BACA SAHAJA, tiada data ditulis).
 * - a26Senarai: Pengurusan Murid 2026 — murid, penjaga, e-mel, 4 digit akhir telefon,
 *   status yuran Jan–Nov 2026 ikut logik dashboard Legacy (bayar eBayar atau dilindungi bayaran daftar).
 * - amdDuplikat: Scan Duplikat MyKid untuk sesi 2026 (DAFTAR UPKK) atau 2027 (NATIVE_EDAFTAR_2027).
 * Sesi Admin (Google/OTP) disahkan melalui rf27AdminAuth_. Awalan a26/amd sahaja; tiada fungsi sedia ada diubah.
 */
const A26_YURAN_RM_ = 40;
const A26_BULAN_ = [
  {key: 'JAN', num: 1, label: 'Jan'}, {key: 'FEB', num: 2, label: 'Feb'}, {key: 'MAC', num: 3, label: 'Mac'},
  {key: 'APRIL', num: 4, label: 'Apr'}, {key: 'MEI', num: 5, label: 'Mei'}, {key: 'JUN', num: 6, label: 'Jun'},
  {key: 'JUL', num: 7, label: 'Jul'}, {key: 'OGOS', num: 8, label: 'Ogos'}, {key: 'SEPT', num: 9, label: 'Sep'},
  {key: 'OKT', num: 10, label: 'Okt'}, {key: 'NOV', num: 11, label: 'Nov'}
]; // Dis 2026 dikira sesi 2027.

function amdTail_(v) {
  const d = String(v == null ? '' : v).replace(/\D/g, '');
  return d.length >= 4 ? d.slice(-4) : '';
}
function amdMykid_(v) {return String(v == null ? '' : v).replace(/\D/g, '');}
function amdDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'd/M/yyyy');
  return String(v == null ? '' : v).trim();
}

/** Pengurusan Murid 2026 (baca sahaja). */
function a26Senarai(token) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  return a26SenaraiCore_();
}
function a26SenaraiCore_() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const daftar = ss.getSheetByName(UPKK_L26_TAB_.DAFTAR);
    if (!daftar) throw new Error('Tab DAFTAR UPKK tidak dijumpai.');
    const col = buildColDaftar(daftar);
    const dd = daftar.getDataRange().getValues();
    // Nama yang sudah SELESAI bagi setiap bulan (tab yuran 2026).
    const paid = {};
    A26_BULAN_.forEach(b => {
      paid[b.key] = {};
      const sh = ss.getSheetByName(UPKK_L26_TAB_[b.key]);
      if (!sh) return;
      const data = sh.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (String(row[UPKK_L26_COL_YURAN_.STATUS] || '').trim().toUpperCase() !== 'SELESAI') continue;
        UPKK_L26_splitMuridNames(row[UPKK_L26_COL_YURAN_.NAMA_MURID]).forEach(n => {
          const norm = UPKK_L26_normalizeNamaMurid_(n);
          if (norm) paid[b.key][norm] = true;
        });
      }
    });
    const murid = [];
    for (let i = 1; i < dd.length; i++) {
      const row = dd[i];
      const nama = String(row[col.NAMA_MURID] || '').trim();
      if (!nama) continue;
      const ts = row[col.TIMESTAMP];
      const ms = (ts instanceof Date) ? ts.getTime() : (ts ? new Date(ts).getTime() : 0);
      const norm = UPKK_L26_normalizeNamaMurid_(nama);
      const daftarBulan = ms > 0 ? UPKK_L26_getDaftarBulanFromMs_(ms) : 0;
      const statusDaftar = String(row[col.STATUS] || '').trim().toUpperCase();
      const bayaranDaftar = UPKK_L26_parseBayaranAmount_(row[col.BAYARAN]);
      const bulan = A26_BULAN_.map(b => {
        const wajib = ms > 0 && ms <= UPKK_L26_CUTOFF_MS[b.key];
        if (!wajib) return {b: b.label, s: '-'};
        const bayar = !!paid[b.key][norm] ||
          (daftarBulan === b.num && UPKK_L26_isYuranPertamaCoveredByDaftar_(bayaranDaftar));
        return {b: b.label, s: bayar ? 'Y' : 'N'};
      });
      const belum = bulan.filter(x => x.s === 'N').length;
      murid.push({
        baris: i + 1,
        nama: nama,
        penjaga: String(row[col.NAMA_PENJAGA] || '').trim(),
        email: String(row[col.EMAIL] || '').trim().toLowerCase(),
        tel: amdTail_(row[col.NO_TELEFON]),
        tarikhDaftar: amdDate_(ts),
        statusDaftar: statusDaftar || 'BELUM',
        bulan: bulan,
        belum: belum,
        tunggakanRM: belum * A26_YURAN_RM_
      });
    }
    murid.sort((a, b) => a.nama.localeCompare(b.nama));
    return {success: true, murid: murid, yuranRM: A26_YURAN_RM_,
      jumlah: murid.length, adaTunggakan: murid.filter(m => m.belum > 0).length,
      jumlahTunggakanRM: murid.reduce((n, m) => n + m.tunggakanRM, 0)};
  } catch (e) {return {success: false, message: e.message || 'Data 2026 tidak tersedia.'};}
}

/** Scan Duplikat MyKid (baca sahaja). sesi = '2026' | '2027'. */
function amdDuplikat(token, sesi) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  return amdDuplikatCore_(sesi);
}
function amdDuplikatCore_(sesi) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const rows = [];
    if (String(sesi) === '2026') {
      const sh = ss.getSheetByName(UPKK_L26_TAB_.DAFTAR);
      if (!sh) throw new Error('Tab DAFTAR UPKK tidak dijumpai.');
      const col = buildColDaftar(sh), data = sh.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const r = data[i];
        if (!String(r[col.NAMA_MURID] || '').trim()) continue;
        rows.push({baris: i + 1, mykid: amdMykid_(r[col.NO_MYKID]), nama: String(r[col.NAMA_MURID]).trim(),
          penjaga: String(r[col.NAMA_PENJAGA] || '').trim(), tarikh: amdDate_(r[col.TIMESTAMP]), status: String(r[col.STATUS] || '').trim()});
      }
    } else if (String(sesi) === '2027') {
      const sh = nativeEdaftarSheet_(), data = nativeEdaftarNativeRows_(sh);
      data.forEach((r, i) => {
        const st = String(r[12] || '').trim();
        if (/REJECT|TOLAK/i.test(st)) return; // permohonan ditolak tidak dikira
        rows.push({baris: i + 2, mykid: amdMykid_(r[6]), nama: String(r[5] || '').trim(),
          penjaga: String(r[4] || '').trim(), tarikh: amdDate_(r[2]), status: st});
      });
    } else throw new Error('Sesi tidak sah.');
    const groups = {};
    rows.forEach(r => {if (r.mykid.length >= 6) (groups[r.mykid] = groups[r.mykid] || []).push(r);});
    const dup = Object.keys(groups).filter(k => groups[k].length > 1).map(k => ({
      mykidHujung: '…' + k.slice(-4), rekod: groups[k]}));
    const tiadaMykid = rows.filter(r => r.mykid.length < 6).map(r => ({baris: r.baris, nama: r.nama}));
    rows.forEach(r => delete r.mykid);
    return {success: true, sesi: String(sesi), diperiksa: rows.length, total: dup.length, duplikat: dup, tiadaMykid: tiadaMykid};
  } catch (e) {return {success: false, message: e.message || 'Imbasan gagal.'};}
}

function pagesAdminMurid2026Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'senarai2026' && a.length === 1) return reply(a26Senarai(a[0]));
    if (body.rpc === 'duplikat' && a.length === 2) return reply(amdDuplikat(a[0], a[1]));
    return deny();
  } catch (_) {return deny();}
}

/** QA SEMENTARA dari editor (baca sahaja). BUANG selepas QA. */
function amdQaTemp() {
  const a = a26SenaraiCore_();
  const d6 = amdDuplikatCore_('2026'), d7 = amdDuplikatCore_('2027');
  Logger.log(JSON.stringify({senarai: {ok: a.success, msg: a.message, jumlah: a.jumlah, adaTunggakan: a.adaTunggakan, rm: a.jumlahTunggakanRM,
    contoh: a.murid && a.murid.slice(0, 2).map(m => ({b: m.bulan.map(x => x.s).join(''), belum: m.belum, st: m.statusDaftar}))},
    dup2026: {ok: d6.success, msg: d6.message, diperiksa: d6.diperiksa, total: d6.total, tiada: d6.tiadaMykid && d6.tiadaMykid.length},
    dup2027: {ok: d7.success, msg: d7.message, diperiksa: d7.diperiksa, total: d7.total, tiada: d7.tiadaMykid && d7.tiadaMykid.length}}));
}
