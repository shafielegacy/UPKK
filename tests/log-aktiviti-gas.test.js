// Ujian ringkas LogAktiviti2027.gs dengan mock GAS (tiada sambungan sebenar).
const fs=require('fs'),vm=require('vm'),path=require('path');
const rows=[['MASA','ADMIN','TINDAKAN','BUTIRAN']];let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;console.log('PASS - '+m)}else{fail++;console.log('FAIL - '+m)}};
const sheet={appendRow:r=>rows.push(r),getLastRow:()=>rows.length,getRange:(r,c,n)=>({getValues:()=>rows.slice(r-1,r-1+n),setValues(){return this},setFontWeight(){}}),setFrozenRows(){}};
const ctx={SPREADSHEET_ID:'x',Logger:{log(){}},SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet,insertSheet:()=>sheet})},
 Utilities:{formatDate:()=>'29/12/2026 18:00'},ContentService:{createTextOutput:t=>({t,setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}},
 rf27AdminAuth_:t=>{if(t!=='good')throw new Error('Sesi Admin tidak sah.');return 'admin@x'}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../gas/LogAktiviti2027.gs'),'utf8'),ctx);
const tok='a'.repeat(8)+'-'+'b'.repeat(4)+'-'+'c'.repeat(4)+'-'+'d'.repeat(4)+'-'+'e'.repeat(12);
ctx.la27Log_('admin@x','LOG MASUK','=HYPERLINK("bad") token '+tok+tok);
const last=rows[rows.length-1];
ok(!String(last[3]).startsWith('='),'formula injection dibuang');
ok(String(last[3]).includes('[token]')&&!String(last[3]).includes(tok),'token disembunyikan');
const r=ctx.pagesLogAktiviti2027Post_({rpc:'senarai',args:['good',10]});
ok(r.success&&r.items.length===1&&r.items[0].tindakan==='LOG MASUK','senarai dengan sesi sah');
ok(!ctx.pagesLogAktiviti2027Post_({rpc:'senarai',args:['bad']}).success,'sesi tidak sah ditolak');
ok(!ctx.pagesLogAktiviti2027Post_({rpc:'tulis',args:['good']}).success,'rpc tidak dikenali ditolak');
let threw=false;try{ctx.SpreadsheetApp.openById=()=>{throw new Error('x')};ctx.la27Log_('a','b','c')}catch(e){threw=true}
ok(!threw,'la27Log_ tidak melontar ralat bila sheet gagal');
console.log(pass+' PASS, '+fail+' FAIL');process.exit(fail?1:0);
