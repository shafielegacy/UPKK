const fs=require('fs'),vm=require('vm');
const code=fs.readFileSync(require("path").join(__dirname,"..","gas","TukarEmel2027.gs"),'utf8');
let calls=0, writes=[];
function mkSheet(name,values){return {getName:()=>name,getDataRange:()=>({getValues:()=>{calls++;return values.map(r=>r.slice());}}),
 getRange:(r,c)=>({getFormula:()=>'',setValue:v=>{writes.push([name,r,c,v]);values[r-1][c-1]=v;},getValue:()=>values[r-1][c-1]})};}
const data={
 'DAFTAR UPKK':[['Timestamp','Email address','NAMA PENJAGA (SAMA SEPERTI MYKAD)','NAMA MURID (SAMA SEPERTI MYKID)','NO. TELEFON'],['t','A@x.my','Ibu A','Anak A1',123452319],['t','b@gmail.com','Ibu B','Anak B',111]],
 'NATIVE_EDAFTAR_2027':[['application_id','guardian_email','guardian_name','student_name','phone_text'],['1','a@x.my','IBU A','ANAK A2','0126742319'],['2','c@gmail.com','Ibu C','Anak C','0199']],
 'NATIVE_EBAYAR':[['REQUEST_ID','GUARDIAN_EMAIL'],['r1','a@x.my']],
 'REFERRAL_2027':[['ref_id','referrer_email','registrant_email'],['x','a@x.my','b@gmail.com']],
 'REFERRAL_KOD_2027':[['code','guardian_email'],['K1','A@X.MY']],
 'UPKK JAN 2026':[['Timestamp','Email address'],['t','a@x.my']],
 'DATA':[['BIL']]};
const sheets=Object.entries(data).map(([n,v])=>mkSheet(n,v));
const ss={getSheets:()=>sheets,getSheetByName:n=>sheets.find(s=>s.getName()===n)||null,insertSheet:n=>{const s=mkSheet(n,[[]]);s.getRange=()=>({setValues:()=>({setFontWeight(){}}),});s.setFrozenRows=()=>{};s.appendRow=r=>writes.push(['LOG',r]);sheets.push(s);return s;}};
let mails=[];
const ctx={SPREADSHEET_ID:'X',SpreadsheetApp:{openById:()=>ss,flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
 MailApp:{getRemainingDailyQuota:()=>100,sendEmail:o=>mails.push(o.to)},Utilities:{formatDate:()=>'d'},ContentService:{},console,
 rf27AdminAuth_:t=>{if(t!=='ok')throw new Error('Sesi Admin tidak sah.');return 'admin@x';}};
vm.createContext(ctx);vm.runInContext(code,ctx);
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' - '+m);if(!c)process.exitCode=1;};
let p=ctx.te27Preview('ok','a@x.my');
ok(p.success&&p.total===6,'preview jumpa 6 sel (case-insensitive) total='+p.total);
ok(JSON.stringify(p.phoneTails)==='["2319"]','4 digit telefon '+JSON.stringify(p.phoneTails));
ok(p.students.length===2&&p.guardians.length===1,'murid 2, penjaga 1 (IBU A digabung)');
ok(calls===6,'1 bacaan per tab: '+calls+' panggilan');
ok(!ctx.te27Preview('bad','a@x.my').success,'token salah ditolak');
ok(!ctx.te27Apply('ok','a@x.my','b@gmail.com','sebab ujian',6).success,'e-mel milik keluarga lain disekat');
ok(writes.length===0,'tiada tulisan selepas disekat');
ok(!ctx.te27Apply('ok','a@x.my','new@yahoo.com','sebab ujian',6).success,'bukan Gmail ditolak');
ok(!ctx.te27Apply('ok','a@x.my','new@gmail.com','sebab ujian',5).success,'jumlah berubah ditolak');
ok(!ctx.te27Apply('ok','a@x.my','x@moe.gov.my','sebab ujian',6).success&&writes.length===0,'moe.gov.my (bukan DELIMa) ditolak');
let r=ctx.te27Apply('ok','a@x.my','new@gmail.com','sebab ujian',6);
ok(r.success&&r.total===6,'apply berjaya 6 sel');
ok(writes.filter(w=>w[0]!=='LOG').length===6,'tepat 6 sel ditulis');
ok(data['REFERRAL_2027'][1][2]==='b@gmail.com','sel e-mel lain tak disentuh');
ok(mails.join()==='new@gmail.com,a@x.my','e-mel pengesahan ke baharu + notis ke lama');

// DELIMa diterima (ujian berasingan atas data segar)
{const d2=JSON.parse(JSON.stringify(data));}
{
 const nonLog=()=>writes.filter(w=>w[0]!=='LOG').length, writes0=nonLog();
 const r2=ctx.te27Apply('ok','new@gmail.com','g-12345@moe-dl.edu.my','ujian DELIMa',6);
 ok(r2.success&&nonLog()-writes0===6,'DELIMa @moe-dl.edu.my diterima ('+(r2.message||'')+')');
}
