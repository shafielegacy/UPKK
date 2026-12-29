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
// E-mel baharu: Gmail atau DELIMa KPM (akaun Google, disahkan boleh Google sign-in).
const TE27_GMAIL_RE_ = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?@(?:(?:gmail|googlemail)\.com|moe-dl\.edu\.my)$/;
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

/**
 * Baca setiap tab sasaran SEKALI (1 panggilan per tab). Semua semakan selepas ini dibuat dalam memori.
 * Pulangkan {tabs:[{sheet, tab, hdr[], values[][]}], missing[]}.
 */
function te27Snapshot_(ss) {
  const wanted = {};
  te27Targets_(ss).forEach(t => {wanted[t.tab] = (wanted[t.tab] || []).concat(t.headers);});
  const tabs = [], missing = [];
  Object.keys(wanted).forEach(name => {
    const sh = ss.getSheetByName(name);
    if (!sh) {missing.push(name); return;}
    const values = sh.getDataRange().getValues();
    if (!values.length) {missing.push(name); return;}
    const hdr = values[0].map(h => String(h).trim());
    wanted[name].forEach(h => {if (hdr.indexOf(h) < 0) missing.push(name + ':' + h);});
    tabs.push({sheet: sh, tab: name, headers: wanted[name], hdr: hdr, values: values});
  });
  return {tabs: tabs, missing: missing};
}

/** Cari semua sel e-mel yang sepadan dalam snapshot. Pulangkan senarai {sheet, tab, header, col, rows[]}. */
function te27Scan_(snap, email) {
  const target = te27Norm_(email), found = [];
  snap.tabs.forEach(t => t.headers.forEach(h => {
    const ci = t.hdr.indexOf(h);
    if (ci < 0) return;
    const rows = [];
    for (let r = 1; r < t.values.length; r++) if (te27Norm_(t.values[r][ci]) === target) rows.push(r + 1);
    if (rows.length) found.push({sheet: t.sheet, tab: t.tab, header: h, col: ci + 1, rows: rows});
  }));
  return {found: found, missing: snap.missing, total: found.reduce((n, f) => n + f.rows.length, 0)};
}

/** Nama murid, nama penjaga dan 4 digit akhir telefon untuk e-mel ini (bantu Admin sahkan identiti). */
function te27Family_(snap, email) {
  const target = te27Norm_(email), students = {}, guardians = {}, phones = {};
  const pick = (tab, emailH, studentH, guardianH, phoneH) => {
    const t = snap.tabs.find(x => x.tab === tab);
    if (!t) return;
    const ie = t.hdr.indexOf(emailH), is = t.hdr.indexOf(studentH), ig = t.hdr.indexOf(guardianH), ip = t.hdr.indexOf(phoneH);
    if (ie < 0) return;
    for (let r = 1; r < t.values.length; r++) {
      const row = t.values[r];
      if (te27Norm_(row[ie]) !== target) continue;
      if (is >= 0 && row[is]) students[String(row[is]).trim().toUpperCase()] = true;
      if (ig >= 0 && row[ig]) guardians[String(row[ig]).trim().toUpperCase()] = true;
      if (ip >= 0) {
        const d = String(row[ip] == null ? '' : row[ip]).replace(/\D/g, '');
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
    const snap = te27Snapshot_(ss);
    const scan = te27Scan_(snap, old);
    if (!scan.total) return {success: false, message: 'Tiada rekod dengan e-mel ini.'};
    const fam = te27Family_(snap, old);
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
    if (!TE27_GMAIL_RE_.test(neu)) throw new Error('E-mel baharu mesti Gmail (@gmail.com) atau DELIMa (@moe-dl.edu.my).');
    if (old === neu) throw new Error('E-mel baharu sama dengan e-mel lama.');
    if (why.length < 3 || why.length > 200) throw new Error('Sebab perlu 3–200 aksara.');
    if (!Number.isInteger(expectedTotal) || expectedTotal < 1) throw new Error('Sila tekan Semak dahulu.');
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw new Error('Sistem sibuk. Cuba lagi.');
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const snap = te27Snapshot_(ss);
      const scan = te27Scan_(snap, old);
      if (scan.total !== expectedTotal) throw new Error('Rekod berubah sejak semakan (' + expectedTotal + ' → ' + scan.total + '). Tekan Semak semula.');
      // Sekat jika e-mel baharu sudah digunakan oleh keluarga lain.
      const famBefore = te27Family_(snap, old);
      const clash = te27Scan_(snap, neu);
      if (clash.total) {
        const a = famBefore.guardians, b = te27Family_(snap, neu).guardians;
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
      const sent = te27Notify_(old, neu, famBefore);
      log.appendRow([new Date(), old, neu, scan.total, detail + ' | emel_baharu=' + (sent.newSent ? 'DIHANTAR' : 'GAGAL') + ', emel_lama=' + (sent.oldSent ? 'DIHANTAR' : 'GAGAL'), why, String((admin && admin.email) || admin || '')]);
      if (typeof la27Log_ === 'function') la27Log_(String((admin && admin.email) || admin || ''), 'TUKAR E-MEL', te27Mask_(old) + ' → ' + te27Mask_(neu) + ' (' + scan.total + ' rekod)');
      return {success: true, message: 'E-mel dikemas kini dalam ' + scan.total + ' rekod. Penjaga boleh log masuk dengan e-mel baharu.', total: scan.total, perTab: te27Summary_(scan), emailSent: sent.newSent, oldNoticeSent: sent.oldSent};
    } finally {lock.releaseLock();}
  } catch (e) {return {success: false, message: e.message};}
}

/* ---------- E-mel pengesahan (HTML) ---------- */
const TE27_PORTAL_URL_ = 'https://shafielegacy.github.io/UPKK/';
const TE27_LOGO_URL_ = 'https://shafielegacy.github.io/UPKK/assets/branding/portal-logo.png';
function te27Esc_(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
}
function te27Mask_(email) {
  const e = String(email || ''), at = e.indexOf('@');
  if (at < 1) return e;
  const u = e.slice(0, at);
  return u.slice(0, Math.min(3, u.length)) + '***' + e.slice(at);
}
function te27Shell_(title, inner) {
  return '<!doctype html><html><body style="margin:0;padding:0;background:#eef4f1;font-family:Arial,Helvetica,sans-serif;color:#173b2e">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef4f1;padding:24px 10px"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(3,40,26,.15)">' +
    '<tr><td align="center" style="background:linear-gradient(135deg,#07553e,#0b7a52);background-color:#07553e;padding:26px 20px 22px">' +
    '<img src="' + TE27_LOGO_URL_ + '" width="84" height="84" alt="Kafa &amp; UPKK Syafie Legacy" style="display:block;border:0;border-radius:50%;background:#ffffff;box-shadow:0 0 0 4px #e8c66a">' +
    '<div style="margin-top:12px;font-size:19px;font-weight:bold;color:#ffffff;letter-spacing:.3px">Kafa &amp; UPKK Syafie Legacy</div>' +
    '<div style="margin-top:4px;font-size:12px;color:#f6dc97">Masjid Tanah, Melaka</div></td></tr>' +
    '<tr><td style="height:5px;background:#e8c66a;font-size:0;line-height:0">&nbsp;</td></tr>' +
    '<tr><td style="padding:26px 26px 10px"><h1 style="margin:0 0 14px;font-size:20px;color:#07553e">' + te27Esc_(title) + '</h1>' + inner + '</td></tr>' +
    '<tr><td style="padding:16px 26px 24px;font-size:11.5px;color:#6b7f76;border-top:1px solid #e3eee8">E-mel ini dihantar secara automatik oleh sistem Kafa &amp; UPKK Syafie Legacy. Sila jangan balas e-mel ini.</td></tr>' +
    '</table></td></tr></table></body></html>';
}
function te27Row_(k, v) {
  return '<tr><td style="padding:9px 12px;background:#f3faf6;border-radius:8px 0 0 8px;font-size:12px;color:#45685a;font-weight:bold;width:38%">' + te27Esc_(k) +
    '</td><td style="padding:9px 12px;background:#f3faf6;border-radius:0 8px 8px 0;font-size:14px;font-weight:bold">' + v + '</td></tr><tr><td colspan="2" style="height:6px"></td></tr>';
}
/** Hantar e-mel pengesahan ke e-mel baharu dan notis ke e-mel lama. Kegagalan e-mel tidak membatalkan tukaran. */
function te27Notify_(oldEmail, newEmail, fam) {
  const out = {newSent: false, oldSent: false};
  try {
    if (MailApp.getRemainingDailyQuota() < 2) return out;
    const anak = (fam.students || []).map(te27Esc_).join('<br>') || '—';
    const penjaga = (fam.guardians || []).map(te27Esc_).join(', ');
    const innerNew =
      '<p style="margin:0 0 14px;font-size:14px;line-height:1.6">Assalamualaikum ' + (penjaga ? 'Tuan/Puan <b>' + penjaga + '</b>' : 'Tuan/Puan') + ',</p>' +
      '<p style="margin:0 0 16px;font-size:14px;line-height:1.6">E-mel penjaga dalam rekod Kafa &amp; UPKK Syafie Legacy telah <b>berjaya ditukar</b>. Mulai sekarang, sila gunakan e-mel ini untuk log masuk ke portal.</p>' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">' +
      te27Row_('E-mel baharu', te27Esc_(newEmail)) + te27Row_('Nama anak', anak) +
      te27Row_('Tarikh', te27Esc_(Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'd MMM yyyy, h:mm a'))) + '</table>' +
      '<div style="background:#fff8e6;border:1px solid #f0d58a;border-radius:12px;padding:14px 16px;margin:0 0 18px;font-size:13.5px;line-height:1.6">' +
      '<b style="color:#8a6100">Cara log masuk</b><br>1. Buka portal UPKK.<br>2. Masukkan <b>e-mel baharu</b> ini.<br>3. Kata laluan: <b>6 digit terakhir nombor telefon</b> yang didaftarkan.</div>' +
      '<p style="text-align:center;margin:0 0 20px"><a href="' + TE27_PORTAL_URL_ + '" style="display:inline-block;background:#0a6b4c;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 28px;border-radius:12px;box-shadow:0 4px 0 #054a33">Buka Portal UPKK</a></p>' +
      '<p style="margin:0 0 6px;font-size:12.5px;line-height:1.6;color:#5b6f66">Jika Tuan/Puan tidak membuat permintaan ini, sila hubungi urusetia dengan segera.</p>' +
      '<p style="margin:12px 0 0;font-size:14px">Terima kasih. Jazakallahu khairan.</p>';
    MailApp.sendEmail({to: newEmail, subject: 'Pengesahan Tukar E-mel Penjaga · Kafa & UPKK Syafie Legacy', name: 'Kafa & UPKK Syafie Legacy',
      htmlBody: te27Shell_('Pengesahan Tukar E-mel', innerNew),
      body: 'E-mel penjaga anda dalam rekod Kafa & UPKK Syafie Legacy telah ditukar kepada ' + newEmail + '. Log masuk di ' + TE27_PORTAL_URL_ + ' dengan e-mel ini dan 6 digit terakhir nombor telefon berdaftar.'});
    out.newSent = true;
    if (TE27_EMAIL_RE_.test(oldEmail)) {
      const innerOld =
        '<p style="margin:0 0 14px;font-size:14px;line-height:1.6">Assalamualaikum Tuan/Puan,</p>' +
        '<p style="margin:0 0 16px;font-size:14px;line-height:1.6">Ini makluman bahawa e-mel penjaga dalam rekod Kafa &amp; UPKK Syafie Legacy yang sebelum ini menggunakan alamat ini telah ditukar kepada <b>' + te27Esc_(te27Mask_(newEmail)) + '</b>.</p>' +
        '<p style="margin:0 0 6px;font-size:13px;line-height:1.6;color:#8a2b20"><b>Jika Tuan/Puan tidak membuat permintaan ini</b>, sila hubungi urusetia dengan segera.</p>';
      MailApp.sendEmail({to: oldEmail, subject: 'Makluman: E-mel Penjaga Telah Ditukar · Kafa & UPKK Syafie Legacy', name: 'Kafa & UPKK Syafie Legacy',
        htmlBody: te27Shell_('Makluman Tukar E-mel', innerOld),
        body: 'E-mel penjaga dalam rekod Kafa & UPKK Syafie Legacy telah ditukar kepada ' + te27Mask_(newEmail) + '. Jika anda tidak membuat permintaan ini, hubungi urusetia segera.'});
      out.oldSent = true;
    }
  } catch (_) {}
  return out;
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

