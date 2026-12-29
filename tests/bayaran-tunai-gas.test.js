// Ujian BayaranTunai2027.gs (mock; logik sebut harga eBayar distub mengikut kod sebenar secara ringkas).
const fs=require('fs'),vm=require('vm'),path=require('path');let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;console.log('PASS - '+m)}else{fail++;console.log('FAIL - '+m)}};
const ID='11111111-2222-3333-4444-555555555555';
const NH=['application_id','session','created_at','guardian_email','guardian_name','student_name','mykid_text','phone_text','address','class_year','mode','registration_kind','status_native','slip_file_url','V2_PAYMENT_OPTION','registration_fee_snapshot','first_month_fee_snapshot','total_obligation_snapshot','first_month_key','actual_verified_amount','approved_by','approved_at','rejected_reason','native_receipt_number','record_version','registration_paid','first_month_paid','first_month_status'];
const nat=[NH,NH.map(h=>({application_id:ID,session:'2027',guardian_email:'p@x.com',guardian_name:'Pak',student_name:'Ali',mykid_text:'150101101234',class_year:'4',status_native:'APPROVED 2027',first_month_key:'2026-12',first_month_paid:0,first_month_status:'BELUM BAYAR'})[h]??'')];
const eb=[Array(21).fill('h'),['r0','', 'q@x.com','999','X','DIS',2026,'','TRANSFER',50,'s','SELESAI','UPKK-M-2026-0030','a','', '', '', '', '', '', '']];
const logs=[];let breakVerify=false;
const ebSheet={getLastRow:()=>eb.length,getRange:(r,c,n,w)=>({getValues:()=>eb.slice(r-1,r-1+n).map(x=>x.slice(0,w).map(v=>breakVerify&&v==='SELESAI'&&x[4]==='Ali'?'PENDING':v))}),appendRow:row=>eb.push(row)};
const natSheet={getLastRow:()=>nat.length,getRange:(r,c,n)=>({getValues:()=>nat.slice(r-1,r-1+n)})};
const MONTHS=['JAN','FEB','MAC','APRIL','MEI','JUN','JUL','OGOS','SEPT','OKT','NOV','DIS'];
const ctx={SPREADSHEET_ID:'x',Logger:{log(){}},
 SpreadsheetApp:{openById:()=>({getSheetByName:n=>n==='NATIVE_EDAFTAR_2027'?natSheet:null}),flush(){}},
 Utilities:{formatDate:()=> '2026-12-29',getUuid:()=> 'rid-'+eb.length},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
 ContentService:{createTextOutput:t=>({setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}},
 rf27AdminAuth_:t=>{if(t!=='good')throw new Error('Sesi Admin tidak sah.');return 'admin@x.com'},la27Log_:(...a)=>logs.push(a),
 upkkNeGuard_(){},upkkNeSheet_:()=>ebSheet,
 upkkNeHeaderMap_:h=>{const m={};h.forEach((x,i)=>m[x]=i);return m},
 upkkNePeriod_:k=>{const x=/^(2026|2027)-(\d\d)$/.exec(k);if(!x)throw new Error('Bulan yuran tidak sah.');return {key:k,year:+x[1],month:MONTHS[+x[2]-1]}},
 upkkNeReceiptNumber_:(rows,year)=>{let max=0;rows.forEach(r=>{const m=String(r[12]||'').match(new RegExp('^UPKK-M-'+year+'-(\\d{4,})$'));if(m)max=Math.max(max,+m[1])});return 'UPKK-M-'+year+'-'+String(max+1).padStart(4,'0')},
 upkkNeQuoteCore_:(c,key,sh)=>{const p=ctx.upkkNePeriod_(key);if(key>'2026-12')return {status:'BELUM TERSEDIA',amount:0,canSubmit:false,month:p.month,year:p.year,monthKey:key};
   const hit=eb.slice(1).find(r=>String(r[3])===c.mykid&&r[5]===p.month&&r[6]===p.year&&['PENDING','SELESAI'].includes(r[11]));
   if(hit)return {status:hit[11],amount:0,canSubmit:false,month:p.month,year:p.year,monthKey:key};
   return {status:'BELUM BAYAR',amount:50,canSubmit:true,month:p.month,year:p.year,monthKey:key}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../gas/BayaranTunai2027.gs'),'utf8'),ctx);
let r=ctx.bt27Quote('good',ID,'2026-12');ok(r.success&&r.bolehRekod&&r.amaun===50,'sebut harga Dis 2026 RM50');
ok(!ctx.bt27Rekod('good',ID,'2026-12','2026-12-20',40,'').success&&eb.length===2,'amaun tidak sepadan ditolak, tiada tulis');
ok(!ctx.bt27Rekod('good',ID,'2026-12','2027-01-05',50,'').success&&eb.length===2,'tarikh masa depan ditolak');
ok(!ctx.bt27Rekod('bad',ID,'2026-12','2026-12-20',50,'').success&&eb.length===2,'sesi tidak sah ditolak');
ok(!ctx.bt27Rekod('good','bukan-uuid','2026-12','2026-12-20',50,'').success,'rujukan murid tidak sah ditolak');
r=ctx.bt27Rekod('good',ID,'2026-12','2026-12-20',50,'Bayar kat ustaz');
ok(r.success&&r.noResit==='UPKK-M-2026-0031'&&eb.length===3,'rekod berjaya, resit seterusnya UPKK-M-2026-0031');
const row=eb[2];ok(row[8]==='CASH'&&row[11]==='SELESAI'&&row[13]==='admin@x.com'&&row[3]==='150101101234','baris: CASH, SELESAI, APPROVED_BY admin, MyKid');
ok(logs.some(l=>l[1]==='BAYARAN TUNAI 2027'&&/UPKK-M-2026-0031/.test(l[2])),'direkod dalam Log Aktiviti');
r=ctx.bt27Rekod('good',ID,'2026-12','2026-12-20',50,'');ok(!r.success&&eb.length===3,'rekod berganda bulan sama ditolak');
eb.splice(2,1);breakVerify=true;r=ctx.bt27Rekod('good',ID,'2026-12','2026-12-20',50,'');
ok(!r.success&&r.uncertain===true,'semakan selepas tulis gagal → status belum pasti (tidak cuba semula)');
breakVerify=false;
ok(ctx.bt27Anak('good').items.length===1,'senarai murid 2027');
ok(!JSON.stringify(ctx.bt27Anak('good')).includes('150101101234'),'senarai tanpa MyKid');
console.log(pass+' PASS, '+fail+' FAIL');process.exit(fail?1:0);
