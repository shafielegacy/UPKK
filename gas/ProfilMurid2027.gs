/**
 * ProfilMurid2027.gs — Profil Murid untuk Admin (BACA SAHAJA, tiada data ditulis).
 * Cari ikut e-mel penjaga (tepat) atau nama murid/penjaga (min 3 huruf).
 * Satu profil = satu keluarga (satu e-mel): anak 2026 + yuran Jan–Nov, permohonan 2027, bayaran eBayar 2027.
 * MyKid & telefon hanya 4 digit akhir. URL slip / ID fail Drive tidak didedahkan.
 */
const PM27_MAX_KELUARGA_ = 8;

function pm27Norm_(v) {return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' ');}
function pm27Tail_(v) {const d = String(v == null ? '' : v).replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : '';}
function pm27Date_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'd/M/yyyy');
  return String(v == null ? '' : v).trim();
}
function pm27Rows_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return {hdr: {}, rows: []};
  const data = sh.getDataRange().getValues(), hdr = {};
  data[0].forEach((h, i) => {hdr[String(h).trim()] = i;});
  return {hdr: hdr, rows: data.slice(1)};
}

function pm27Cari(token, query) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  try {
    const q = pm27Norm_(query);
    if (q.length < 3 || q.length > 120) return {success: false, message: 'Masukkan sekurang-kurangnya 3 huruf (nama atau e-mel).'};
    const byEmail = q.indexOf('@') > 0;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const s26 = a26SenaraiCore_();
    const m26 = s26.success ? s26.murid : [];
    const nat = pm27Rows_(ss, 'NATIVE_EDAFTAR_2027'), nh = nat.hdr;
    const eb = pm27Rows_(ss, 'NATIVE_EBAYAR'), eh = eb.hdr;
    const hit = (nama, penjaga, email) => byEmail ? pm27Norm_(email) === q
      : (pm27Norm_(nama).includes(q) || pm27Norm_(penjaga).includes(q));

    // Kumpul keluarga (e-mel) yang sepadan.
    const emails = [];
    const add = e => {const x = pm27Norm_(e); if (x && emails.indexOf(x) < 0) emails.push(x);};
    m26.forEach(m => {if (hit(m.nama, m.penjaga, m.email)) add(m.email);});
    nat.rows.forEach(r => {if (hit(r[nh.student_name], r[nh.guardian_name], r[nh.guardian_email])) add(r[nh.guardian_email]);});
    const lebih = emails.length > PM27_MAX_KELUARGA_;

    const profiles = emails.slice(0, PM27_MAX_KELUARGA_).map(email => {
      const a26 = m26.filter(m => pm27Norm_(m.email) === email);
      const n27 = nat.rows.filter(r => pm27Norm_(r[nh.guardian_email]) === email && String(r[nh.application_id] || '').trim());
      const b27 = eb.rows.filter(r => pm27Norm_(r[eh.GUARDIAN_EMAIL]) === email);
      const penjaga = (n27.length ? String(n27[n27.length - 1][nh.guardian_name] || '') : '') || (a26[0] && a26[0].penjaga) || '';
      const tel = (n27.length ? pm27Tail_(n27[n27.length - 1][nh.phone_text]) : '') || (a26[0] && a26[0].tel) || '';
      return {
        email: email, penjaga: String(penjaga).trim(), tel: tel,
        anak2026: a26.map(m => ({nama: m.nama, tarikhDaftar: m.tarikhDaftar, statusDaftar: m.statusDaftar,
          bulan: m.bulan, belum: m.belum, tunggakanRM: m.tunggakanRM})),
        tunggakan2026RM: a26.reduce((n, m) => n + (Number(m.tunggakanRM) || 0), 0),
        anak2027: n27.map(r => ({
          nama: String(r[nh.student_name] || '').trim(), mykid: pm27Tail_(r[nh.mykid_text]),
          tahun: String(r[nh.class_year] || '').trim(), mod: String(r[nh.mode] || '').trim().toUpperCase(),
          status: String(r[nh.status_native] || '').trim(), tarikhMohon: pm27Date_(r[nh.created_at]),
          resitDaftar: String(r[nh.native_receipt_number] || '').trim(),
          dibayarRM: Number(r[nh.actual_verified_amount]) || 0,
          bulanPertama: String(r[nh.first_month_status] || '').trim()
        })),
        bayaran2027: b27.map(r => ({
          murid: String(r[eh.CHILD_NAME] || '').trim(), bulan: String(r[eh.BULAN] || '').trim().toUpperCase(),
          tahun: String(r[eh.TAHUN] || '').trim(), jumlahRM: Number(r[eh.JUMLAH_RM]) || 0,
          kaedah: String(r[eh.KAEDAH] || '').trim(), status: String(r[eh.STATUS] || '').trim().toUpperCase(),
          resit: String(r[eh.NO_RESIT] || '').trim(), tarikh: pm27Date_(r[eh.TARIKH_BAYAR] || r[eh.SUBMITTED_AT])
        }))
      };
    });
    return {success: true, profiles: profiles, lebih: lebih, jumlahPadanan: emails.length};
  } catch (e) {return {success: false, message: e.message || 'Profil tidak dapat dibaca.'};}
}

function pagesProfilMurid2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'cari' && a.length === 2) return reply(pm27Cari(a[0], a[1]));
    return deny();
  } catch (_) {return deny();}
}
