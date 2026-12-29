// Ujian LaporanBulanan2027.gs dengan mock (tiada sambungan sebenar).
const fs=require('fs'),vm=require('vm'),path=require('path');let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;console.log('PASS - '+m)}else{fail++;console.log('FAIL - '+m)}};
const NH=['application_id','session','created_at','guardian_email','guardian_name','student_name','mykid_text','phone_text','address','class_year','mode','registration_kind','status_native','slip_file_url','V2_PAYMENT_OPTION','registration_fee_snapshot','first_month_fee_snapshot','total_obligation_snapshot','first_month_key','actual_verified_amount','approved_by','approved_at','rejected_reason','native_receipt_number','record_version','registration_paid','first_month_paid','first_month_status'];
const n=o=>NH.map(h=>o[h]===undefined?'':o[h]);
const EH=['REQUEST_ID','SUBMITTED_AT','GUARDIAN_EMAIL','CHILD_MYKID','CHILD_NAME','BULAN','TAHUN','TARIKH_BAYAR','KAEDAH','JUMLAH_RM','SLIP_URL','STATUS','NO_RESIT'];
const e=o=>EH.map(h=>o[h]===undefined?'':o[h]);
const tabs={NATIVE_EDAFTAR_2027:[NH,
 n({application_id:'a',student_name:'Ali',mykid_text:'111111111111',class_year:'4',mode:'FIZIKAL',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'SELESAI',first_month_paid:50,registration_paid:50,approved_at:'15/11/2026'}),
 n({application_id:'b',student_name:'Badrul',mykid_text:'222222222222',class_year:'3',mode:'ONLINE',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'BELUM BAYAR',registration_paid:50,approved_at:'2/12/2026'}),
 n({application_id:'c',student_name:'Chen',mykid_text:'333333333333',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'BELUM BAYAR',registration_paid:50,approved_at:'3/12/2026'}),
 n({application_id:'d',student_name:'Dina',mykid_text:'444444444444',status_native:'REJECTED 2027',first_month_key:'2026-12'}),
 n({application_id:'e',student_name:'Eli',mykid_text:'555555555555',status_native:'APPROVED 2027',first_month_key:'2027-01',first_month_status:'SELESAI',first_month_paid:50,registration_paid:50,approved_at:'20/12/2026'})],
 NATIVE_EBAYAR:[EH,e({CHILD_MYKID:'222222222222',BULAN:'DIS',TAHUN:'2026',JUMLAH_RM:50,STATUS:'SELESAI'}),e({CHILD_MYKID:'333333333333',BULAN:'DIS',TAHUN:'2026',JUMLAH_RM:50,STATUS:'PENDING'}),e({CHILD_MYKID:'111111111111',BULAN:'JAN',TAHUN:'2027',JUMLAH_RM:50,STATUS:'SELESAI'})]};
const sheet=k=>tabs[k]?{getLastRow:()=>tabs[k].length,getDataRange:()=>({getValues:()=>tabs[k]})}:null;
const ctx={SPREADSHEET_ID:'x',A26_YURAN_RM_:40,SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},Utilities:{formatDate:()=>'29/12/2026 18:00'},
 ContentService:{createTextOutput:t=>({setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}},
 rf27AdminAuth_:t=>{if(t!=='good')throw new Error('Sesi Admin tidak sah.');return 'a@x'},
 a26SenaraiCore_:()=>({success:true,jumlahTunggakanRM:80,murid:[{nama:'R',penjaga:'P',bulan:[{b:'Jan',s:'Y'},{b:'Feb',s:'N'}]},{nama:'S',penjaga:'Q',bulan:[{b:'Jan',s:'-'},{b:'Feb',s:'Y'}]}]})};
vm.createContext(ctx);
for(const f of ['ProfilMurid2027.gs','LaporanBulanan2027.gs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../gas/'+f),'utf8'),ctx);
let r=ctx.lb27Laporan('good','2027','2026-12');
const st=Object.fromEntries((r.senarai||[]).map(x=>[x.nama,x.status]));
ok(r.success&&r.senarai.length===3,'Dis 2026: 3 murid (ditolak & belum mula dikecualikan)');
ok(st.Ali==='SUDAH'&&st.Badrul==='SUDAH'&&st.Chen==='MENUNGGU','status bulan pertama / eBayar / menunggu');
ok(r.ringkasan.kutipanRM===100&&r.ringkasan.kutipanEbayarRM===50&&r.ringkasan.kutipanBulanPertamaRM===50,'kutipan Dis = RM100');
ok(r.ringkasan.daftarBaru===3&&r.ringkasan.kutipanDaftarRM===150,'pendaftaran baharu Dis ikut tarikh lulus');
r=ctx.lb27Laporan('good','2027','2027-01');
const s2=Object.fromEntries(r.senarai.map(x=>[x.nama,x.status]));
ok(r.senarai.length===4&&s2.Ali==='SUDAH'&&s2.Eli==='SUDAH'&&s2.Badrul==='BELUM','Jan 2027: Eli mula Jan, Ali bayar eBayar');
r=ctx.lb27Laporan('good','2026','2026-02');
ok(r.success&&r.senarai.length===2&&r.ringkasan.sudah===1&&r.ringkasan.kutipanRM===40,'2026 Feb');
r=ctx.lb27Laporan('good','2026','2026-01');ok(r.senarai.length===1,'2026 Jan: murid belum daftar dikecualikan');
ok(!ctx.lb27Laporan('good','2026','2026-12').success,'2026 Dis ditolak');
ok(!ctx.lb27Laporan('good','2027','2026-11').success,'2027 sebelum Dis ditolak');
ok(!ctx.lb27Laporan('bad','2027','2026-12').success,'sesi tidak sah ditolak');
ok(!JSON.stringify(ctx.lb27Laporan('good','2027','2026-12')).match(/\d{12}/),'tiada MyKid dalam laporan');
console.log(pass+' PASS, '+fail+' FAIL');process.exit(fail?1:0);
