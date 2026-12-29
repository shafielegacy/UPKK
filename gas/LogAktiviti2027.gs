/**
 * Log Aktiviti Admin UPKK (Native 2027).
 * - la27Log_(email, tindakan, butiran): tambah satu baris ke tab LOG_AKTIVITI_ADMIN. Tidak pernah melontar ralat.
 * - la27Senarai(token, had): senarai terkini (baca sahaja, Admin sahaja).
 * - Tiada token, kata laluan, PIN atau kod OTP direkod.
 */
const LA27_TAB_ = 'LOG_AKTIVITI_ADMIN';
const LA27_HEAD_ = ['MASA', 'ADMIN', 'TINDAKAN', 'BUTIRAN'];

function la27Clean_(v, max) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^[=+\-@]+/, '')          // elak formula injection dalam Sheets
    .replace(/[0-9a-f-]{72}/gi, '[token]')
    .slice(0, max || 300);
}

function la27Sheet_(ss) {
  let sh = ss.getSheetByName(LA27_TAB_);
  if (!sh) {
    sh = ss.insertSheet(LA27_TAB_);
    sh.getRange(1, 1, 1, LA27_HEAD_.length).setValues([LA27_HEAD_]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Rekod satu tindakan. Gagal secara senyap supaya fungsi utama tidak terjejas. */
function la27Log_(email, tindakan, butiran) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sh = la27Sheet_(ss);
    sh.appendRow([new Date(), la27Clean_(email, 120), la27Clean_(tindakan, 60), la27Clean_(butiran, 300)]);
  } catch (e) {
    Logger.log('[LOG_AKTIVITI] gagal direkod.');
  }
}

function la27Senarai(token, had) {
  try {
    rf27AdminAuth_(token);
    const n = Math.max(1, Math.min(300, Number(had) || 150));
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sh = ss.getSheetByName(LA27_TAB_);
    if (!sh || sh.getLastRow() < 2) return {success: true, items: [], total: 0};
    const last = sh.getLastRow();
    const start = Math.max(2, last - n + 1);
    const rows = sh.getRange(start, 1, last - start + 1, 4).getValues();
    const items = rows.reverse().map(r => ({
      masa: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm') : String(r[0] || ''),
      admin: String(r[1] || ''),
      tindakan: String(r[2] || ''),
      butiran: String(r[3] || '')
    }));
    return {success: true, items: items, total: last - 1};
  } catch (e) {
    return {success: false, message: e.message || 'Log tidak dapat dibaca.'};
  }
}

function pagesLogAktiviti2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'senarai' && a.length >= 1 && a.length <= 2) return reply(la27Senarai(a[0], a[1]));
    return deny();
  } catch (_) {return deny();}
}
