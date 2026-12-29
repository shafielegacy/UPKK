/**
 * BayaranTunai2027.gs — Rekod Bayaran Tunai (sesi 2027) oleh Admin.
 * MENULIS DATA: satu baris baharu dalam NATIVE_EBAYAR (STATUS SELESAI, KAEDAH CASH), sama seperti
 * bayaran eBayar yang diluluskan Admin. Resit PDF dijana oleh AutoCrat sedia ada (APPROVED_BY diisi).
 * Kawalan:
 *  - Sesi Admin disahkan; murid mesti APPROVED 2027 (sesi 2027), MyKid 12 digit.
 *  - Guna logik sebut harga eBayar sedia ada (upkkNeQuoteCore_): bulan mesti BELUM BAYAR, sudah dibuka,
 *    tiada PENDING/SELESAI lain, bulan pertama yang selesai semasa daftar dikira.
 *  - Amaun tidak boleh ditaip: mesti sama dengan amaun sebut harga yang Admin lihat.
 *  - LockService, nombor resit ikut turutan sedia ada, semakan selepas tulis, Log Aktiviti.
 * Sesi 2026 TIDAK disentuh (rekod 2026 kekal melalui Google Form sedia ada).
 */
function bt27Child_(applicationId) {
  const id = String(applicationId || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error('Rujukan murid tidak sah.');
  const sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('NATIVE_EDAFTAR_2027');
  if (!sh || sh.getLastRow() < 2) throw new Error('Rekod Native tidak tersedia.');
  const rows = sh.getRange(1, 1, sh.getLastRow(), 28).getValues(), hdr = upkkNeHeaderMap_(rows[0]);
  const need = ['application_id', 'guardian_email', 'guardian_name', 'session', 'status_native', 'student_name', 'mykid_text', 'first_month_key', 'first_month_paid', 'first_month_status'];
  if (need.some(x => hdr[x] === undefined)) throw new Error('Schema pendaftaran Native tidak sepadan.');
  const found = rows.slice(1).filter(r => String(r[hdr.application_id] || '').trim() === id &&
    String(r[hdr.session] || '').trim() === '2027' && String(r[hdr.status_native] || '').trim() === 'APPROVED 2027');
  if (found.length !== 1) throw new Error('Murid tidak ditemui atau belum diluluskan.');
  const r = found[0];
  const mykid = String(r[hdr.mykid_text] || '').replace(/\D/g, '');
  if (!/^\d{12}$/.test(mykid)) throw new Error('Identiti murid tidak sah.');
  const raw = r[hdr.first_month_key];
  const first = raw instanceof Date ? Utilities.formatDate(raw, 'Asia/Kuala_Lumpur', 'yyyy-MM') : String(raw || '').trim();
  upkkNePeriod_(first);
  return {email: String(r[hdr.guardian_email] || '').trim().toLowerCase(), penjaga: String(r[hdr.guardian_name] || '').trim(),
    applicationId: id, name: String(r[hdr.student_name] || '').trim(), mykid: mykid, firstMonth: first,
    firstPaid: Number(r[hdr.first_month_paid]) || 0, firstStatus: String(r[hdr.first_month_status] || '').trim().toUpperCase()};
}

/** Senarai murid 2027 untuk dipilih (tiada data ditulis). */
function bt27Anak(token) {
  try {
    rf27AdminAuth_(token);
    const sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('NATIVE_EDAFTAR_2027');
    if (!sh || sh.getLastRow() < 2) return {success: true, items: []};
    const rows = sh.getRange(1, 1, sh.getLastRow(), 28).getValues(), h = upkkNeHeaderMap_(rows[0]);
    const items = rows.slice(1).filter(r => String(r[h.session] || '').trim() === '2027' && String(r[h.status_native] || '').trim() === 'APPROVED 2027')
      .map(r => ({id: String(r[h.application_id] || ''), nama: String(r[h.student_name] || '').trim(),
        penjaga: String(r[h.guardian_name] || '').trim(), tahun: String(r[h.class_year] || '').trim()}))
      .filter(x => x.id && x.nama).sort((a, b) => a.nama.localeCompare(b.nama));
    return {success: true, items: items};
  } catch (e) {return {success: false, message: e.message || 'Senarai murid tidak tersedia.'};}
}

/** Sebut harga untuk murid + bulan (tiada data ditulis). */
function bt27Quote(token, applicationId, monthKey) {
  try {
    rf27AdminAuth_(token);
    upkkNeGuard_();
    const c = bt27Child_(applicationId);
    const q = upkkNeQuoteCore_(c, monthKey, upkkNeSheet_());
    return {success: true, nama: c.name, penjaga: c.penjaga, monthKey: q.monthKey, bulan: q.month, tahun: q.year,
      status: q.status, amaun: q.amount, bolehRekod: q.canSubmit};
  } catch (e) {return {success: false, message: e.message || 'Semakan gagal.'};}
}

/** Rekod bayaran tunai. expectedAmount mesti sama dengan sebut harga. */
function bt27Rekod(token, applicationId, monthKey, paymentDate, expectedAmount, catatan) {
  let lock = null, written = false;
  try {
    const admin = rf27AdminAuth_(token);
    const adminEmail = String((admin && admin.email) || admin || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) throw new Error('Sesi Admin tidak sah. Log masuk semula.');
    upkkNeGuard_();
    const paid = String(paymentDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paid)) throw new Error('Tarikh bayaran tidak sah.');
    const today = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
    if (paid > today || paid < '2026-12-01') throw new Error('Tarikh bayaran di luar julat.');
    const note = String(catatan || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
    lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw new Error('Sistem sibuk; cuba kemudian.');
    const c = bt27Child_(applicationId);
    const sh = upkkNeSheet_();
    const q = upkkNeQuoteCore_(c, monthKey, sh);
    if (!q.canSubmit) throw new Error('Bulan ini tidak boleh direkod (status: ' + q.status + ').');
    if (!Number.isFinite(Number(expectedAmount)) || Math.round(Number(expectedAmount) * 100) !== Math.round(q.amount * 100))
      throw new Error('Amaun berubah. Semak semula sebelum merekod.');
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 21).getValues() : [];
    const receipt = upkkNeReceiptNumber_(rows, q.year);
    if (rows.some(r => String(r[12] || '').trim() === receipt)) throw new Error('Nombor resit berganda. Hentikan.');
    const rid = Utilities.getUuid(), now = new Date();
    written = true;
    sh.appendRow([rid, now, c.email, c.mykid, c.name, q.month, q.year, paid, 'CASH', q.amount,
      'TUNAI - direkod Admin', 'SELESAI', receipt, adminEmail, now, '', '', '', '', '', '']);
    SpreadsheetApp.flush();
    // Semakan selepas tulis.
    const after = sh.getRange(2, 1, sh.getLastRow() - 1, 21).getValues();
    const mine = after.filter(r => String(r[0] || '').trim() === rid);
    const same = after.filter(r => String(r[3] || '').replace(/\D/g, '') === c.mykid && String(r[5] || '').trim().toUpperCase() === q.month &&
      Number(r[6]) === q.year && ['PENDING', 'SELESAI'].includes(String(r[11] || '').trim().toUpperCase()));
    if (mine.length !== 1 || String(mine[0][11]) !== 'SELESAI' || String(mine[0][12]) !== receipt || same.length !== 1)
      throw new Error('VERIFY');
    if (typeof la27Log_ === 'function') la27Log_(adminEmail, 'BAYARAN TUNAI 2027',
      c.name + ' · ' + q.month + ' ' + q.year + ' · RM' + q.amount + ' · ' + receipt + ' · bayar ' + paid + (note ? ' · ' + note : ''));
    return {success: true, noResit: receipt, nama: c.name, bulan: q.month, tahun: q.year, amaun: q.amount,
      message: 'Bayaran tunai direkod. No. resit: ' + receipt + '. Resit PDF akan dijana oleh sistem resit sedia ada.'};
  } catch (e) {
    if (written) {
      try {if (typeof la27Log_ === 'function') la27Log_('', 'BAYARAN TUNAI 2027 - SEMAK', 'Status tulis belum pasti untuk ' + String(applicationId || '').slice(0, 8) + ' ' + monthKey);} catch (_) {}
      return {success: false, uncertain: true, message: 'Status rekod belum pasti. JANGAN rekod semula — semak Profil Murid / tab NATIVE_EBAYAR dahulu.'};
    }
    return {success: false, message: e.message || 'Rekod gagal.'};
  } finally {if (lock) lock.releaseLock();}
}

function pagesBayaranTunai2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'anak' && a.length === 1) return reply(bt27Anak(a[0]));
    if (body.rpc === 'quote' && a.length === 3) return reply(bt27Quote(a[0], a[1], a[2]));
    if (body.rpc === 'rekod' && a.length === 6) return reply(bt27Rekod(a[0], a[1], a[2], a[3], a[4], a[5]));
    return deny();
  } catch (_) {return deny();}
}
