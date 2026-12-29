// Ujian ProfilMurid2027.gs dengan mock (tiada sambungan sebenar).
const fs=require('fs'),vm=require('vm'),path=require('path');let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;console.log('PASS - '+m)}else{fail++;console.log('FAIL - '+m)}};
const NH=['application_id','session','created_at','guardian_email','guardian_name','student_name','mykid_text','phone_text','address','class_year','mode','registration_kind','status_native','slip_file_url','V2_PAYMENT_OPTION','registration_fee_snapshot','first_month_fee_snapshot','total_obligation_snapshot','first_month_key','actual_verified_amount','approved_by','approved_at','rejected_reason','native_receipt_number','record_version','registration_paid','first_month_paid','first_month_status'];
const nrow=o=>NH.map(h=>o[h]===undefined?'':o[h]);
const EH=['REQUEST_ID','SUBMITTED_AT','GUARDIAN_EMAIL','CHILD_MYKID','CHILD_NAME','BULAN','TAHUN','TARIKH_BAYAR','KAEDAH','JUMLAH_RM','SLIP_URL','STATUS','NO_RESIT'];
const erow=o=>EH.map(h=>o[h]===undefined?'':o[h]);
const tabs={NATIVE_EDAFTAR_2027:[NH,nrow({application_id:'id1',guardian_email:'Ali@Gmail.com',guardian_name:'Ali',student_name:'Umar',mykid_text:'150101101234',phone_text:'0123456789',class_year:'4',mode:'fizikal',status_native:'APPROVED 2027',native_receipt_number:'UPKK-N-2027-0001',actual_verified_amount:90,slip_file_url:'https://drive.google.com/secret'})],
 NATIVE_EBAYAR:[EH,erow({GUARDIAN_EMAIL:'ali@gmail.com',CHILD_NAME:'Umar',BULAN:'JAN',TAHUN:'2027',JUMLAH_RM:40,STATUS:'SELESAI',NO_RESIT:'UPKK-M-2027-0003',SLIP_URL:'https://drive.google.com/secret2'})]};
const sheet=n=>tabs[n]?{getLastRow:()=>tabs[n].length,getDataRange:()=>({getValues:()=>tabs[n]})}:null;
const ctx={SPREADSHEET_ID:'x',SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},Utilities:{formatDate:()=>'1/1/2027'},
 ContentService:{createTextOutput:t=>({setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}},
 rf27AdminAuth_:t=>{if(t!=='good')throw new Error('Sesi Admin tidak sah.');return 'a@x'},
 a26SenaraiCore_:()=>({success:true,murid:[{nama:'Raisha',penjaga:'Ali',email:'ali@gmail.com',tel:'6789',tarikhDaftar:'1/1/2026',statusDaftar:'SELESAI',bulan:[{b:'Jan',s:'N'}],belum:1,tunggakanRM:40},{nama:'Lain',penjaga:'Abu',email:'abu@gmail.com',bulan:[],belum:0,tunggakanRM:0}]})};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../gas/ProfilMurid2027.gs'),'utf8'),ctx);
let r=ctx.pm27Cari('good','ali@gmail.com');
ok(r.success&&r.profiles.length===1,'cari ikut e-mel: 1 keluarga');
const p=r.profiles[0];
ok(p.anak2026.length===1&&p.anak2026[0].nama==='Raisha'&&p.tunggakan2026RM===40,'anak 2026 + tunggakan');
ok(p.anak2027.length===1&&p.anak2027[0].mykid==='1234'&&p.anak2027[0].mod==='FIZIKAL','anak 2027, MyKid 4 digit');
ok(p.bayaran2027.length===1&&p.bayaran2027[0].resit==='UPKK-M-2027-0003','bayaran 2027');
ok(!JSON.stringify(r).includes('drive.google.com')&&!JSON.stringify(r).includes('150101101234'),'tiada URL slip / MyKid penuh');
r=ctx.pm27Cari('good','umar');ok(r.success&&r.profiles.length===1&&r.profiles[0].email==='ali@gmail.com','cari ikut nama murid 2027');
r=ctx.pm27Cari('good','ab');ok(!r.success,'kurang 3 huruf ditolak');
r=ctx.pm27Cari('bad','ali@gmail.com');ok(!r.success,'sesi tidak sah ditolak');
ok(!ctx.pagesProfilMurid2027Post_({rpc:'x',args:[]}).success,'rpc tidak dikenali ditolak');
console.log(pass+' PASS, '+fail+' FAIL');process.exit(fail?1:0);
