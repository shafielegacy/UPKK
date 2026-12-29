/**
 * KempenAdmin2027.gs — Kempen WhatsApp dalam Admin.
 * - kpa27Status: status kempen automatik 2026 (tab KempenUPKK) — BACA SAHAJA. Suis HIDUP/STOP tidak diubah dari sini.
 * - kpa27Senarai2027: keluarga yang belum bayar yuran bulan dipilih (sesi 2027) + mesej cadangan — BACA SAHAJA.
 * - kpa27Tanda: rekod dalam Log Aktiviti bila Admin buka WhatsApp manual (tiada mesej dihantar oleh sistem).
 * Mesej hanya dihantar bila Admin sendiri tekan Hantar dalam WhatsApp.
 */
const KPA27_TAB_ = 'KempenUPKK';
const KPA27_PORTAL_ = 'https://shafielegacy.github.io/UPKK/';

function kpa27Phone_(v) {
  let d = String(v == null ? '' : v).replace(/\D/g, '');
  if (d.startsWith('0')) d = '6' + d;
  else if (d.startsWith('1')) d = '60' + d;
  return /^601\d{8,9}$/.test(d) ? d : '';
}

/** Beberapa gaya ayat supaya mesej tidak serupa (kurangkan risiko nombor disekat WhatsApp). */
function kpa27Mesej_(i, penjaga, anak, bulan, rm) {
  const tp = 'Tuan/Puan' + (penjaga ? ' ' + penjaga : '');
  const log = KPA27_PORTAL_ + ' (e-mel berdaftar + 6 digit terakhir no. telefon)';
  const t = [
    'Assalamualaikum ' + tp + ', semoga sihat sekeluarga. Kafa & UPKK Syafie Legacy ingin memaklumkan yuran bulan ' + bulan + ' bagi ' + anak + ' belum direkodkan (RM' + rm + '). Log masuk di ' + log + ', kemudian tekan "Bayar". Abaikan jika sudah selesai. Terima kasih atas kerjasama.',
    'Salam ' + tp + '. Rekod kami menunjukkan yuran ' + bulan + ' untuk ' + anak + ' (RM' + rm + ') masih belum diterima. Bayaran boleh dibuat melalui dashboard di ' + log + ' dengan menekan "Bayar". Jika sudah membayar, mohon abaikan mesej ini. Jazakallahu khairan.',
    'Assalamualaikum ' + tp + '. Sekadar peringatan mesra daripada Kafa & UPKK Syafie Legacy: yuran ' + anak + ' bagi ' + bulan + ' berjumlah RM' + rm + ' belum direkodkan dalam sistem. Sila log masuk di ' + log + ' dan tekan "Bayar". Terima kasih, semoga dipermudahkan urusan.',
    'Salam sejahtera ' + tp + '. Kafa & UPKK Syafie Legacy memaklumkan yuran bulanan ' + bulan + ' (' + anak + ', RM' + rm + ') belum dikemas kini. Mohon jelaskan melalui ' + log + ', menu "Bayar". Abaikan sekiranya bayaran telah dibuat. Terima kasih.',
    'Assalamualaikum ' + tp + ', semoga dalam keadaan baik. Untuk makluman, yuran ' + bulan + ' bagi ' + anak + ' (RM' + rm + ') belum kami terima. Bayaran boleh dibuat di ' + log + ' dengan menekan "Bayar". Jika sudah selesai, harap maaf dan terima kasih.'
  ];
  return t[i % t.length];
}

function kpa27Status(token) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sh = ss.getSheetByName(KPA27_TAB_);
    if (!sh || sh.getLastRow() < 2) return {success: true, suis: '', ringkasan: {}, items: []};
    const data = sh.getDataRange().getValues(), h = {};
    data[0].forEach((x, i) => {h[String(x).trim()] = i;});
    const suis = h.SUIS >= 0 ? String(data[1][h.SUIS] || '').trim().toUpperCase() : '';
    const ringkasan = {}, items = [];
    const fmt = v => v instanceof Date ? Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'd/M/yyyy HH:mm') : String(v == null ? '' : v).trim();
    for (let i = 1; i < data.length; i++) {
      const r = data[i], nama = String(r[h.NAMA] || '').trim();
      if (!nama) continue;
      const st = String(r[h.STATUS] || '').trim().toUpperCase() || 'TIADA STATUS';
      ringkasan[st] = (ringkasan[st] || 0) + 1;
      items.push({nama: nama, bulan: String(r[h.BULAN] || '').trim(), phone: kpa27Phone_(r[h.PHONE]),
        mesej: String(r[h.MESEJ] || '').trim(), status: st, jadual: fmt(r[h.HANTAR_PADA]),
        dihantar: fmt(r[h.DIHANTAR_PADA]), catatan: String(r[h.CATATAN] || '').trim().slice(0, 160)});
    }
    return {success: true, suis: suis, ringkasan: ringkasan, items: items};
  } catch (e) {return {success: false, message: e.message || 'Status kempen tidak dapat dibaca.'};}
}

function kpa27Senarai2027(token, bulan) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  try {
    const r = lb27Laporan(token, '2027', bulan);
    if (!r.success) return r;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const nat = pm27Rows_(ss, 'NATIVE_EDAFTAR_2027'), nh = nat.hdr;
    const belum = {};
    r.senarai.forEach(x => {if (x.status === 'BELUM' && x.aid) belum[x.aid] = true;});
    const fam = {};
    nat.rows.forEach(row => {
      if (String(row[nh.status_native] || '').trim() !== 'APPROVED 2027') return;
      const nama = String(row[nh.student_name] || '').trim();
      if (!belum[String(row[nh.application_id] || '')]) return;
      const email = pm27Norm_(row[nh.guardian_email]);
      const key = email || kpa27Phone_(row[nh.phone_text]) || nama;
      const f = fam[key] || (fam[key] = {penjaga: String(row[nh.guardian_name] || '').trim(), phone: kpa27Phone_(row[nh.phone_text]), anak: [], jumlahRM: 0});
      if (f.anak.indexOf(nama) < 0) {
        f.anak.push(nama);
        f.jumlahRM += Number(row[nh.first_month_fee_snapshot]) || 50;
      }
      if (!f.phone) f.phone = kpa27Phone_(row[nh.phone_text]);
    });
    const label = r.label;
    const items = Object.keys(fam).sort().map((k, i) => {
      const f = fam[k];
      const mesej = kpa27Mesej_(i, f.penjaga, f.anak.join(', '), label, f.jumlahRM);
      return {penjaga: f.penjaga, anak: f.anak, jumlahRM: f.jumlahRM, phone: f.phone, mesej: mesej};
    }).sort((a, b) => a.penjaga.localeCompare(b.penjaga));
    return {success: true, bulan: bulan, label: label, items: items, tanpaTelefon: items.filter(x => !x.phone).length};
  } catch (e) {return {success: false, message: e.message || 'Senarai tidak dapat dibaca.'};}
}

function kpa27Tanda(token, jenis, siapa) {
  try {
    const admin = rf27AdminAuth_(token);
    const j = String(jenis || '') === '2027' ? '2027' : '2026';
    const nama = String(siapa || '').trim().slice(0, 60);
    if (typeof la27Log_ === 'function') la27Log_(String((admin && admin.email) || admin || ''), 'WHATSAPP MANUAL ' + j, nama);
    return {success: true};
  } catch (e) {return {success: false, message: e.message};}
}

function pagesKempenAdmin2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'status' && a.length === 1) return reply(kpa27Status(a[0]));
    if (body.rpc === 'senarai2027' && a.length === 2) return reply(kpa27Senarai2027(a[0], a[1]));
    if (body.rpc === 'tanda' && a.length === 3) return reply(kpa27Tanda(a[0], a[1], a[2]));
    return deny();
  } catch (_) {return deny();}
}
