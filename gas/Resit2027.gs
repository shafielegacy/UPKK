/**
 * Resit2027.gs — Resit bulanan Native eBayar 2027 untuk parent (BACA SAHAJA).
 * - rs27ReceiptsFor_: dipanggil oleh login parent 2027 SELEPAS identiti disahkan (e-mel + 6 digit).
 *   Hanya resit SELESAI milik anak parent itu (e-mel + MyKid sepadan) dipulangkan, setiap satu
 *   dengan kunci sementara rawak (CacheService, 30 minit). ID fail Drive tidak didedahkan.
 * - rs27Download: tukar kunci kepada PDF (base64). Fail kekal PRIVATE; tiada perkongsian Drive diubah.
 * Awalan rs27 sahaja; tiada fungsi sedia ada diubah.
 */
const RS27_TTL_ = 1800;
const RS27_DOC_ID_HDR_ = 'Merged Doc ID - UPKK SL Native eBayar';

function rs27Digits_(v) {return String(v == null ? '' : v).replace(/\D/g, '');}

/** children: senarai anak 2027 yang sudah disahkan (ada applicationId). */
function rs27ReceiptsFor_(email, children, nativeRows) {
  try {
    const e = String(email || '').trim().toLowerCase();
    if (!e || !Array.isArray(children) || !children.length || !Array.isArray(nativeRows) || nativeRows.length < 2) return [];
    // applicationId -> MyKid (hanya anak yang disahkan).
    const nh = upkkNeHeaderMap_(nativeRows[0]);
    const ids = {};
    children.forEach(c => {
      const row = nativeRows.slice(1).find(r => r[nh.application_id] === c.applicationId);
      const mk = row ? rs27Digits_(row[nh.mykid_text]) : '';
      if (/^\d{12}$/.test(mk)) ids[mk] = {applicationId: c.applicationId, studentName: c.studentName};
    });
    if (!Object.keys(ids).length) return [];
    const sh = upkkNeSheet_();
    const data = sh.getDataRange().getValues();
    if (data.length < 2) return [];
    const hdr = data[0].map(h => String(h).trim()), col = n => hdr.indexOf(n);
    const cE = col('GUARDIAN_EMAIL'), cM = col('CHILD_MYKID'), cB = col('BULAN'), cT = col('TAHUN'),
      cS = col('STATUS'), cR = col('NO_RESIT'), cD = col(RS27_DOC_ID_HDR_), cA = col('APPROVED_AT');
    if ([cE, cM, cB, cT, cS, cR, cD].some(x => x < 0)) return [];
    const cache = CacheService.getScriptCache(), out = [];
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (String(r[cS] || '').trim().toUpperCase() !== 'SELESAI') continue;
      if (String(r[cE] || '').trim().toLowerCase() !== e) continue;
      const child = ids[rs27Digits_(r[cM])];
      if (!child) continue;
      const fileId = String(r[cD] || '').trim(), noResit = String(r[cR] || '').trim();
      if (!/^[A-Za-z0-9_-]{15,}$/.test(fileId) || !/^UPKK-M-\d{4}-\d+$/.test(noResit)) continue;
      const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
      cache.put('upkk:rs27:' + token, JSON.stringify({f: fileId, e: e, n: noResit}), RS27_TTL_);
      out.push({applicationId: child.applicationId, studentName: child.studentName,
        bulan: String(r[cB] || '').trim().toUpperCase(), tahun: String(r[cT] || '').trim(),
        noResit: noResit, tarikh: cA >= 0 && r[cA] instanceof Date ? Utilities.formatDate(r[cA], 'Asia/Kuala_Lumpur', 'd/M/yyyy') : '',
        token: token});
    }
    return out;
  } catch (_) {return [];}
}

/** Muat turun PDF resit menggunakan kunci sementara. */
function rs27Download(token) {
  const fail = m => ({success: false, message: m || 'Resit tidak tersedia. Log masuk semula dan cuba lagi.'});
  try {
    const t = String(token || '');
    if (!/^[0-9a-f]{64}$/.test(t)) return fail();
    const raw = CacheService.getScriptCache().get('upkk:rs27:' + t);
    if (!raw) return fail('Pautan resit telah tamat. Log masuk semula untuk muat turun.');
    const rec = JSON.parse(raw);
    const file = DriveApp.getFileById(rec.f);
    if (file.isTrashed() || file.getMimeType() !== MimeType.PDF) return fail();
    const blob = file.getBlob();
    const bytes = blob.getBytes();
    if (bytes.length > 5 * 1024 * 1024) return fail('Fail resit terlalu besar.');
    return {success: true, fileName: 'Resit ' + rec.n + '.pdf', mime: 'application/pdf', base64: Utilities.base64Encode(bytes)};
  } catch (_) {return fail();}
}

function pagesResit2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    if (body.rpc === 'download' && body.args.length === 1) return reply(rs27Download(body.args[0]));
    return deny();
  } catch (_) {return deny();}
}
