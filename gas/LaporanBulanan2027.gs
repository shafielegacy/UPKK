/**
 * LaporanBulanan2027.gs — data Laporan Bulanan untuk Admin (BACA SAHAJA, tiada data ditulis).
 * PDF dijana di pelayar Admin daripada data ini (tiada fail Drive dicipta).
 * - Sesi 2026: bulan JAN–NOV 2026 (logik sama seperti dashboard / Pengurusan Murid 2026).
 * - Sesi 2027: bulan DIS 2026 dan seterusnya. Murid = APPROVED 2027.
 *   Sudah bayar = bulan pertama SELESAI semasa daftar ATAU eBayar SELESAI bulan itu (MyKid sepadan).
 */
const LB27_BULAN_ = ['JAN', 'FEB', 'MAC', 'APR', 'MEI', 'JUN', 'JUL', 'OGO', 'SEP', 'OKT', 'NOV', 'DIS'];
const LB27_LABEL_ = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];

function lb27MonthNum_(v) {
  const k = String(v == null ? '' : v).trim().toUpperCase().slice(0, 3);
  const i = LB27_BULAN_.indexOf(k);
  return i < 0 ? 0 : i + 1;
}
function lb27Digits_(v) {return String(v == null ? '' : v).replace(/\D/g, '');}
function lb27Key_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'yyyy-MM');
  const s = String(v == null ? '' : v).trim();
  let m = /^(\d{4})-(\d{2})/.exec(s); if (m) return m[1] + '-' + m[2];
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2);
  return '';
}

/** sesi '2026' | '2027'; bulan = 'YYYY-MM'. */
function lb27Laporan(token, sesi, bulan) {
  try {rf27AdminAuth_(token);} catch (e) {return {success: false, message: e.message};}
  try {
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(bulan || ''));
    if (!m) throw new Error('Bulan tidak sah.');
    const y = Number(m[1]), mo = Number(m[2]);
    const label = LB27_LABEL_[mo - 1] + ' ' + y;
    const dijana = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'd/M/yyyy HH:mm');

    if (String(sesi) === '2026') {
      if (y !== 2026 || mo > 11) throw new Error('Sesi 2026 meliputi Januari hingga November 2026 sahaja.');
      const s = a26SenaraiCore_();
      if (!s.success) throw new Error(s.message || 'Data 2026 tidak tersedia.');
      const senarai = [];
      s.murid.forEach(x => {
        const b = (x.bulan || [])[mo - 1] || {s: '-'};
        if (b.s === '-') return; // belum didaftar pada bulan itu
        senarai.push({nama: x.nama, info: x.penjaga || '', status: b.s === 'Y' ? 'SUDAH' : 'BELUM'});
      });
      const sudah = senarai.filter(x => x.status === 'SUDAH').length;
      return {success: true, sesi: '2026', bulan: bulan, label: label, dijana: dijana,
        ringkasan: {murid: senarai.length, sudah: sudah, belum: senarai.length - sudah,
          kutipanRM: sudah * A26_YURAN_RM_, yuranRM: A26_YURAN_RM_,
          tunggakanKumulatifRM: s.jumlahTunggakanRM, catatan: 'Kutipan dikira ikut yuran RM' + A26_YURAN_RM_ + ' bagi setiap murid yang sudah bayar.'},
        senarai: senarai};
    }

    if (String(sesi) !== '2027') throw new Error('Sesi tidak sah.');
    if (bulan < '2026-12') throw new Error('Sesi 2027 bermula Disember 2026.');
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const nat = pm27Rows_(ss, 'NATIVE_EDAFTAR_2027'), nh = nat.hdr;
    const eb = pm27Rows_(ss, 'NATIVE_EBAYAR'), eh = eb.hdr;
    const paidEb = {}, pendingEb = {};
    let kutipanBulanan = 0;
    eb.rows.forEach(r => {
      if (lb27MonthNum_(r[eh.BULAN]) !== mo || Number(r[eh.TAHUN]) !== y) return;
      const mk = lb27Digits_(r[eh.CHILD_MYKID]), st = String(r[eh.STATUS] || '').trim().toUpperCase();
      if (st === 'SELESAI') {paidEb[mk] = true; kutipanBulanan += Number(r[eh.JUMLAH_RM]) || 0;}
      else if (st && !/TOLAK|REJECT|BATAL/.test(st)) pendingEb[mk] = true;
    });
    let kutipanDaftar = 0, daftarBaru = 0, kutipanBulanPertama = 0;
    const senarai = [];
    nat.rows.forEach(r => {
      if (String(r[nh.status_native] || '').trim() !== 'APPROVED 2027') return;
      if (lb27Key_(r[nh.approved_at]) === bulan) {daftarBaru++; kutipanDaftar += Number(r[nh.registration_paid]) || 0;}
      const mk = lb27Digits_(r[nh.mykid_text]);
      const firstKey = lb27Key_(r[nh.first_month_key]);
      if (firstKey && firstKey > bulan) return; // belum mula kelas pada bulan itu
      const firstPaid = firstKey === bulan && String(r[nh.first_month_status] || '').trim().toUpperCase() === 'SELESAI';
      if (firstPaid) kutipanBulanPertama += Number(r[nh.first_month_paid]) || 0;
      const sudah = firstPaid || !!paidEb[mk];
      senarai.push({aid: String(r[nh.application_id] || ''), nama: String(r[nh.student_name] || '').trim(),
        info: 'Tahun ' + String(r[nh.class_year] || '–').trim() + ' · ' + (String(r[nh.mode] || '').toUpperCase() === 'ONLINE' ? 'Online' : 'Fizikal'),
        status: sudah ? 'SUDAH' : (pendingEb[mk] ? 'MENUNGGU' : 'BELUM')});
    });
    senarai.sort((a, b) => a.nama.localeCompare(b.nama));
    const sudah = senarai.filter(x => x.status === 'SUDAH').length;
    const menunggu = senarai.filter(x => x.status === 'MENUNGGU').length;
    return {success: true, sesi: '2027', bulan: bulan, label: label, dijana: dijana,
      ringkasan: {murid: senarai.length, sudah: sudah, menunggu: menunggu, belum: senarai.length - sudah - menunggu,
        kutipanRM: kutipanBulanan + kutipanBulanPertama, kutipanEbayarRM: kutipanBulanan, kutipanBulanPertamaRM: kutipanBulanPertama,
        daftarBaru: daftarBaru, kutipanDaftarRM: kutipanDaftar,
        catatan: 'Kutipan = eBayar SELESAI bulan ini + yuran bulan pertama yang dibayar semasa pendaftaran. Pendaftaran baharu dikira ikut tarikh kelulusan.'},
      senarai: senarai};
  } catch (e) {return {success: false, message: e.message || 'Laporan tidak dapat dijana.'};}
}

function pagesLaporan2027Post_(body) {
  const reply = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  const deny = () => reply({success: false, message: 'Permintaan tidak dibenarkan.'});
  try {
    if (!body || typeof body !== 'object' || body.callback || body.prefix || !Array.isArray(body.args)) return deny();
    const a = body.args;
    if (body.rpc === 'laporan' && a.length === 3) return reply(lb27Laporan(a[0], a[1], a[2]));
    return deny();
  } catch (_) {return deny();}
}
