/**
 * TukarEmel2027.gs — Tukar E-mel Penjaga oleh Admin (sesi 2026 + 2027).
 * - Admin sahaja (sesi Google/OTP Admin sedia ada melalui rf27AdminAuth_).
 * - Semak dahulu (preview), kemudian tukar semua tab serentak dalam satu lock.
 * - E-mel baharu mesti Gmail. Disekat jika e-mel baharu milik keluarga lain.
 * - Hanya sel e-mel yang sepadan ditulis; setiap sel disemak semula selepas simpan.
 * - Setiap tindakan direkod dalam tab TUKAR_EMEL_LOG (siapa, bila, sebab, kiraan per tab).
 * Fail ini hanya menambah fungsi baharu (awalan te27). Tiada fungsi sedia ada diubah.
 */
const TE27_LOG_TAB_ = 'TUKAR_EMEL_LOG';
const TE27_LOG_HDR_ = ['at', 'old_email', 'new_email', 'total_cells', 'detail', 'reason', 'admin_email'];
const TE27_GMAIL_RE_ = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?@(?:gmail|googlemail)\.com$/;
const TE27_EMAIL_RE_ = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
// Tab tetap + header lajur e-mel. Tab yuran bulanan 2026 dicari ikut nama (UPKK <BULAN> 2026).
const TE27_TARGETS_ = [
  {tab: 'DAFTAR UPKK', headers: ['Email address']},
  {tab: 'NATIVE_EDAFTAR_2027', headers: ['guardian_email']},
  {tab: 'NATIVE_EBAYAR', headers: ['GUARDIAN_EMAIL']},
  {tab: 'REFERRAL_2027', headers: ['referrer_email', 'registrant_email']},
  {tab: 'REFERRAL_KOD_2027', headers: ['guardian_email']}
];
const TE27_MONTHLY_RE_ = /^UPKK [A-Z]+ 2026$/;

function te27Norm_(v) {return String(v == null ? '' : v).trim().toLowerCase();}

function te27Targets_(ss) {
  const list = TE27_TARGETS_.slice();
  ss.getSheets().forEach(sh => {
    const name = sh.getName();
    if (TE27_MONTHLY_RE_.test(name)) list.push({tab: name, headers: ['Email address']});
  });
  return list;
}

/** Cari semua sel e-mel yang sepadan. Pulangkan senarai {sheet, tab, header, col, rows[]}. */
function te27Scan_(ss, email) {
  const target = te27Norm_(email), found = [], missing = [];
  te27Targets_(ss).forEach(t => {
    const sh = ss.getSheetByName(t.tab);
    if (!sh) {missing.push(t.tab); return;}
    const lastCol = sh.getLastColumn(), lastRow = sh.getLastRow();
    if (lastCol < 1) {missing.push(t.tab); return;}
    const hdr = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(h => String(h).trim());
    t.headers.forEach(h => {
      const col = hdr.indexOf(h) + 1;
      if (col < 1) {missing.push(t.tab + ':' + h); return;}
      if (lastRow < 2) return;
      const vals = sh.getRange(2, col, lastRow - 1, 1).getValues();
      const rows = [];
      vals.forEach((r, i) => {if (te27Norm_(r[0]) === target) rows.push(i + 2);});
      if (rows.length) found.push({sheet: sh, tab: t.tab, header: h, col: col, rows: rows});
    });
  });
  return {found: found, missing: missing, total: found.reduce((n, f) => n + f.rows.length, 0)};
}

/** Nama murid, nama penjaga dan 4 digit akhir telefon untuk e-mel ini (bantu Admin sahkan identiti). */
function te27Family_(ss, email) {
  const target = te27Norm_(email), students = {}, guardians = {}, phones = {};
  const pick = (tab, emailH, studentH, guardianH, phoneH) => {
    const sh = ss.getSheetByName(tab);
    if (!sh || sh.getLastRow() < 2) return;
    const data = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues();
    const hdr = data[0].map(h => String(h).trim());
    const ie = hdr.indexOf(emailH), is = hdr.indexOf(studentH), ig = hdr.indexOf(guardianH), ip = hdr.indexOf(phoneH);
    if (ie < 0) return;
    for (let r = 1; r < data.length; r++) {
      if (te27Norm_(data[r][ie]) !== target) continue;
      if (is >= 0 && data[r][is]) students[String(data[r][is]).trim().toUpperCase()] = true;
      if (ig >= 0 && data[r][ig]) guardians[String(data[r][ig]).trim().toUpperCase()] = true;
      if (ip >= 0) {
        const d = String(data[r][ip] || '').replace(/\D/g, '');
        if (d.length >= 4) phones[d.slice(-4)] = true;
      }
    }
  };
  pick('DAFTAR UPKK', 'Email address', 'NAMA MURID (SAMA SEPERTI MYKID)', 'NAMA PENJAGA (SAMA SEPERTI MYKAD)', 'NO. TELEFON');
  pick('NATIVE_EDAFTAR_2027', 'guardian_email', 'student_name', 'guardian_name', 'phone_text');
  return {students: Object.keys(students).sort(), guardians: Object.keys(guardians).sort(), phoneTails: Object.keys(phones).sort()};
}

function te27Summary_(scan) {
  return scan.found.map(f => ({tab: f.tab, column: f.header, count: f.rows.length}));
}

/** Semak sahaja. Tiada data ditulis. */
function te27Preview(token, oldEmail) {
  try {
    rf27AdminAuth_(token);
    const old = te27Norm_(oldEmail);
    if (!TE27_EMAIL_RE_.test(old)) throw new Error('E-mel lama tidak sah.');
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const scan = te27Scan_(ss, old);
    if (!scan.total) return {success: false, message: 'Tiada rekod dengan e-mel ini.'};
    const fam = te27Family_(ss, old);
    return {success: true, oldEmail: old, total: scan.total, perTab: te27Summary_(scan),
      students: fam.students, guardians: fam.guardians, phoneTails: fam.phoneTails};
  } catch (e) {return {success: false, message: e.message};}
}

/** Tukar e-mel dalam semua tab. expectedTotal mesti sama dengan hasil semakan (elak data berubah di tengah jalan). */
function te27Apply(token, oldEmail, newEmail, reason, expectedTotal) {
  try {
    const admin = rf27AdminAuth_(token);
    const old = te27Norm_(oldEmail), neu = te27Norm_(newEmail);
    const why = String(reason || '').replace(/\s+/g, ' ').trim();
    if (!TE27_EMAIL_RE_.test(old)) throw new Error('E-mel lama tidak sah.');
    if (!TE27_GMAIL_RE_.test(neu)) throw new Error('E-mel baharu mesti Gmail (@gmail.com).');
    if (old === neu) throw new Error('E-mel baharu sama dengan e-mel lama.');
    if (why.length < 3 || why.length > 200) throw new Error('Sebab perlu 3–200 aksara.');
    if (!Number.isInteger(expectedTotal) || expectedTotal < 1) throw new Error('Sila tekan Semak dahulu.');
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw new Error('Sistem sibuk. Cuba lagi.');
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const scan = te27Scan_(ss, old);
      if (scan.total !== expectedTotal) throw new Error('Rekod berubah sejak semakan (' + expectedTotal + ' → ' + scan.total + '). Tekan Semak semula.');
      // Sekat jika e-mel baharu sudah digunakan oleh keluarga lain.
      const clash = te27Scan_(ss, neu);
      if (clash.total) {
        const a = te27Family_(ss, old).guardians, b = te27Family_(ss, neu).guardians;
        const same = b.length && b.every(g => a.indexOf(g) >= 0);
        if (!same) throw new Error('E-mel baharu sudah digunakan oleh penjaga lain. Tiada perubahan dibuat.');
      }
      // Jangan tulis atas formula.
      scan.found.forEach(f => f.rows.forEach(r => {
        if (f.sheet.getRange(r, f.col).getFormula()) throw new Error('Sel ' + f.tab + ' baris ' + r + ' ialah formula. Tiada perubahan dibuat.');
      }));
      const written = [];
      try {
        scan.found.forEach(f => f.rows.forEach(r => {
          f.sheet.getRange(r, f.col).setValue(neu);
          written.push({sheet: f.sheet, row: r, col: f.col});
        }));
        SpreadsheetApp.flush();
        written.forEach(w => {
          if (te27Norm_(w.sheet.getRange(w.row, w.col).getValue()) !== neu) throw new Error('Semakan selepas simpan gagal.');
        });
      } catch (writeErr) {
        // Pulihkan sel yang sudah ditulis supaya data tidak separuh berubah.
        written.forEach(w => {try {w.sheet.getRange(w.row, w.col).setValue(old);} catch (_) {}});
        SpreadsheetApp.flush();
        throw new Error('Gagal menyimpan; perubahan dipulihkan. ' + writeErr.message);
      }
      const detail = te27Summary_(scan).map(s => s.tab + ':' + s.column + '=' + s.count).join('; ');
      let log = ss.getSheetByName(TE27_LOG_TAB_);
      if (!log) {
        log = ss.insertSheet(TE27_LOG_TAB_);
        log.getRange(1, 1, 1, TE27_LOG_HDR_.length).setValues([TE27_LOG_HDR_]).setFontWeight('bold');
        log.setFrozenRows(1);
      }
      log.appendRow([new Date(), old, neu, scan.total, detail, why, String((admin && admin.email) || admin || '')]);
      return {success: true, message: 'E-mel dikemas kini dalam ' + scan.total + ' rekod. Penjaga boleh log masuk dengan e-mel baharu.', total: scan.total, perTab: te27Summary_(scan)};
    } finally {lock.releaseLock();}
  } catch (e) {return {success: false, message: e.message};}
}

function pagesTukarEmel2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'preview' && a.length === 2) return reply(te27Preview(a[0], a[1]));
    if (body.rpc === 'apply' && a.length === 5) return reply(te27Apply(a[0], a[1], a[2], a[3], a[4]));
    return deny();
  } catch (_) {return deny();}
}

/** QA SEMENTARA dari editor (read-only). BUANG selepas QA. */
function te27QaPreviewTemp() {
  const email = PropertiesService.getScriptProperties().getProperty('UPKK_NATIVE_EDAFTAR_TEST_EMAIL') || '';
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const scan = te27Scan_(ss, email);
  Logger.log(JSON.stringify({missing: scan.missing, total: scan.total, perTab: te27Summary_(scan), family: te27Family_(ss, email)}));
}
