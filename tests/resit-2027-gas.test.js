const fs=require('fs'),vm=require('vm'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'..','gas','Resit2027.gs'),'utf8');
const store={};
const H=['REQUEST_ID','SUBMITTED_AT','GUARDIAN_EMAIL','CHILD_MYKID','CHILD_NAME','BULAN','TAHUN','TARIKH_BAYAR','KAEDAH','JUMLAH_RM','SLIP_URL','STATUS','NO_RESIT','APPROVED_BY','APPROVED_AT','Merged Doc ID - UPKK SL Native eBayar'];
const ledger=[H,
 ['r1','', 'ibu@gmail.com','170101010101','A','DIS','2026','','','50','','SELESAI','UPKK-M-2026-0001','adm',new Date(2026,11,1),'FILEaaaaaaaaaaaaaaaa1'],
 ['r2','', 'ibu@gmail.com','170101010101','A','JAN','2027','','','50','','PENDING','','','', ''],
 ['r3','', 'lain@gmail.com','170101010101','A','FEB','2027','','','50','','SELESAI','UPKK-M-2027-0002','adm','', 'FILEbbbbbbbbbbbbbbbb2'],
 ['r4','', 'ibu@gmail.com','180202020202','B','DIS','2026','','','50','','SELESAI','UPKK-M-2026-0003','adm','', 'FILEcccccccccccccccc3']];
const native=[['application_id','session','x','guardian_email','g','student_name','mykid_text'],['app-1','2027','', 'ibu@gmail.com','G','A','170101010101'],['app-2','2027','', 'ibu@gmail.com','G','B','180202020202']];
const ctx={console,upkkNeHeaderMap_:h=>{const m={};h.forEach((x,i)=>m[x]=i);return m;},
 upkkNeSheet_:()=>({getDataRange:()=>({getValues:()=>ledger})}),
 CacheService:{getScriptCache:()=>({put:(k,v)=>store[k]=v,get:k=>store[k]||null})},
 Utilities:{getUuid:()=>'0123456789abcdef0123456789abcdef'.replace(/./g,()=>'0123456789abcdef'[Math.floor(Math.random()*16)]),formatDate:()=>'1/12/2026',base64Encode:b=>Buffer.from(b).toString('base64')},
 DriveApp:{getFileById:id=>({isTrashed:()=>false,getMimeType:()=>'application/pdf',getBlob:()=>({getBytes:()=>[37,80,68,70]})})},
 MimeType:{PDF:'application/pdf'},ContentService:{}};
vm.createContext(ctx);vm.runInContext(code,ctx);
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' - '+m);if(!c)process.exitCode=1;};
const r=ctx.rs27ReceiptsFor_('IBU@gmail.com',[{applicationId:'app-1',studentName:'A'}],native);
ok(r.length===1&&r[0].noResit==='UPKK-M-2026-0001','hanya resit SELESAI milik anak & e-mel parent (1)');
ok(!JSON.stringify(r).includes('FILE'),'ID fail Drive tidak didedahkan');
ok(/^[0-9a-f]{64}$/.test(r[0].token),'kunci 64 hex');
const d=ctx.rs27Download(r[0].token);
ok(d.success&&d.base64==='JVBERg=='&&d.fileName==='Resit UPKK-M-2026-0001.pdf','muat turun PDF dengan kunci sah');
ok(!ctx.rs27Download('f'.repeat(64)).success,'kunci palsu ditolak');
ok(!ctx.rs27Download('../x').success,'format kunci salah ditolak');
const r2=ctx.rs27ReceiptsFor_('ibu@gmail.com',[{applicationId:'app-1'},{applicationId:'app-2'}],native);
ok(r2.length===2,'dua anak -> dua resit masing-masing');
ok(ctx.rs27ReceiptsFor_('lain@gmail.com',[{applicationId:'app-1'}],native).length===1&&true,'resit ikut e-mel ledger (lain@ ada resit FEB) ');
ok(ctx.rs27ReceiptsFor_('ibu@gmail.com',[],native).length===0,'tiada anak disahkan -> tiada resit');
