// Ujian KempenAdmin2027.gs dengan mock.
const fs=require('fs'),vm=require('vm'),path=require('path');let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;console.log('PASS - '+m)}else{fail++;console.log('FAIL - '+m)}};
const NH=['application_id','session','created_at','guardian_email','guardian_name','student_name','mykid_text','phone_text','address','class_year','mode','registration_kind','status_native','slip_file_url','V2_PAYMENT_OPTION','registration_fee_snapshot','first_month_fee_snapshot','total_obligation_snapshot','first_month_key','actual_verified_amount','approved_by','approved_at','rejected_reason','native_receipt_number','record_version','registration_paid','first_month_paid','first_month_status'];
const n=o=>NH.map(h=>o[h]===undefined?'':o[h]);
const EH=['REQUEST_ID','SUBMITTED_AT','GUARDIAN_EMAIL','CHILD_MYKID','CHILD_NAME','BULAN','TAHUN','TARIKH_BAYAR','KAEDAH','JUMLAH_RM','SLIP_URL','STATUS','NO_RESIT'];
const tabs={NATIVE_EDAFTAR_2027:[NH,
 n({application_id:'a',guardian_email:'p@x.com',guardian_name:'Pak Ali',student_name:'Ali',mykid_text:'1',phone_text:'012-345 6789',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'BELUM BAYAR',first_month_fee_snapshot:50}),
 n({application_id:'b',guardian_email:'p@x.com',guardian_name:'Pak Ali',student_name:'Abu',mykid_text:'2',phone_text:'0123456789',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'BELUM BAYAR',first_month_fee_snapshot:50}),
 n({application_id:'c',guardian_email:'q@x.com',guardian_name:'Mak Siti',student_name:'Siti',mykid_text:'3',phone_text:'0199999999',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_status:'SELESAI',first_month_paid:50})],
 NATIVE_EBAYAR:[EH],
 KempenUPKK:[['NAMA','BULAN','PHONE','MESEJ','HANTAR_PADA','STATUS','DIHANTAR_PADA','CATATAN','','SUIS'],['A','JAN','60123877014','m1','','DIJADUALKAN','','','','HIDUP'],['B','JAN','0192121202','m2','','DIHANTAR','','ok']]};
const logs=[];
const sheet=k=>tabs[k]?{getLastRow:()=>tabs[k].length,getDataRange:()=>({getValues:()=>tabs[k]})}:null;
const ctx={SPREADSHEET_ID:'x',A26_YURAN_RM_:40,SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},Utilities:{formatDate:()=>'d'},
 ContentService:{createTextOutput:t=>({setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}},
 rf27AdminAuth_:t=>{if(t!=='good')throw new Error('Sesi Admin tidak sah.');return 'a@x'},la27Log_:(...a)=>logs.push(a)};
vm.createContext(ctx);
for(const f of ['ProfilMurid2027.gs','LaporanBulanan2027.gs','KempenAdmin2027.gs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../gas/'+f),'utf8'),ctx);
let r=ctx.kpa27Status('good');
ok(r.success&&r.suis==='HIDUP'&&r.items.length===2&&r.ringkasan.DIJADUALKAN===1,'status kempen 2026 dibaca');
ok(r.items[1].phone==='60192121202','telefon dinormalkan ke 60…');
r=ctx.kpa27Senarai2027('good','2026-12');
ok(r.success&&r.items.length===1,'satu keluarga belum bayar (anak digabung)');
ok(r.items[0].anak.length===2&&r.items[0].jumlahRM===100&&r.items[0].phone==='60123456789','2 anak, RM100, telefon');
ok(/Disember 2026/.test(r.items[0].mesej)&&/Ali, Abu|Abu, Ali/.test(r.items[0].mesej),'mesej cadangan lengkap');
ok(ctx.kpa27Tanda('good','2027','Pak Ali').success&&logs.length===1&&logs[0][1]==='WHATSAPP MANUAL 2027','klik direkod dalam log');
ok(!ctx.kpa27Status('bad').success&&!ctx.kpa27Senarai2027('bad','2026-12').success&&!ctx.kpa27Tanda('bad','2026','x').success,'sesi tidak sah ditolak');
ok(!ctx.pagesKempenAdmin2027Post_({rpc:'hantar',args:['good']}).success,'tiada rpc hantar automatik');
console.log(pass+' PASS, '+fail+' FAIL');process.exit(fail?1:0);
