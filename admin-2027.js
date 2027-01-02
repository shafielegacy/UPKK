/* UPKK SL — Native Admin 2027, shared login surface. CLOSED by default.
 * No duplicate login tab, no Legacy session writes, no plaintext password.
 */
(function(){
 'use strict';
 const cfg=window.UPKK_ADMIN_2027_CONFIG||{};
 const enabled=cfg.enabled===true&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(cfg.endpoint||'');
 if(!enabled)return;
 const googleEnabled=cfg.googleEnabled===true;
 const googleOnly=googleEnabled&&cfg.googleOnly===true;
 const googleRequestKey='upkk:admin:google:v23';
 let ticket='',token='',email='',busy=false,items=[],itemsReady=false,filter='ALL',query='';
 let monthlyEntries=[],monthlyReady=false,legacyLoaded=false,legacyData=null,activeYear='2026',activeMenu='dashboard';
 let adminPanes=null, dashboardRequest=null, monthlyRequest=null, monthlyDecision=null;
 const dashboardMenus=['dashboard','status','kutipan'];
 let googlePending=null,googleAttempt=null,preparingGoogle=false;
 const $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const status=s=>{const n=$('native-admin-message');if(n)n.textContent=s||'';};
 async function rpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesAdminNativeV2Production',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('Respons pelayan tidak tersedia');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia.'};}
   finally{clearTimeout(timeout);}
 }
 function setBusy(value){busy=value;['native-admin-refresh','native-admin-google'].forEach(id=>{const n=$(id);if(n)n.disabled=busy||(id==='native-admin-google'&&preparingGoogle);});}
 function makeButton(label,id,handler){const b=el('button',label,'btn btn-green');b.type='button';b.id=id;b.onclick=handler;return b;}
 function makeField(label,type,id){const wrap=el('div',undefined,'fg'),caption=el('label',label,'form-lbl'),input=el('input',undefined,'form-inp');caption.htmlFor=id;input.id=id;input.type=type;wrap.append(caption,input);return wrap;}
 function switchView(which){
   $('native-admin-otp').hidden=which!=='otp';
   $('native-admin-dashboard').hidden=which!=='dashboard'||activeYear!=='2027';
   $('native-admin-switch').hidden=which!=='parent';
   $('native-admin-switch').style.display=which==='parent'?'':'none';
   $('native-admin-parent').hidden=which==='parent';
   $('native-admin-panel').hidden=which==='parent';
   $('native-admin-legacy').hidden=which!=='parent';
   const parentToggle=$('native-parent-toggle');
   if(parentToggle)parentToggle.style.display=which==='parent'?'':'none';
   const wrap=document.querySelector('#page-login .login-wrap');
   const head=document.querySelector('#page-login .login-head');
   const foot=document.querySelector('#page-login .login-foot');
   if(wrap)wrap.style.maxWidth='';
   if(head)head.style.display='';
   if(foot)foot.style.display='';
   if(which==='otp'&&googleEnabled)void prepareAdminGoogle();
   if(which==='parent'){
     googlePending=null;
     ticket='';token='';email='';items=[];itemsReady=false;dashboardCounts2027=null;roster2027?.reset();legacyData=null;legacyLoaded=false;
     monthlyReady=false;monthlyEntries=[];monthlyRequest=null;monthlyDecision=null;activeYear='2026';activeMenu='dashboard';
     renderMonthlyPayments();monthlyMessage('');updateMonthlyControls();
     dashboardRequest=null;
     for(const view of dashboardMounts2027()){view.replaceChildren();view.removeAttribute('aria-busy');}
     const adminPage=$('page-admin');
     if(adminPage)adminPage.classList.remove('native-otp-premium');
     const sel=$('native-admin-session-select');if(sel)sel.value='2026';
     const legacy=$('native-admin-legacy');
     if(legacy)legacy.hidden=false;
   }
 }

 const navItems=[
  ['dashboard','Dashboard Utama'],
  ['status','Status Bulanan'],
  ['kutipan','Kutipan per Bulan'],
  ['murid','Pengurusan Murid'],
  ['profil','Profil Murid'],
  ['bayaran','Senarai Bayaran'],
  ['tunai','Bayaran Tunai'],
  ['duplikat','Scan Duplikat MyKid'],
  ['laporan','Laporan Bulanan'],
  ['kempen','Kempen WhatsApp'],
  ['emel','Tukar E-mel'],
  ['log','Log Aktiviti'],
  ['whatsapp','💬 Jemputan WhatsApp']
 ];
 function createNavigation(){
   const body=$('admin-tab-dashboard')?.querySelector('.adm-body');
   const bar=$('page-admin')?.querySelector('.adm-tab-bar');
   if(!body||!bar||adminPanes)return;
   adminPanes={};
   const oldStats=body.querySelector('.adm-stats');
   const statusBlock=$('adm-bulan-grid')?.closest('.adm-sec');
   const chartBlock=$('adm-chart-sec');
   const oldScan=$('btn-scan-duplikat')?.closest('.adm-sec');
   const native=$('native-admin-dashboard');
   const monthly=$('native-admin-monthly');
   const listing=$('native-admin-list');
   const results=$('native-admin-results');
   const navRefresh=$('native-admin-refresh');
   const nodes=[...native?.children||[]];
   const nativeSearch=nodes.find(n=>n.querySelector?.('input[type="search"]'));
   // Route existing elements to exactly one visual panel each; IDs and handlers preserved.
   const panel=(year,menu,title)=>{
     const p=el('section');p.className='upkk-admin-view';p.id='upkk-admin-'+year+'-'+menu;
     p.setAttribute('aria-label',title);p.hidden=true;p.style.display='none';
     const heading=el('h2',title);heading.className='upkk-admin-view-title';p.append(heading);
     body.append(p);adminPanes[year+'-'+menu]=p;return p;
   };
   for(const year of ['2026','2027'])for(const [name,label] of navItems)panel(year,name,label+' · '+year);
   const put=(year,menu,node)=>{if(node)adminPanes[year+'-'+menu].append(node);};
   put('2026','dashboard',oldStats);
   put('2026','status',statusBlock);
   put('2026','kutipan',chartBlock);
   for(const menu of dashboardMenus){
     const content=el('div');
     content.id='upkk-admin-2027-'+menu+'-data';
     put('2027',menu,content);
   }
   // Existing 2027 registration workflow remains live inside Pengurusan Murid.
   if(nativeSearch)put('2027','murid',nativeSearch);
   if(navRefresh)put('2027','murid',navRefresh);
   if(results)put('2027','murid',results);
   if(listing)put('2027','murid',listing);
   // Tukar E-mel Penjaga: menu sendiri; seksyen dipindah ke panel tahun aktif bila menu dibuka.
   put('2027','emel',$('native-admin-tukaremel'));
   put('2027','log',buildLogSection());
   put('2027','profil',buildProfilSection());
   roster2027=buildRoster2027(nativeSearch,navRefresh,results,listing);
   // Monthly eBayar listing and approval buttons stay unchanged.
   put('2027','bayaran',monthly);
   // Program Rujukan 2027 dipaparkan bawah Senarai Bayaran.
   put('2027','bayaran',$('native-admin-referral'));
   // Jemputan Group WhatsApp 2027 (Fonnte) di bawah Pengurusan Murid.
   put('2027','whatsapp',$('native-admin-wablast'));
   {const m=el('p','Jemputan WhatsApp hanya untuk sesi 2027.');m.className='upkk-admin-note';put('2026','whatsapp',m);}
   // Pengurusan Murid 2026: senarai baca sahaja melalui sesi Admin (Google).
   put('2026','murid',buildMurid2026Section());
   const monthly2026=el('div');monthly2026.id='upkk-admin-2026-rekod';
   put('2026','bayaran',monthly2026);
   for(const year of ['2026','2027'])put(year,'duplikat',buildDuplikatSection(year));
   for(const year of ['2026','2027'])put(year,'laporan',buildLaporanSection(year));
   for(const year of ['2026','2027'])put(year,'kempen',buildKempenSection(year));
   put('2027','tunai',buildTunaiSection());
   {const m=el('p','Rekod bayaran tunai hanya untuk sesi 2027. Rekod 2026 kekal melalui Google Form sedia ada.');m.className='upkk-admin-note';put('2026','tunai',m);}
   // Do not expose the old MyKid scan API button.
   if(oldScan){oldScan.hidden=true;oldScan.style.display='none';}
   const nativeLogout=$('native-admin-logout');if(nativeLogout)nativeLogout.remove();
   const menu=$('native-admin-menu');
   if(!menu){
     const nav=el('nav');nav.id='native-admin-menu';nav.setAttribute('aria-label','Menu dashboard Admin');
     for(const [key,label] of navItems){
       const btn=el('button',label);btn.type='button';btn.className='upkk-admin-menu-btn';
       btn.dataset.adminMenu=key;btn.addEventListener('click',()=>selectMenu(key));
       if(key==='whatsapp')btn.style.cssText='background:#25D366;color:#fff;font-weight:700;border-color:#1da851';
       nav.append(btn);
     }
     bar.prepend(nav);
   }
 }
 function render2026Payments(){
   const holder=$('upkk-admin-2026-rekod');if(!holder)return;
   holder.replaceChildren();
   const rows=Array.isArray(legacyData?.rekod)?legacyData.rekod:[];
   if(!rows.length){holder.append(el('p','Tiada rekod bayaran untuk dipaparkan.'));return;}
   const subtitle=el('p','Rekod sejarah 2026 — bacaan sahaja.');
   subtitle.className='upkk-admin-note';holder.append(subtitle);
   const search=el('input');search.type='search';search.className='form-inp';
   search.placeholder='Cari murid / bulan / status';search.setAttribute('aria-label','Cari rekod bayaran 2026');
   const results=el('div');holder.append(search,results);
   const draw=()=>{
     const q=search.value.trim().toLocaleLowerCase('ms-MY');
     results.replaceChildren();
     const found=rows.filter(x=>[x.namaMurid,x.bulanLabel,x.status,x.noResit].some(v=>String(v||'').toLocaleLowerCase('ms-MY').includes(q)));
     const count=el('p',found.length+' rekod ditemui');count.className='upkk-admin-note';results.append(count);
     for(const x of found.slice(0,100)){
       const card=el('article');card.className='upkk-admin-payment-row';
       card.append(el('strong',String(x.namaMurid||'Murid')));
       card.append(el('p',String(x.bulanLabel||'')+' · '+String(x.status||'')+' · RM'+(Number(x.jumlah)||0).toFixed(2)));
       results.append(card);
     }
     if(found.length>100)results.append(el('p','100 rekod pertama dipaparkan. Tapis carian untuk melihat rekod lain.'));
   };
   search.addEventListener('input',draw);draw();
 }
 function selectMenu(name){
   if(!token||!adminPanes)return;
   activeMenu=navItems.some(([key])=>key===name)?name:'dashboard';
   if(typeof window.__upkkMenuLabel==='function')window.__upkkMenuLabel(activeMenu);
   if(activeMenu==='kempen'&&activeYear==='2026')void loadKempen2026();
   if(activeMenu==='tunai'&&activeYear==='2027')void loadTunaiAnak();
   if(activeMenu==='profil'){const sec=$('amd-profil'),pane=adminPanes[activeYear+'-profil'];if(sec&&pane&&sec.parentNode!==pane)pane.append(sec);setTimeout(()=>$('amd-profil-q')?.focus(),50);}
   if(activeMenu==='log'){const sec=$('amd-log'),pane=adminPanes[activeYear+'-log'];if(sec&&pane&&sec.parentNode!==pane)pane.append(sec);void loadLog();}
   if(activeMenu==='emel'){const sec=$('native-admin-tukaremel'),pane=adminPanes[activeYear+'-emel'];if(sec&&pane&&sec.parentNode!==pane)pane.append(sec);}
   for(const [key,panel] of Object.entries(adminPanes)){
     const visible=key===activeYear+'-'+activeMenu;
     panel.hidden=!visible;panel.style.display=visible?'block':'none';
   }
   if(typeof window.__upkkMenuLabel==='function')window.__upkkMenuLabel(activeMenu);
   for(const button of $('native-admin-menu')?.querySelectorAll('button')||[]){
     const selected=button.dataset.adminMenu===activeMenu;
     button.classList.toggle('active',selected);
     if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
   }
   if(activeYear==='2026'&&activeMenu==='kutipan'&&legacyLoaded&&legacyData&&typeof renderChart==='function'){
     renderChart(legacyData.perBulan||[],legacyData.currentMonthNum);
   }
   if(activeYear==='2027'&&dashboardMenus.includes(activeMenu))void refreshDashboard2027();
   if(activeYear==='2027'&&activeMenu==='bayaran')void refreshMonthly();
   if(activeYear==='2027'&&activeMenu==='whatsapp')void loadWaBlast();
   if(activeYear==='2026'&&activeMenu==='murid'&&!murid2026Loaded)void loadMurid2026();
   if(typeof window.switchAdminTab==='function')window.switchAdminTab('dashboard');
 }

 function showSession(year){
   if(!token)return;
   activeYear=year==='2027'?'2027':'2026';
   const picker=$('native-admin-session-select');if(picker)picker.value=activeYear;
   for(const b of document.querySelectorAll('.upkk-ses-tog button')){const on=b.dataset.sesi===activeYear;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');}
   const native=$('native-admin-dashboard');if(native)native.hidden=true;
   const original=$('admin-tab-dashboard')?.querySelector('.adm-body');
   if(original)for(const node of [...original.children]){
     if(node.classList.contains('upkk-admin-view'))continue;
     node.hidden=true;node.style.display='none';
   }
   if(typeof window.showPage==='function')window.showPage('page-admin');
   selectMenu(activeMenu);
   if(activeYear==='2027')refresh(activeMenu==='bayaran');
   else if(legacyLoaded&&legacyData)renderLegacy2026(legacyData);
   else loadLegacy2026();
 }
 function renderLegacy2026(data){
   if(!token||activeYear!=='2026'||!data?.success)return;
   if(typeof _adminData!=='undefined')_adminData=data;
   if($('a-nama'))$('a-nama').textContent=String(S.user?.nama||'Admin');
   if(typeof renderAdminStats==='function')renderAdminStats(data);
   if(typeof renderAdminBulan==='function')renderAdminBulan(data.perBulan||[],data.jumlahMurid||0);
   if(activeMenu==='kutipan'&&typeof renderChart==='function')renderChart(data.perBulan||[],data.currentMonthNum);
   render2026Payments();
   // Do not invoke Legacy getSenaraiByuran/getTiadaBayarDanKonsisten without an OTP-scoped backend.
   const list=$('adm-rekod-list');
   if(list){
     list.replaceChildren();
     for(const x of (Array.isArray(data.rekod)?data.rekod:[]).slice(0,250)){
       const p=el('p',String(x.namaMurid||'Murid')+' · '+String(x.bulanLabel||'')+' · '+String(x.status||''));
       p.style.cssText='font-size:12px;padding:8px;border-bottom:1px solid #d5e5d4';
       list.append(p);
     }
   }
 }
 async function loadLegacy2026(){
   if(!token)return;
   const t=token;status('Memuatkan dashboard pentadbir...');
   const response=await rpc('getAdminLegacy2026ReadOnly',[t]);
   if(!token||token!==t)return;
   if(handleExpiredAdmin(response,t))return;
   legacyLoaded=!!response.success;
   if(!response.success){showSession('2027');status('Data 2026 belum tersedia; memaparkan sesi 2027. '+String(response.message||''));return;}
   legacyData=response;showSession('2026');
   status('Dashboard Premium 2026 · sesi Admin disahkan.');
 }
 window.UPKKAdminStartOtp=function(prefill){
   const field=$('native-admin-email');
   if(field&&prefill)field.value=String(prefill).trim().toLowerCase();
   switchView('otp');
   if(typeof window.showPage==='function')window.showPage('page-login');
 };
 const rosterMode2027=x=>String(x.modKelas||'').trim().toUpperCase();
 // Rekod ujian tidak masuk bilangan, senarai atau PDF. Jika respons pelayan tiada
 // registration_kind, rekod dikenal melalui nama murid DAN penjaga bertanda DUMMY.
 const isDummy2027=x=>[x.registrationKind,x.registration_kind].some(v=>String(v||'').trim().toUpperCase()==='DUMMY')||
   (/^DUMMY\b/i.test(String(x.murid||'').trim())&&/^DUMMY\b/i.test(String(x.penjaga||'').trim()));
 // One A4 page. Render locally so names never leave the admin browser.
 function rosterPdf2027(rows,subtitle,date){
   const canvas=document.createElement('canvas');
   canvas.width=2380;canvas.height=3368;
   const ctx=canvas.getContext('2d');
   ctx.scale(4,4);
   const green='#10543f',ink='#162e29';
   function box(x,y,width,height,color){
     ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
   }
   function label(value,x,y,size,width,color=ink,bold=false){
     ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
     ctx.fillStyle=color;ctx.fillText(String(value),x,y,width);
   }
   box(0,0,595,842,'#fff');
   box(24,24,4,36,'#c19642');
   label('KAFA & UPKK SYAFIE LEGACY    /    SESI 2027',36,34,9,380,green,true);
   label('Senarai murid',35,57,21,360,ink,true);
   label(rows.length+' murid',477,52,15,92,green,true);
   label(subtitle,24,78,10,547,green,true);
   const cols=rows.length>40?2:1;
   const per=Math.ceil(rows.length/cols);
   const width=cols===1?547:266;
   const step=Math.min(29,688/per);
   const size=cols===1?10.5:Math.min(8.5,step*.48);
   const nameWidth=width-(cols===1?122:72);
   for(let c=0;c<cols;c++){
     const left=24+c*(width+15);
     box(left,90,width,18,green);
     label('Bil.',left+4,102,8,14,'white',true);
     label('Nama murid',left+22,102,8,nameWidth,'white',true);
     label('Tahun / Mod',left+width-(cols===1?91:46),102,7.3,43,'white',true);
   }
   rows.forEach((r,i)=>{
     const left=24+Math.floor(i/per)*(width+15),y=108+i%per*step;
     if(i%2===0)box(left,y,width,step,'#edf5f1');
     const mid=y+step/2+size*.33;
     label(i+1,left+4,mid,size,16,green,true);
     const name=String(r.murid||'Nama belum diisi').trim();
     ctx.font=size+'px Arial, sans-serif';
     if(ctx.measureText(name).width>nameWidth && name.includes(' ')){
       const split=Array.from(name.matchAll(/ /g),m=>m.index)
         .reduce((a,b)=>Math.abs(a-name.length/2)<Math.abs(b-name.length/2)?a:b);
       const small=Math.min(size,step*.44);
       label(name.slice(0,split),left+22,mid-step*.25,small,nameWidth);
       label(name.slice(split+1),left+22,mid+step*.22,small,nameWidth);
     }else label(name,left+22,mid,size,nameWidth);
     const mode={ONLINE:'Online',FIZIKAL:'Fizikal'}[rosterMode2027(r)]||'–';
     label((r.tahun||'–')+' / '+mode,left+width-(cols===1?91:46),mid,size,43,green,true);
   });
   box(24,804,547,1,'#a5bdb4');
   label('Kegunaan dalaman sahaja   •   Murid diluluskan',24,818,8,335,green);
   label(date,442,818,8,85,green);
   label('1 / 1',548,818,8,23,green,true);

   // PDF offsets refer to bytes, including the binary JPEG stream.
   const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]),c=>c.charCodeAt(0));
   const chunks=[],offsets=[];
   let length=0;
   function add(part){chunks.push(part);length+=typeof part==='string'?part.length:part.byteLength;}
   function object(id,body){
     offsets.push(length);add(id+' 0 obj\n'+body+'\nendobj\n');
   }
   add('%PDF-1.4\n');
   object(1,'<< /Type /Catalog /Pages 2 0 R >>');
   object(2,'<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
   object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Roster 4 0 R >> >> /Contents 5 0 R >>');
   offsets.push(length);
   add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width 2380 /Height 3368 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');
   add(jpeg);add('\nendstream\nendobj\n');
   const draw='q 595 0 0 842 0 0 cm /Roster Do Q\n';
   object(5,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream');
   const start=length;
   add('xref\n0 6\n0000000000 65535 f \n');
   offsets.forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
   add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
   return new Blob(chunks,{type:'application/pdf'});
 }
 function buildRoster2027(controls,refreshButton,result,listing){
   const nav=el('nav'),panel=el('section'),filters=el('div');
   nav.setAttribute('aria-label','Paparan Pengurusan Murid');
   nav.style.cssText='display:flex;gap:5px;background:#e3eee8;padding:5px;border-radius:16px;margin:14px 0';
   const applications=el('button','Permohonan'),roster=el('button','Senarai Murid');
   nav.append(applications,roster);
   panel.hidden=true;
   filters.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';
   function selector(label,options){
     const node=el('select',undefined,'form-inp');
     node.setAttribute('aria-label',label);
     options.forEach(([value,text])=>{
       const opt=el('option',text);opt.value=value;node.append(opt);
     });
     node.onchange=render;
     return node;
   }
   const year=selector('Tahun murid',[['','Semua tahun'],['3','Tahun 3'],['4','Tahun 4'],['5','Tahun 5']]);
   const mode=selector('Mod kelas',[['','Semua mod'],['FIZIKAL','Fizikal'],['ONLINE','Online']]);
   const search=el('input',undefined,'form-inp');
   search.type='search';search.placeholder='Cari nama murid';search.setAttribute('aria-label',search.placeholder);
   search.oninput=render;
   function stepBadge(number){
     const badge=el('span',String(number));
     badge.style.cssText='display:inline-grid;place-items:center;width:23px;height:23px;border-radius:50%;background:#f6dc97;color:#163d30;font-size:13px;font-weight:800;flex:none;box-shadow:0 2px 4px #102c2226';
     return badge;
   }
   function stepField(number,title,control){
     const field=el('label'),caption=el('span');
     field.style.cssText='display:grid;gap:6px;min-width:0;margin:0';
     caption.style.cssText='display:flex;align-items:center;gap:7px;font-size:13px;font-weight:700;line-height:1.3';
     caption.append(stepBadge(number),title);
     field.append(caption,control);
     return field;
   }
   filters.style.marginTop='16px';
   const nameField=stepField(3,'Cari nama (pilihan)',search);
   nameField.style.gridColumn='1 / -1';
   filters.append(stepField(1,'Pilih tahun',year),stepField(2,'Pilih mod',mode),nameField);
   const count=el('p',undefined,'upkk-admin-note'),list=el('ol');
   count.setAttribute('role','status');
   list.style.cssText='padding:0;list-style:none;margin:0';
   const pdf=el('button',undefined,'btn btn-green');
   pdf.append(stepBadge(4),' Jana PDF · 1 helai A4');
   pdf.type='button';pdf.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:10px 0';
   // Jadual ringkasan tahun × mod. Setiap nombor ialah pintasan kepada dropdown
   // "Pilih tahun" dan "Pilih mod" (satu sumber keadaan: year.value dan mode.value).
   const summary=el('table'),cells=[];
   summary.setAttribute('aria-label','Bilangan murid diluluskan mengikut tahun dan mod');
   summary.style.cssText='width:100%;table-layout:fixed;border-collapse:separate;border-spacing:5px;margin:16px 0 10px;padding:5px;background:#e4ebf8;border-radius:18px;color:#12254b';
   const modeCols=[['FIZIKAL','Bersemuka (Fizikal)'],['ONLINE','Online'],['','Jumlah']];
   const yearRows=[['3','Tahun 3'],['4','Tahun 4'],['5','Tahun 5'],['','Jumlah']];
   const headCell=(text,scope)=>{
     const node=el('th',text);node.scope=scope;
     node.style.cssText='padding:7px 3px;font-size:12px;font-weight:700;line-height:1.3;overflow-wrap:anywhere;text-align:'+(scope==='row'?'left':'center');
     return node;
   };
   const head=el('thead'),headRow=el('tr'),body=el('tbody');
   headRow.append(headCell('Tahun','col'),...modeCols.map(([,text])=>headCell(text,'col')));
   head.append(headRow);
   yearRows.forEach(([y,yearText])=>{
     const line=el('tr');line.append(headCell(yearText,'row'));
     modeCols.forEach(([m,modeText])=>{
       const cell=el('td'),button=el('button','–');
       cell.style.padding='0';
       button.type='button';button.dataset.rosterYear=y;button.dataset.rosterMode=m;
       button.onclick=()=>{year.value=y;mode.value=m;render();};
       cell.append(button);line.append(cell);
       cells.push({y,m,button,name:(y?yearText:'Semua tahun')+', '+(m?modeText:'semua mod')});
     });
     body.append(line);
   });
   summary.append(head,body);
   const inCell=(x,y,m)=>(!y||String(x.tahun||'').trim()===y)&&(!m||rosterMode2027(x)===m);
   function paintSummary(pool){
     cells.forEach(({y,m,button,name})=>{
       const active=year.value===y&&mode.value===m,total=!y||!m;
       const value=pool?String(pool.filter(x=>inCell(x,y,m)).length):'–';
       button.textContent=value;
       button.setAttribute('aria-label',name+': '+value+' murid');
       button.setAttribute('aria-pressed',String(active));
       button.style.cssText='display:block;width:100%;min-height:46px;padding:8px 2px;font-family:inherit;font-size:19px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums;border-radius:12px;cursor:pointer;'+
         (active?'background:#12254b;color:white;border:2px solid #ffcf36;box-shadow:0 4px 9px #11244833':
           'background:'+(total?'#fff4cf':'white')+';color:#12254b;border:2px solid '+(total?'#ecd58d':'#b9d3df'));
     });
   }
   panel.append(filters,summary,count,pdf,list);
   function render(){
     list.replaceChildren();
     pdf.onclick=null;pdf.disabled=true;
     if(panel.hidden){paintSummary(null);return;}
     const q=search.value.trim().toLowerCase();
     const approved=items.filter(x=>x.status==='APPROVED 2027'&&!isDummy2027(x));
     const pool=approved.filter(x=>String(x.murid||'').toLowerCase().includes(q));
     paintSummary(pool);
     const rows=pool.filter(x=>inCell(x,year.value,mode.value))
       .sort((a,b)=>String(a.murid).localeCompare(String(b.murid),'ms',{sensitivity:'base'}));
     if(rows.length){
       pdf.disabled=false;
       pdf.onclick=()=>{
         if(!token||panel.hidden)return;
         const title=[year.selectedOptions[0].textContent,mode.selectedOptions[0].textContent];
         if(q)title.push('Carian: '+search.value.trim());
         const date=new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur'});
         try{
           const link=el('a');
           link.download='UPKK-2027-'+(year.value?'Tahun'+year.value:'SemuaTahun')+'-'+(mode.value||'SemuaMod')+'.pdf';
           link.href=URL.createObjectURL(rosterPdf2027(rows,title.join('   •   '),date));
           document.body.append(link);link.click();link.remove();
           setTimeout(()=>URL.revokeObjectURL(link.href),60000);
         }catch(e){window.alert('PDF tidak dapat dijana. Cuba semula.');}
       };
     }
     const noMode=pool.filter(x=>!['FIZIKAL','ONLINE'].includes(rosterMode2027(x))).length;
     const noYear=pool.filter(x=>!['3','4','5'].includes(String(x.tahun||'').trim())).length;
     count.textContent=rows.length+' daripada '+approved.length+' murid diluluskan'+(rows.length?'':' · Tiada padanan')+
       (noMode?' · '+noMode+' murid tiada mod kelas':'')+(noYear?' · '+noYear+' murid di luar Tahun 3–5':'');
     rows.forEach((x,i)=>{
       const row=el('li'),name=el('strong',(i+1)+'. '+(x.murid||'Nama belum diisi'));
       row.style.cssText='padding:10px 4px;border-bottom:1px solid #bed5c8;overflow-wrap:anywhere;font-size:14px';
       row.append(name);
       list.append(row);
     });
   }
   function show(open){
     panel.hidden=!open;
     controls.style.display=open?'none':'grid';
     result.hidden=listing.hidden=open;
     [applications,roster].forEach(btn=>{
       const active=btn===(open?roster:applications);
       btn.type='button';btn.setAttribute('aria-pressed',String(active));
       btn.style.cssText='flex:1;padding:12px 4px;font-family:inherit;font-size:14px;font-weight:700;border:0;border-radius:12px;cursor:pointer;'+
         (active?'background:#10543f;color:white;box-shadow:0 3px 7px #123c3026':'background:transparent;color:#184633');
     });
     render();
   }
   applications.onclick=()=>show(false);
   roster.onclick=()=>show(true);
   controls.before(nav);
   refreshButton.after(panel);
   show(false);
   return {render,reset(){year.value=mode.value=search.value='';count.textContent='';show(false);}};
 }
 let roster2027;
 function fillList(){
   roster2027?.render();
   renderWithdrawn2027();
   const holder=$('native-admin-list');holder.replaceChildren();
   const rejected=items.filter(x=>x.status==='REJECTED 2027');
   const matches=items.filter(item=>(filter==='ALL'||item.status===filter)&&
     (!query||[item.murid,item.penjaga,item.applicationId].some(v=>String(v||'').toLocaleLowerCase('ms-MY').includes(query))));
   const withdrawn=items.filter(x=>x.status==='TARIK DIRI 2027');
   $('native-admin-results').textContent=matches.length+' rekod dipaparkan · '+rejected.length+' ditolak · '+withdrawn.length+' tarik diri';
   if(!matches.length){holder.append(el('p','Tiada permohonan untuk carian/penapis ini.'));return;}
   matches.forEach(item=>{
     const card=el('section',undefined,'clay');
     card.style.cssText='margin:12px 0;padding:16px;border:1px solid #d5e5d4';
     const title=el('strong',(item.murid||'Murid')+' — '+(item.status||''));
     const pendingAmount=item.pilihanBayaran==='FULL'?100:item.pilihanBayaran==='REGISTRATION_ONLY'?50:null;
     const shownAmount=item.status==='PENDING 2027'?pendingAmount:Number(item.bayaran);
     const amountText=Number.isFinite(shownAmount)?'RM'+shownAmount.toFixed(2):'Amaun tidak tersedia';
     const paymentLabel=item.pilihanBayaran==='FULL'?'Bayaran penuh':item.pilihanBayaran==='REGISTRATION_ONLY'?'Pendaftaran sahaja':(item.pilihanBayaran||'Pilihan tidak diketahui');
     const meta=el('p',(item.penjaga||'')+' · '+paymentLabel+' · '+(item.status==='PENDING 2027'?'Untuk disahkan: ':'Disahkan: ')+amountText);
     meta.style.cssText='font-size:12px;overflow-wrap:anywhere;margin-top:8px';
     card.append(title,meta);
     if(item.status==='PENDING 2027'){
       const group=el('div');group.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:12px';
       const yes=el('button','Sahkan Bayaran','btn btn-green');yes.type='button';
       const no=el('button','Tolak','btn');no.type='button';
       yes.onclick=()=>decide(item,'APPROVE');no.onclick=()=>decide(item,'REJECT');
       // Registration payment proof comes from Admin Native list field "slip".
       // Only allow a Google Drive file link; never insert arbitrary HTML or unsafe URLs.
       const rawProof=String(item.slip||'').trim();
       let proofUrl='';
       try{
         const parsed=new URL(rawProof);
         if(parsed.protocol==='https:' && (parsed.hostname==='drive.google.com'||parsed.hostname==='docs.google.com')
             && (parsed.pathname.startsWith('/file/')||parsed.pathname.startsWith('/open')||parsed.pathname.startsWith('/uc/')))proofUrl=parsed.href;
       }catch(_){}
       if(proofUrl){
         const proof=el('a','Lihat Bukti Transaksi','btn');
         proof.href=proofUrl;proof.target='_blank';proof.rel='noopener noreferrer';
         proof.style.cssText='display:inline-flex;align-items:center;justify-content:center;padding:10px 16px;border:1px solid #c6aa69;border-radius:12px;background:#fff9e8;color:#124d39;font-weight:700;text-decoration:none';
         group.prepend(proof);
       }else{
         const missing=el('p','Bukti transaksi belum tersedia — semak sebelum pengesahan.');
         missing.style.cssText='font-size:12px;color:#8c4c11;width:100%;margin:4px 0';
         group.prepend(missing);
       }
       group.append(yes,no);card.append(group);
     }
     if(item.status==='APPROVED 2027'||item.status==='TARIK DIRI 2027'){
       const wd=item.status==='TARIK DIRI 2027';
       if(wd){card.style.background='#eceff1';card.style.borderColor='#9ca3af';card.style.opacity='0.9';title.style.color='#6b7280';}
       const b=el('button',wd?'Batal Tarik Diri':'Tarik Diri','btn');b.type='button';
       b.style.cssText='margin-top:10px;padding:8px 14px;font-size:12px;border-radius:10px;'+(wd?'background:#fff;color:#374151;border:1px solid #9ca3af':'background:#fff1f2;color:#b91c1c;border:1px solid #fca5a5');
       b.onclick=()=>withdrawStudent(item,wd?'RESTORE':'WITHDRAW');card.append(b);
     }
     holder.append(card);
   });
 }

 // Only the explicit server session-expiry response authorises local session reset.
 function handleExpiredAdmin(response,session){
   if(!session||token!==session||response?.success!==false)return false;
   const message=String(response.message||'').trim();
   if(!/^sesi admin tamat(?:[.!]\s*(?:sila\s+)?log masuk semula[.!]?)?$/i.test(message))return false;
   const notice='SESI ANDA TELAH TAMAT. Demi keselamatan akaun, sila log masuk semula untuk meneruskan urusan pentadbiran UPKK Syafie Legacy.';
   clearAdminSession();
   try{sessionStorage.removeItem(googleRequestKey);}catch(_){}
   setBusy(false);
   switchView('parent');
   $('native-admin-list')?.replaceChildren();
   $('native-admin-results').textContent='';
   $('upkk-admin-2026-rekod')?.replaceChildren();
   if(typeof window.doLogout==='function')window.doLogout();
   else if(typeof window.showPage==='function')window.showPage('page-login');
   switchView('otp');
   status(notice);
   window.alert(notice);
   return true;
 }
 function monthlyMessage(message){const n=$('native-admin-monthly-message');if(n)n.textContent=message||'';}
 function updateMonthlyControls(){
   const button=$('native-admin-monthly-refresh');
   if(button)button.disabled=!!(monthlyRequest||monthlyDecision);
 }
 // Existing OTP token is reused for monthly eBayar; no second Admin session.
 async function monthlyRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',credentials:'omit',
       cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',
       headers:{'Content-Type':'text/plain;charset=UTF-8'},
       signal:controller.signal,body:JSON.stringify({action:'pagesNativeEbayar',rpc:fn,args})});
     if(!response.ok)throw new Error('Sambungan Native eBayar tidak tersedia.');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan Native eBayar tidak tersedia.'};}
   finally{clearTimeout(timeout);}
 }
 function renderMonthlyPayments(){
   const holder=$('native-admin-monthly-list');
   if(!holder)return;
   holder.replaceChildren();
   if(!monthlyReady){
     $('native-admin-monthly-count').textContent='—';
     return;
   }
   const outstanding=monthlyEntries.filter(x=>String(x.status||'').toUpperCase()==='PENDING');
   $('native-admin-monthly-count').textContent=String(outstanding.length);
   if(!outstanding.length){holder.append(el('p','Tiada bukti bayaran bulanan menunggu pengesahan.'));return;}
   outstanding.forEach(item=>{
     const card=el('article',undefined,'clay');card.style.cssText='margin:10px 0;padding:14px;border:1px solid #d5e5d4;border-radius:12px';
     const month=String(item.month||'')+' '+String(item.year||'');
     const amount=Number(item.amount);
     card.append(el('strong',String(item.childName||'Murid')+' · '+month));
     card.append(el('p','Jumlah dimohon: '+(Number.isFinite(amount)?'RM'+amount.toFixed(2):'Tidak tersedia')+' · Dihantar: '+String(item.submittedAt||'—')));
     const controls=el('div');controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:10px 0';
     const url=String(item.slipUrl||'');
     if(/^https:\/\/drive\.google\.com\//i.test(url)){
       const proof=el('a','Buka bukti bayaran');proof.href=url;proof.target='_blank';proof.rel='noopener noreferrer';
       proof.className='btn';controls.append(proof);
     }
     const approve=el('button','LULUS · RM'+(Number.isFinite(amount)?amount.toFixed(2):'—'),'btn btn-green');
     approve.type='button';approve.disabled=!Number.isFinite(amount)||amount<=0||!url.startsWith('https://drive.google.com/');
     approve.addEventListener('click',()=>decideMonthly(item,'APPROVE'));
     const reject=el('button','TOLAK','btn');reject.type='button';
     reject.addEventListener('click',()=>decideMonthly(item,'REJECT'));
     controls.append(approve,reject);card.append(controls);holder.append(card);
   });
 }
 async function refreshMonthly(){
   if(!token||monthlyDecision||monthlyRequest)return;
   const session=token,request={};
   monthlyRequest=request;
   monthlyReady=false;monthlyEntries=[];
   renderMonthlyPayments();updateMonthlyControls();
   monthlyMessage('Memuatkan senarai bayaran bulanan...');
   try{
     const r=await monthlyRpc('adminList',[session]);
     if(token!==session||monthlyRequest!==request)return;
     if(handleExpiredAdmin(r,session))return;
     monthlyReady=r?.success===true&&Array.isArray(r.entries);
     monthlyEntries=monthlyReady?r.entries:[];
     renderMonthlyPayments();
     monthlyMessage(monthlyReady?'Senarai bayaran bulanan dikemas kini.':
       (r?.success===true?'Respons senarai bayaran bulanan tidak lengkap. Cuba muat semula.':
        (r?.message||'Senarai bayaran bulanan tidak dapat dimuatkan. Cuba muat semula.')));
   }finally{
     if(monthlyRequest===request){monthlyRequest=null;updateMonthlyControls();}
   }
 }
 async function decideMonthly(item,decision){
   if(busy||!token||!monthlyReady||monthlyRequest||monthlyDecision||!monthlyEntries.includes(item))return;
   const id=String(item.requestId||'').trim();
   if(!/^[0-9a-f-]{36}$/i.test(id)){monthlyMessage('ID transaksi bulanan tidak sah.');return;}
   const amount=Number(item.amount);
   if(decision==='APPROVE'&&(!Number.isFinite(amount)||amount<=0)){monthlyMessage('Amaun tidak sah.');return;}
   const reason=decision==='REJECT'?window.prompt('Sebab penolakan (5–250 aksara):',''):'';
   if(decision==='REJECT'&&(!reason||reason.trim().length<5||reason.trim().length>250))return;
   const phrase=decision==='APPROVE'?'Luluskan bayaran RM'+amount.toFixed(2):'Tolak bukti bayaran';
   if(!window.confirm(phrase+' bagi '+String(item.childName||'Murid')+' ('+item.month+' '+item.year+')?'))return;
   const session=token,request={};
   monthlyDecision=request;
   monthlyReady=false;monthlyEntries=[];
   renderMonthlyPayments();updateMonthlyControls();
   setBusy(true);monthlyMessage('Menyimpan keputusan bayaran bulanan...');
   let result;
   try{
     result=await upkkWithBusy(decision==='APPROVE'?'Meluluskan bayaran…':'Menolak bayaran…','Jangan tutup halaman ini.',()=>monthlyRpc('adminDecide',[session,id,decision,decision==='APPROVE'?amount:0,reason]));
     if(token!==session||monthlyDecision!==request)return;
     if(handleExpiredAdmin(result,session))return;
     void upkkModal(result?.success?{type:'success',title:decision==='APPROVE'?'Bayaran diluluskan':'Bayaran ditolak',rows:[['Murid',String(item.childName||'Murid')],['Bulan',item.month+' '+item.year]]}:{type:'error',title:'Keputusan belum disahkan',text:(result?.message||'Keputusan belum dapat disahkan.')+' Muat semula senarai sebelum membuat keputusan lagi.'});
     monthlyMessage(result?.success?'Keputusan bayaran bulanan direkodkan.':
       ((result?.message||'Keputusan belum dapat disahkan.')+' Muat semula senarai sebelum membuat keputusan lagi.'));
   }finally{
     if(monthlyDecision===request){monthlyDecision=null;setBusy(false);updateMonthlyControls();}
   }
   if(token===session&&result?.success===true)await refreshMonthly();
 }

 const dashboardCurrency=new Intl.NumberFormat('ms-MY',{style:'currency',currency:'MYR'});
 const dashboardMonth=new Intl.DateTimeFormat('ms-MY',{year:'numeric',month:'short',timeZone:'Asia/Kuala_Lumpur'});
 const amount2027=cents=>dashboardCurrency.format(cents/100);
 const month2027=key=>dashboardMonth.format(new Date(key+'-01T00:00:00Z'));
 function dashboardMounts2027(){
   return dashboardMenus.map(menu=>$('upkk-admin-2027-'+menu+'-data')).filter(Boolean);
 }
 function dashboardNote2027(text){
   const note=el('p',text,'upkk-admin-note');
   note.setAttribute('role','status');
   return note;
 }
 function dashboardTiles2027(entries){
   const grid=el('div',undefined,'upkk-admin-2027-tiles');
   for(const [label,value] of entries){
     const tile=el('div',undefined,'clay upkk-admin-2027-tile');
     const figure=el('strong',String(value));
     // Amaun RM kekal satu baris; kad lebih lebar dan saiz font ikut panjang amaun (CSS .is-amount).
     if(/^-?RM/.test(figure.textContent)){grid.classList.add('has-amount');tile.classList.add('is-amount');figure.style.setProperty('--len',figure.textContent.length);}
     tile.append(figure,el('span',label));
     grid.append(tile);
   }
   return grid;
 }
 // Ringkasan pelayan tiada medan tarik diri, jadi kiraan datang daripada senarai permohonan
 // yang sudah dimuat. Baki yang tidak dikenali dipaparkan sebagai "Status lain".
 let dashboardCounts2027=null;
 function renderWithdrawn2027(){
   const holder=$('upkk-admin-2027-withdrawn'),other=$('upkk-admin-2027-other-status');
   if(!holder||!other||!dashboardCounts2027)return;
   const c=dashboardCounts2027,withdrawn=items.filter(x=>x.status==='TARIK DIRI 2027').length;
   const rest=c.total-c.approved-c.pending-c.rejected-withdrawn;
   holder.textContent=itemsReady?String(withdrawn):'–';
   other.textContent=String(rest);
   const show=itemsReady&&rest>0;
   other.parentNode.hidden=!show;other.parentNode.style.display=show?'':'none';
 }
 function renderDashboard2027(data){
   const [main,statusPane,collectionPane]=dashboardMounts2027();
   const {counts,firstMonth,academicMonths,collections}=data;
   const years=[3,4,5].map(year=>['Tahun '+year,counts.years[year]]);
   const modes=[['Fizikal',counts.modes.FIZIKAL],['Online',counts.modes.ONLINE]];
   if(counts.years.other)years.push(['Tahun lain',counts.years.other]);
   if(counts.modes.other)modes.push(['Mod lain',counts.modes.other]);
   main.replaceChildren(dashboardTiles2027([
     ['Jumlah permohonan',counts.total],['Diluluskan',counts.approved],
     ['Menunggu semakan',counts.pending],['Ditolak',counts.rejected],
     ['Tarik Diri','–'],['Status lain','–'],
     ['Kutipan disahkan',amount2027(collections.totalCents)]
   ]),el('h3','Murid diluluskan mengikut tahun'),dashboardTiles2027(years),
      el('h3','Murid diluluskan mengikut mod'),dashboardTiles2027(modes));
   dashboardCounts2027=counts;
   for(const tile of main.firstElementChild.children){
     const id={'Tarik Diri':'upkk-admin-2027-withdrawn','Status lain':'upkk-admin-2027-other-status'}[tile.lastElementChild.textContent];
     if(id)tile.firstElementChild.id=id;
     if(id==='upkk-admin-2027-other-status'){tile.hidden=true;tile.style.display='none';}
   }
   renderWithdrawn2027();

   // UI-only parity with Legacy 2026: cards and progress, Native values unchanged.
   // No Legacy list calls, no fabricated RM amounts or fake clickable actions.
   const monthGrid=el('div',undefined,'adm-bulan-grid upkk-admin-2027-month-grid');
   monthGrid.setAttribute('role','list');
   monthGrid.setAttribute('aria-label','Kad status bulanan sesi 2027');
   const todayParts2027=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',timeZone:'Asia/Kuala_Lumpur'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
   const currentMonth2027=todayParts2027.year+'-'+todayParts2027.month;
   for(const month of academicMonths){
     const settled=Number(month.settled)||0,pending=Number(month.pending)||0;
     const unpaid=Number(month.unpaid)||0,notStarted=Number(month.notStarted)||0;
     const notApplicable=Number(month.notApplicable)||0;
     const total=settled+pending+unpaid+notStarted+notApplicable;
     const pct=total?Math.round(100*settled/total):0;
     const card=el('article',undefined,'adm-bc upkk-admin-2027-month-card');
     card.setAttribute('role','listitem');
     card.setAttribute('aria-label',month2027(month.key)+': '+pct+' peratus selesai');
     const head=el('div',undefined,'adm-bc-top');
     head.append(el('strong',month2027(month.key),'adm-bc-m'),el('span','Progress '+pct+'%','adm-bc-pct'));
     const counts=el('div',undefined,'adm-bc-counts');
     for(const [label,value] of [['Bayaran selesai',settled],['Perlu bayar (mengikut rekod)',unpaid]]){
       const cell=el('div',undefined,'adm-bc-count');
       cell.append(el('div',label,'adm-bc-lbl'),el('div',String(value),'adm-bc-val'));
       counts.append(cell);
     }
     const progress=el('div',undefined,'adm-progress');
     progress.setAttribute('role','progressbar');
     progress.setAttribute('aria-label','Peratus selesai '+month2027(month.key));
     progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');
     progress.setAttribute('aria-valuenow',String(pct));
     const bar=el('div',undefined,'adm-progress-bar');bar.style.width=pct+'%';progress.append(bar);
     const extras=el('div',undefined,'upkk-admin-2027-month-extra');
     for(const [label,value] of [['Bayaran dalam semakan',pending],[month.key>currentMonth2027?'Bulan belum tiba':'Status belum aktif',notStarted],['Tak berkenaan',notApplicable]]){
       const line=el('div',undefined,'upkk-admin-2027-month-extra-row');
       line.append(el('span',label),el('strong',String(value)));extras.append(line);
     }
     card.append(head,counts,progress,extras);monthGrid.append(card);
   }
   const note=el('p','Yuran bulan pertama · '+firstMonth.settled+' disahkan selesai · '+firstMonth.unpaid+' belum selesai mengikut rekod pelayan.','upkk-admin-note');
   const helper=el('p','PENTING: “Bulan belum tiba” bermaksud tempoh yuran masih akan datang; “Status belum aktif” ialah kategori Native yang perlu disemak, BUKAN tunggakan atau bukti murid sudah membayar. “Perlu bayar” hanya jumlah kategori unpaid pelayan, bukan semua murid yang belum selesai. Bilangan permohonan PENDING juga perlu diasingkan dalam laporan rasmi. Amaun disahkan ada pada menu Kutipan per Bulan.','upkk-admin-note');
   statusPane.replaceChildren(note,helper,monthGrid);

   const chart=el('ul',undefined,'upkk-admin-2027-chart');
   chart.setAttribute('aria-label','Graf kutipan disahkan mengikut bulan kelulusan');
   const peak=Math.max(1,...collections.months.map(month=>month.registrationCents+month.monthlyCents));
   for(const month of collections.months){
     const point=el('li',undefined,'clay upkk-admin-2027-point');
     const bar=el('div',undefined,'upkk-admin-2027-bar');bar.setAttribute('aria-hidden','true');
     for(const [name,cents] of [['registration',month.registrationCents],['monthly',month.monthlyCents]]){
       const segment=el('span',undefined,'upkk-admin-2027-'+name);
       segment.style.width=(100*cents/peak)+'%';bar.append(segment);
     }
     point.append(el('strong',month2027(month.key)),bar,
       el('span','Pendaftaran '+amount2027(month.registrationCents)+' · Yuran bulanan '+amount2027(month.monthlyCents)));
     chart.append(point);
   }
   collectionPane.replaceChildren(
     dashboardTiles2027([['Pendaftaran',amount2027(collections.registrationCents)],['Yuran bulanan',amount2027(collections.monthlyCents)]]),
     el('p','Mengikut bulan kelulusan · waktu Malaysia','upkk-admin-note'),
     chart.childElementCount?chart:dashboardNote2027('Tiada kutipan bertarikh kelulusan untuk dipaparkan.')
   );
   const issues=[];
   if(collections.undatedCents)issues.push(amount2027(collections.undatedCents)+' tanpa tarikh kelulusan');
   if(collections.unallocatedCents)issues.push(amount2027(collections.unallocatedCents)+' tanpa pecahan yuran yang sepadan');
   if(collections.missingAmount)issues.push(collections.missingAmount+' rekod tanpa amaun sah');
   if(collections.duplicates)issues.push(collections.duplicates+' rekod pendua atau bayaran pertama bertindih');
   if(collections.unmatchedLedger)issues.push(collections.unmatchedLedger+' rekod ledger tanpa padanan murid atau bulan');
   if(issues.length)collectionPane.append(dashboardNote2027('Semakan rekod diperlukan · '+issues.join(' · ')));
 }
 async function refreshDashboard2027(){
   const mounts=dashboardMounts2027();
   if(!token||dashboardRequest||mounts.length!==3)return;
   const session=token,request={};
   dashboardRequest=request;
   for(const pane of mounts){
     pane.setAttribute('aria-busy','true');
     if(!pane.childElementCount)pane.append(dashboardNote2027('Memuatkan ringkasan sesi 2027...'));
   }
   try{
     const response=await rpc('getAdminV2Dashboard2027',[session]);
     if(token!==session||dashboardRequest!==request)return;
     if(handleExpiredAdmin(response,session))return;
     if(!response?.success||!response.data)throw new Error('Ringkasan tidak tersedia');
     renderDashboard2027(response.data);
   }catch(_){
     if(token!==session||dashboardRequest!==request)return;
     for(const pane of mounts)pane.replaceChildren(dashboardNote2027('Ringkasan sesi 2027 tidak dapat dimuatkan. Tekan Muat Semula atau log masuk semula jika sesi tamat.'));
   }finally{
     if(dashboardRequest===request){
       dashboardRequest=null;
       for(const pane of mounts)pane.removeAttribute('aria-busy');
     }
   }
 }
 /* ---------- Jemputan Group WhatsApp 2027 (Fonnte) ---------- */
 let waBusy=false;
 async function waRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesWaBlast2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia.'};}
   finally{clearTimeout(timeout);}
 }
 function waMsg(text){const n=$('native-admin-wablast-message');if(n)n.textContent=text||'';}
 function buildWaBlastSection(){
   const box=el('section');box.id='native-admin-wablast';box.style.cssText='margin:24px 0;padding:18px;border:3px solid #25D366;border-radius:14px;background:#e9fbef;color:#173b2e';
   const st=el('style');st.textContent='#native-admin-wablast,#native-admin-wablast p,#native-admin-wablast div,#native-admin-wablast strong{color:#173b2e}#native-admin-wablast h3{color:#07553e}#native-admin-wablast button{color:#fff;background:#25D366;border-color:#1da851}#native-admin-wablast h3{color:#128C7E}';box.append(st);
   box.append(el('h3','💬 Jemputan Group WhatsApp 2027'));
   const desc=el('p','Hantar jemputan group "Pengurusan UPKK Syafie Legacy" kepada penjaga APPROVED 2027 melalui Fonnte. Satu mesej bagi setiap no. telefon. Penjaga yang sudah dihantar TIDAK akan dihantar semula. Untuk elak sekatan WhatsApp: maksimum 8 penjaga sehari, selang rawak 90–180 saat setiap mesej. Tekan lagi esok untuk baki.');
   desc.style.cssText='font-size:12px;line-height:1.5';box.append(desc);
   const sum=el('p','—');sum.id='native-admin-wablast-summary';sum.style.cssText='font-size:16px;font-weight:700;color:#07553e';box.append(sum);
   const actions=el('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
   actions.append(makeButton('Muat Status Jemputan','native-admin-wablast-load',()=>upkkWithBusy('Memuatkan status…','Membaca status jemputan WhatsApp.',()=>loadWaBlast())));
   actions.append(makeButton('Hantar ke Penjaga Belum Terima','native-admin-wablast-send',sendWaBlast));
   box.append(actions);
   const msg=el('p','');msg.id='native-admin-wablast-message';msg.setAttribute('role','status');msg.style.cssText='font-size:12px;margin:10px 0';box.append(msg);
   const list=el('div');list.id='native-admin-wablast-list';box.append(list);
   return box;
 }
 let waPending=0;
 function pollWaStatus(){
   if(token&&activeYear==='2027'&&activeMenu==='whatsapp'&&!document.hidden&&!waBusy&&
      $('native-admin-wablast')?.getClientRects().length)void loadWaBlast(true);
 }
 setInterval(pollWaStatus,60000);
 document.addEventListener('visibilitychange',pollWaStatus);
 async function loadWaBlast(auto=false){
   if(!token||waBusy)return;
   const session=token;waBusy=true;
   if(auto!==true)waMsg('Memuatkan...');
   const r=await waRpc(auto===true?'adminStatus':'adminGet',[session]);
   waBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   if(!r?.success){waMsg('Semakan gagal. Status yang dipaparkan mungkin lama.');return;}
   waPending=r.pending;
   const checked=new Date().toLocaleTimeString('ms-MY',{timeZone:'Asia/Kuala_Lumpur',hour12:false});
   waMsg((r.tokenSet?'':'Token Fonnte belum ditetapkan. ')+'Log UPKK disemak pada '+checked+' MYT · Automatik setiap 60 saat semasa paparan aktif. Status bergantung pada laporan Fonnte.');
   const list=$('native-admin-wablast-list');list.replaceChildren();
   const waKind=it=>{if(!it.sent)return 0;const t=String(it.sentAt||'');return /DALAM BARISAN/.test(t)?1:/GAGAL/.test(t)?0:/DIHANTAR/.test(t)?2:/SAMPAI/.test(t)?3:/DIBACA/.test(t)?4:1;};
   const waStyle=[['BELUM / GAGAL','#fde2e2','#dc2626','#991b1b'],['DALAM BARISAN','#fff1d6','#f59e0b','#92400e'],['DIHANTAR','#eef9e0','#84cc16','#3f6212'],['SAMPAI','#d9f7e3','#22c55e','#166534'],['DIBACA','#cfe9ff','#2563eb','#1e3a8a']];
   const items=r.items.slice().sort((a,b)=>waKind(a)-waKind(b));
   const counts=[0,0,0,0,0];for(const it of items)counts[waKind(it)]++;
   $('native-admin-wablast-summary').textContent='Jumlah: '+r.total+' · Dihantar termasuk sampai dan dibaca: '+(counts[2]+counts[3]+counts[4])+' · Dalam barisan: '+counts[1]+' · Belum / gagal: '+counts[0]+(r.invalid?' · No. telefon tidak sah: '+r.invalid:'');
   const legend=el('div');legend.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
   waStyle.forEach(([lab,bg,bd,fg],k)=>{const b=el('span',lab+': '+counts[k]);b.style.cssText='padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:'+bg+';border:1px solid '+bd+';color:'+fg;legend.append(b);});
   list.append(legend);
   for(const it of items){
     const [,bg,bd,fg]=waStyle[waKind(it)];
     const line=el('div',(it.sent?'':'• ')+it.name+' · '+it.phone+(it.sent?' · Direkodkan '+it.sentAt:' · BELUM DIHANTAR'));
     line.style.cssText='font-size:12px;padding:6px 10px;margin:3px 0;border-radius:8px;border-left:6px solid '+bd+';background:'+bg+';color:'+fg+';font-weight:'+(waKind(it)<2?'700':'500');
     list.append(line);
   }
 }
 async function sendWaBlast(){
   if(!token||waBusy)return;
   if(!waPending){waMsg('Tekan "Muat Status Jemputan" dahulu. Hanya penjaga yang BELUM menerima akan dihantar.');return;}
   if(!window.confirm('Hantar jemputan group WhatsApp kepada '+Math.min(waPending,8)+' penjaga yang belum menerima (maks 8 sehari)? Mesej tidak boleh ditarik balik.'))return;
   const session=token;waBusy=true;waMsg('Menghantar ke Fonnte...');
   const r=await upkkWithBusy('Menghantar jemputan…','Menghantar ke barisan Fonnte. Jangan tutup halaman ini.',()=>waRpc('adminSend',[session]));
   waBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   waMsg(r?.success?('Berjaya dihantar ke barisan Fonnte: '+r.count+' penjaga. '+(r.message||'')):(r?.message||'Gagal menghantar.'));
   void upkkModal(r?.success?{type:'success',title:'Jemputan dihantar',rows:[['Penjaga',String(r.count)]],note:r.message||''}:{type:'error',title:'Gagal menghantar',text:r?.message||'Cuba lagi.'});
   waPending=0;if(r?.success)loadWaBlast();
 }
 /* ---------- Fasa 2: Pengurusan Murid 2026 + Scan Duplikat MyKid (baca sahaja) ---------- */
 let murid2026Loaded=false,murid2026Busy=false,murid2026=[],dupBusy=false;
 async function amdRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesAdminMurid2026',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function amdStyle(){
   if($('amd-style'))return;
   const st=el('style');st.id='amd-style';
   st.textContent=`.amd-box{margin:6px 0 24px;color:#173b2e}.amd-box p,.amd-box span,.amd-box strong,.amd-box label{color:#173b2e}
.amd-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}
.amd-stat{background:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 2px 0 #dcebe3,0 8px 18px -12px rgba(3,40,26,.4)}
.amd-stat b{display:block;font-size:22px;color:#07553e}.amd-stat small{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#5b6f66}
.amd-tools{display:grid;grid-template-columns:1fr 200px;gap:10px;margin:10px 0}
.amd-card{background:#fff;border-radius:14px;padding:12px 14px;margin:8px 0;box-shadow:0 2px 0 #dcebe3}
.amd-card h4{margin:0 0 3px;font-size:14.5px;color:#0d2f24}.amd-meta{font-size:12px;color:#5b6f66!important;line-height:1.5}
.amd-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.amd-chip{font-size:11px;font-weight:700;padding:3px 7px;border-radius:999px}
.amd-Y{background:#d7f3e5;color:#0b6b46!important}.amd-N{background:#fde2de;color:#a8321f!important}.amd-x{background:#eef1f0;color:#9aa8a2!important}
.amd-owe{float:right;font-size:12px;font-weight:800;padding:4px 9px;border-radius:999px;background:#fde2de;color:#a8321f!important}
.amd-ok{float:right;font-size:12px;font-weight:800;padding:4px 9px;border-radius:999px;background:#d7f3e5;color:#0b6b46!important}
.amd-dup{border-left:5px solid #e0a72b}.amd-dup li{font-size:13px;margin:4px 0}
@media(max-width:600px){.amd-tools{grid-template-columns:1fr}}`;
   document.head.append(st);
 }
 function buildMurid2026Section(){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-murid-2026';
   const note=el('p','Senarai murid sesi 2026 (baca sahaja). Status yuran Jan–Nov dikira sama seperti dashboard; Dis 2026 termasuk sesi 2027.');note.className='upkk-admin-note';box.append(note);
   const sum=el('div',undefined,'amd-sum');sum.id='amd-murid-sum';box.append(sum);
   const tools=el('div',undefined,'amd-tools');
   const q=el('input',undefined,'form-inp');q.type='search';q.placeholder='Cari murid / penjaga / e-mel';q.id='amd-murid-q';q.setAttribute('aria-label',q.placeholder);
   const f=el('select',undefined,'form-inp');f.id='amd-murid-f';f.setAttribute('aria-label','Tapis status yuran');
   [['ALL','Semua murid'],['OWE','Ada tunggakan'],['OK','Yuran lengkap']].forEach(([v,t])=>{const o=el('option',t);o.value=v;f.append(o);});
   q.oninput=renderMurid2026;f.onchange=renderMurid2026;tools.append(q,f);box.append(tools);
   box.append(makeButton('Muat Semula Senarai','amd-murid-reload',()=>{murid2026Loaded=false;void upkkWithBusy('Memuatkan senarai…','Membaca senarai murid 2026.',()=>loadMurid2026());}));
   const msg=el('p','');msg.id='amd-murid-msg';msg.setAttribute('role','status');msg.style.cssText='font-size:12px;margin:8px 0';box.append(msg);
   const list=el('div');list.id='amd-murid-list';box.append(list);
   return box;
 }
 async function loadMurid2026(){
   if(murid2026Busy||!token)return;
   const session=token;murid2026Busy=true;
   const msg=$('amd-murid-msg');if(msg)msg.textContent='Memuatkan senarai murid 2026...';
   const r=await amdRpc('senarai2026',[session]);
   murid2026Busy=false;if(token!==session)return;if(handleExpiredAdmin(r,session))return;
   if(!r.success){if(msg)msg.textContent=r.message||'Gagal memuatkan senarai.';return;}
   murid2026=Array.isArray(r.murid)?r.murid:[];murid2026Loaded=true;
   const sum=$('amd-murid-sum');
   if(sum){sum.replaceChildren();[[r.jumlah,'Jumlah murid'],[r.adaTunggakan,'Ada tunggakan'],['RM'+Number(r.jumlahTunggakanRM||0).toLocaleString('ms-MY'),'Jumlah tunggakan']].forEach(([v,t])=>{const c=el('div',undefined,'amd-stat');c.append(el('b',String(v)),el('small',t));sum.append(c);});}
   if(msg)msg.textContent='';
   renderMurid2026();
 }
 function renderMurid2026(){
   const list=$('amd-murid-list');if(!list)return;list.replaceChildren();
   const q=String($('amd-murid-q')?.value||'').trim().toLocaleLowerCase('ms-MY'),f=$('amd-murid-f')?.value||'ALL';
   const rows=murid2026.filter(m=>(f==='ALL'||(f==='OWE'?m.belum>0:m.belum===0))&&(!q||[m.nama,m.penjaga,m.email].some(v=>String(v||'').toLocaleLowerCase('ms-MY').includes(q))));
   const count=el('p',rows.length+' murid dipaparkan');count.className='upkk-admin-note';list.append(count);
   for(const m of rows){
     const card=el('article',undefined,'amd-card');
     card.append(m.belum>0?el('span','RM'+m.tunggakanRM+' · '+m.belum+' bulan','amd-owe'):el('span','Lengkap ✓','amd-ok'));
     card.append(el('h4',m.nama));
     card.append(el('p',(m.penjaga||'—')+' · '+(m.email||'—')+(m.tel?' · tel …'+m.tel:'')+' · daftar '+(m.tarikhDaftar||'—')+' ('+m.statusDaftar+')','amd-meta'));
     const chips=el('div',undefined,'amd-chips');
     (m.bulan||[]).forEach(b=>chips.append(el('span',b.b+(b.s==='Y'?' ✓':b.s==='N'?' ✗':' –'),'amd-chip '+(b.s==='Y'?'amd-Y':b.s==='N'?'amd-N':'amd-x'))));
     card.append(chips);
     if(m.email){const pb=el('button','👤 Profil keluarga','btn');pb.type='button';pb.style.cssText='margin-top:8px;padding:6px 12px;font-size:12px;border-radius:10px;background:#e9f5ef;color:#07553e;border:1px solid #9fc9b4';pb.onclick=()=>openProfil(m.email);card.append(pb);}
     list.append(card);
   }
 }
 /* ---------- Laporan Bulanan PDF (baca sahaja; PDF dijana dalam pelayar) ---------- */
 const LB_BULAN=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
 let lbBusy=false;
 async function lbRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesLaporan2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function lbMonths(year){
   const out=[];
   if(year==='2026'){for(let m=1;m<=11;m++)out.push(['2026-'+String(m).padStart(2,'0'),LB_BULAN[m-1]+' 2026']);return out;}
   const now=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Kuala_Lumpur'}));
   let y=2026,m=12;const endKey=now.getFullYear()*12+now.getMonth()+1;
   while(y*12+m<=Math.min(endKey,2027*12+11)){out.push([y+'-'+String(m).padStart(2,'0'),LB_BULAN[m-1]+' '+y]);m++;if(m>12){m=1;y++;}}
   return out.reverse();
 }
 function buildLaporanSection(year){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-lb-'+year;
   const note=el('p',year==='2026'?'Laporan bulanan sesi 2026 (Jan–Nov): senarai murid sudah/belum bayar dan anggaran kutipan. PDF dijana dalam pelayar; tiada data diubah.':'Laporan bulanan sesi 2027 (mula Dis 2026): murid diluluskan, status bayaran bulan itu, kutipan dan pendaftaran baharu. PDF dijana dalam pelayar; tiada data diubah.');note.className='upkk-admin-note';box.append(note);
   const tools=el('div',undefined,'amd-tools');
   const sel=el('select',undefined,'form-inp');sel.id='amd-lb-m-'+year;sel.setAttribute('aria-label','Pilih bulan laporan');
   lbMonths(year).forEach(([v,t])=>{const o=el('option',t);o.value=v;sel.append(o);});
   if(year==='2026')sel.value='2026-11';
   tools.append(sel);box.append(tools);
   box.append(makeButton('📄 Jana Laporan PDF','amd-lb-btn-'+year,()=>janaLaporan(year)));
   const out=el('div');out.id='amd-lb-out-'+year;out.style.marginTop='12px';box.append(out);
   return box;
 }
 function canvasPagesPdf(canvases){
   const parts=[],offsets=[];let length=0;
   const add=p=>{parts.push(p);length+=typeof p==='string'?p.length:p.byteLength;};
   const obj=(id,body)=>{offsets[id]=length;add(id+' 0 obj\n'+body+'\nendobj\n');};
   const n=canvases.length,kids=[];for(let i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
   add('%PDF-1.4\n');
   obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
   obj(2,'<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');
   canvases.forEach((c,i)=>{
     const pid=3+i*3,iid=pid+1,cid=pid+2;
     const jpeg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),x=>x.charCodeAt(0));
     obj(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+iid+' 0 R >> >> /Contents '+cid+' 0 R >>');
     offsets[iid]=length;
     add(iid+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');
     add(jpeg);add('\nendstream\nendobj\n');
     const draw='q 595 0 0 842 0 0 cm /Im Do Q\n';
     obj(cid,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream');
   });
   const total=3+n*3,start=length;
   add('xref\n0 '+total+'\n0000000000 65535 f \n');
   for(let i=1;i<total;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
   add('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
   return new Blob(parts.map(p=>typeof p==='string'?new TextEncoder().encode(p):p),{type:'application/pdf'});
 }
 function laporanPdf(d){
   const green='#10543f',ink='#162e29',red='#a3261b',amber='#8a5a00';
   const S=3,W=595,H=842;
   const first=26,per=34,rows=d.senarai||[];
   const pages=Math.max(1,1+Math.ceil(Math.max(0,rows.length-first)/per));
   const canvases=[];let idx=0;
   for(let p=0;p<pages;p++){
     const c=document.createElement('canvas');c.width=W*S;c.height=H*S;const x=c.getContext('2d');x.scale(S,S);
     const box=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h);};
     const t=(v,a,b,size,w,col=ink,bold=false)=>{x.font=(bold?'bold ':'')+size+'px Arial, sans-serif';x.fillStyle=col;x.fillText(String(v),a,b,w);};
     box(0,0,W,H,'#fff');box(24,24,4,36,'#c19642');
     t('KAFA & UPKK SYAFIE LEGACY    /    SESI '+d.sesi,36,34,9,400,green,true);
     t('Laporan Bulanan · '+d.label,35,57,20,420,ink,true);
     let y=78;
     if(p===0){
       const R=d.ringkasan||{};
       const stats=d.sesi==='2026'
         ?[['Murid',R.murid],['Sudah bayar',R.sudah],['Belum bayar',R.belum],['Kutipan (anggaran)','RM'+Number(R.kutipanRM||0).toLocaleString('ms-MY')]]
         :[['Murid',R.murid],['Sudah bayar',R.sudah],['Menunggu semakan',R.menunggu],['Belum bayar',R.belum]];
       stats.forEach(([k,v],i)=>{const a=24+i*137.5;box(a,y,130,52,'#edf5f1');t(String(v??0),a+10,y+28,17,112,green,true);t(k,a+10,y+44,8.5,112,ink);});
       y+=64;
       const lines=d.sesi==='2026'
         ?['Yuran bulanan: RM'+R.yuranRM+'   •   Jumlah tunggakan kumulatif 2026 (semua murid): RM'+Number(R.tunggakanKumulatifRM||0).toLocaleString('ms-MY')]
         :['Kutipan yuran bulan ini: RM'+Number(R.kutipanRM||0).toLocaleString('ms-MY')+'  (eBayar RM'+(R.kutipanEbayarRM||0)+' + bulan pertama semasa daftar RM'+(R.kutipanBulanPertamaRM||0)+')',
           'Pendaftaran baharu diluluskan bulan ini: '+(R.daftarBaru||0)+' murid   •   Yuran pendaftaran: RM'+Number(R.kutipanDaftarRM||0).toLocaleString('ms-MY')];
       lines.forEach(l=>{t(l,24,y+8,9,547,ink);y+=14;});
       t(String(R.catatan||''),24,y+8,7.5,547,'#55706a');y+=20;
     }else y=92;
     box(24,y,547,18,green);t('Bil.',28,y+12,8,20,'#fff',true);t('Nama murid',52,y+12,8,300,'#fff',true);t(d.sesi==='2026'?'Penjaga':'Tahun / Mod',330,y+12,8,150,'#fff',true);t('Status',492,y+12,8,70,'#fff',true);
     y+=18;
     const n=p===0?first:per;
     for(let k=0;k<n&&idx<rows.length;k++,idx++){
       const r=rows[idx];if(k%2===0)box(24,y,547,19,'#f3f8f5');
       t(idx+1,28,y+13,8.5,20,green,true);t(r.nama,52,y+13,8.5,270);t(r.info||'',330,y+13,8,155,'#3c5a52');
       const col=r.status==='SUDAH'?green:r.status==='MENUNGGU'?amber:red;
       t(r.status==='SUDAH'?'Sudah bayar':r.status==='MENUNGGU'?'Menunggu':'Belum bayar',492,y+13,8.5,75,col,true);
       y+=19;
     }
     if(!rows.length)t('Tiada murid bagi bulan ini.',28,y+14,9,400,ink);
     box(24,804,547,1,'#a5bdb4');
     t('Kegunaan dalaman sahaja   •   Dijana '+d.dijana,24,818,8,380,green);
     t((p+1)+' / '+pages,540,818,8,31,green,true);
     canvases.push(c);
   }
   return canvasPagesPdf(canvases);
 }
 async function janaLaporan(year){
   if(lbBusy||!token)return;
   const bulan=$('amd-lb-m-'+year)?.value,out=$('amd-lb-out-'+year);if(!bulan||!out)return;
   const session=token;lbBusy=true;out.replaceChildren(el('p','Menjana laporan…','amd-meta'));
   upkkModal({type:'loading',title:'Menjana laporan…',text:'Mengumpul data bulan dipilih dan menyediakan PDF.'});
   const r=await lbRpc('laporan',[session,year,bulan]);
   upkkModalClose();lbBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r||!r.success){out.replaceChildren(el('p',String((r&&r.message)||'Laporan tidak dapat dijana.'),'amd-meta'));return;}
   const R=r.ringkasan||{};
   const sum=el('div',undefined,'amd-sum');
   const stats=[[R.murid,'Murid'],[R.sudah,'Sudah bayar'],[R.belum,'Belum bayar'],['RM'+Number(R.kutipanRM||0).toLocaleString('ms-MY'),year==='2026'?'Kutipan (anggaran)':'Kutipan yuran']];
   if(year==='2027')stats.splice(2,0,[R.menunggu,'Menunggu semakan']);
   stats.forEach(([v,t])=>{const c=el('div',undefined,'amd-stat');c.append(el('b',String(v??0)),el('small',t));sum.append(c);});
   out.replaceChildren(sum);
   try{
     const blob=laporanPdf(r),link=el('a');
     link.download='Laporan-UPKK-'+year+'-'+bulan+'.pdf';link.href=URL.createObjectURL(blob);
     link.textContent='⬇ Muat turun semula PDF';link.className='btn btn-green';link.style.cssText='display:inline-block;margin-top:8px;text-decoration:none';
     out.append(link);link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),10*60000);
   }catch(e){out.append(el('p','PDF tidak dapat dijana. Cuba semula.','amd-meta'));}
 }
 /* ---------- Rekod Bayaran Tunai 2027 (MENULIS DATA; kawalan duplikat di pelayan) ---------- */
 let btBusy=false,btAnak=null,btQuote=null,btLocked=false;
 async function btRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesBayaranTunai2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,network:true,message:'Sambungan pentadbir tidak tersedia.'};}
   finally{clearTimeout(timeout);}
 }
 function btToday(){return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kuala_Lumpur'});}
 function buildTunaiSection(){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-tunai';
   box.append(Object.assign(el('p','Rekod bayaran yuran bulanan sesi 2027 yang dibayar secara tunai. Sistem semak dahulu: bulan mesti belum dibayar dan tiada bayaran menunggu semakan. Amaun ikut kadar sistem (tidak ditaip). Resit dijana oleh sistem resit sedia ada.'),{className:'upkk-admin-note'}));
   const g=el('div');g.style.cssText='display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin:12px 0';
   const lab=(t,c)=>{const l=el('label');l.style.cssText='display:grid;gap:5px;font-size:13px;font-weight:700;color:#173b2e';l.append(el('span',t),c);return l;};
   const q=el('input',undefined,'form-inp');q.type='search';q.id='amd-bt-q';q.placeholder='Taip nama murid…';q.oninput=btFill;
   const sel=el('select',undefined,'form-inp');sel.id='amd-bt-anak';sel.onchange=btReset;
   const bln=el('select',undefined,'form-inp');bln.id='amd-bt-bulan';lbMonths('2027').forEach(([v,t])=>{const o=el('option',t);o.value=v;bln.append(o);});bln.onchange=btReset;
   const tk=el('input',undefined,'form-inp');tk.type='date';tk.id='amd-bt-tarikh';tk.min='2026-12-01';tk.max=btToday();tk.value=btToday();
   const nt=el('input',undefined,'form-inp');nt.id='amd-bt-nota';nt.maxLength=120;nt.placeholder='Contoh: bayar kepada ustaz';
   g.append(lab('1. Cari murid',q),lab('2. Pilih murid',sel),lab('3. Bulan yuran',bln),lab('4. Tarikh bayar',tk),lab('Catatan (pilihan)',nt));
   box.append(g);
   box.append(makeButton('🔍 Semak bulan ini','amd-bt-semak',()=>btSemak()));
   const out=el('div');out.id='amd-bt-out';out.style.marginTop='12px';box.append(out);
   return box;
 }
 function btReset(){btQuote=null;const o=$('amd-bt-out');if(o&&!btLocked)o.replaceChildren();}
 function btFill(){
   const sel=$('amd-bt-anak');if(!sel)return;sel.replaceChildren();
   if(!btAnak){const o=el('option','Memuatkan…');o.value='';sel.append(o);return;}
   const q=String($('amd-bt-q')?.value||'').trim().toLowerCase();
   const rows=btAnak.filter(x=>!q||x.nama.toLowerCase().includes(q)||x.penjaga.toLowerCase().includes(q));
   const o0=el('option',rows.length+' murid — pilih');o0.value='';sel.append(o0);
   rows.slice(0,200).forEach(x=>{const o=el('option',x.nama+(x.tahun?' (T'+x.tahun+')':'')+' · '+x.penjaga);o.value=x.id;sel.append(o);});
   if(rows.length===1)sel.value=rows[0].id;
   btReset();
 }
 async function loadTunaiAnak(){
   if(btAnak||btBusy||!token)return;
   const session=token;btBusy=true;btFill();
   const r=await btRpc('anak',[session]);btBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r.success){const o=$('amd-bt-out');if(o)o.replaceChildren(el('p',r.message||'Senarai murid tidak tersedia.','amd-meta'));return;}
   btAnak=r.items||[];btFill();
 }
 async function btSemak(){
   if(btBusy||btLocked||!token)return;
   const id=$('amd-bt-anak')?.value,bulan=$('amd-bt-bulan')?.value,out=$('amd-bt-out');
   if(!id){out.replaceChildren(el('p','Pilih murid dahulu.','amd-meta'));return;}
   const session=token;btBusy=true;out.replaceChildren(el('p','Menyemak…','amd-meta'));
   upkkModal({type:'loading',title:'Menyemak bulan…',text:'Memastikan bulan ini belum dibayar.'});
   const r=await btRpc('quote',[session,id,bulan]);upkkModalClose();btBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r.success){out.replaceChildren(el('p',r.message||'Semakan gagal.','amd-meta'));return;}
   btQuote={id,bulan,q:r};out.replaceChildren();
   const c=el('article',undefined,'amd-card');
   c.append(el('span',r.bolehRekod?'Boleh direkod':r.status,r.bolehRekod?'amd-owe':'amd-ok'));
   c.append(el('h4',r.nama));
   c.append(el('p','Penjaga: '+(r.penjaga||'—')+' · Bulan: '+r.bulan+' '+r.tahun+' · Status: '+r.status+(r.bolehRekod?' · Amaun: RM'+r.amaun:''),'amd-meta'));
   if(r.bolehRekod)c.append(makeButton('💵 Rekod Bayaran Tunai RM'+r.amaun,'amd-bt-rekod',()=>btRekod()));
   else c.append(el('p','Tiada tindakan diperlukan untuk bulan ini.','amd-meta'));
   out.append(c);
 }
 async function btRekod(){
   if(btBusy||btLocked||!token||!btQuote)return;
   const {id,bulan,q}=btQuote,tarikh=$('amd-bt-tarikh')?.value||'',nota=String($('amd-bt-nota')?.value||'').trim();
   if(!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)||tarikh>btToday()||tarikh<'2026-12-01'){void upkkModal({type:'error',title:'Tarikh tidak sah',text:'Pilih tarikh bayar antara 1/12/2026 dan hari ini.'});return;}
   const yes=await upkkModal({type:'confirm',title:'Rekod bayaran tunai?',rows:[['Murid',q.nama],['Bulan',q.bulan+' '+q.tahun],['Amaun','RM'+q.amaun],['Tarikh bayar',tarikh],['Catatan',nota||'—']],note:'Rekod ini terus berstatus SELESAI dan nombor resit dikeluarkan. Pastikan wang tunai sudah diterima.',ok:'Ya, rekod',cancel:'Batal'});
   if(!yes||!token)return;
   const session=token;btBusy=true;
   const btn=$('amd-bt-rekod');if(btn)btn.disabled=true;
   upkkModal({type:'loading',title:'Merekod bayaran…',text:'Jangan tutup halaman ini.'});
   const r=await btRpc('rekod',[session,id,bulan,tarikh,q.amaun,nota]);
   btBusy=false;
   if(session===token&&handleExpiredAdmin(r,session))return;
   if(r.success){
     btQuote=null;
     void upkkModal({type:'success',title:'Bayaran tunai direkod',rows:[['Murid',r.nama],['Bulan',r.bulan+' '+r.tahun],['Amaun','RM'+r.amaun],['No. resit',r.noResit]],note:'Resit PDF akan dijana oleh sistem resit sedia ada dan muncul dalam dashboard penjaga.'});
     const o=$('amd-bt-out');if(o)o.replaceChildren(el('p','✓ Direkod: '+r.nama+' · '+r.bulan+' '+r.tahun+' · '+r.noResit,'amd-meta'));
   }else if(r.uncertain||r.network){
     btLocked=true;
     void upkkModal({type:'error',title:'Status belum pasti',text:'JANGAN rekod semula. Semak Profil Murid atau tab NATIVE_EBAYAR dahulu, kemudian muat semula halaman.'});
     const o=$('amd-bt-out');if(o)o.replaceChildren(el('p','⚠ Status rekod belum pasti. Butang dikunci sehingga halaman dimuat semula.','amd-meta'));
   }else{
     if(btn)btn.disabled=false;
     void upkkModal({type:'error',title:'Tidak direkod',text:r.message||'Rekod gagal.'});
   }
 }
 /* ---------- Kempen WhatsApp dalam Admin (sistem tidak menghantar; Admin tekan Hantar sendiri) ---------- */
 let kpBusy=false,kp26=null;
 async function kpRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesKempenAdmin2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function kpWaButton(phone,getText,year,who){
   const b=el('button',phone?'💬 Buka WhatsApp':'Tiada no. telefon','btn btn-green');b.type='button';b.disabled=!phone;
   b.style.cssText='padding:7px 12px;font-size:12px;border-radius:10px;margin-top:6px';
   b.onclick=()=>{
     if(!phone||!token)return;
     const a=el('a');a.href='https://wa.me/'+encodeURIComponent(phone)+'?text='+encodeURIComponent(typeof getText==='function'?getText():String(getText||''));
     a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove();
     b.textContent='✓ Dibuka';b.style.opacity='.75';
     void kpRpc('tanda',[token,year,who]);
   };
   return b;
 }
 function buildKempenSection(year){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-kp-'+year;
   if(year==='2026'){
     box.append(Object.assign(el('p','Status kempen peringatan tunggakan 2026 yang berjalan automatik (tab KempenUPKK). Baca sahaja: suis HIDUP/STOP diubah dalam tab itu. Butang WhatsApp membuka mesej sama untuk dihantar manual jika perlu.'),{className:'upkk-admin-note'}));
     const tools=el('div',undefined,'amd-tools');
     const f=el('select',undefined,'form-inp');f.id='amd-kp26-f';f.setAttribute('aria-label','Tapis status');f.onchange=drawKempen2026;
     const q=el('input',undefined,'form-inp');q.type='search';q.id='amd-kp26-q';q.placeholder='Cari nama murid';q.oninput=drawKempen2026;
     tools.append(q,f);box.append(tools);
     box.append(makeButton('↻ Muat semula','amd-kp26-btn',()=>{kp26=null;void loadKempen2026();}));
   }else{
     box.append(Object.assign(el('p','Peringatan yuran sesi 2027: keluarga yang belum bayar bulan dipilih (tidak termasuk yang menunggu semakan). Sistem tidak menghantar apa-apa: tekan Buka WhatsApp, semak mesej, kemudian tekan Hantar sendiri.'),{className:'upkk-admin-note'}));
     const tools=el('div',undefined,'amd-tools');
     const sel=el('select',undefined,'form-inp');sel.id='amd-kp27-m';sel.setAttribute('aria-label','Pilih bulan');
     lbMonths('2027').forEach(([v,t])=>{const o=el('option',t);o.value=v;sel.append(o);});
     tools.append(sel);box.append(tools);
     box.append(makeButton('🔍 Senarai belum bayar','amd-kp27-btn',()=>loadKempen2027()));
   }
   const out=el('div');out.id='amd-kp-out-'+year;out.style.marginTop='12px';box.append(out);
   return box;
 }
 async function loadKempen2026(){
   if(kpBusy||!token)return;
   if(kp26){drawKempen2026();return;}
   const out=$('amd-kp-out-2026');if(!out)return;
   const session=token;kpBusy=true;out.replaceChildren(el('p','Memuatkan status kempen…','amd-meta'));
   upkkModal({type:'loading',title:'Memuatkan kempen…',text:'Membaca status kempen 2026.'});
   const r=await kpRpc('status',[session]);
   upkkModalClose();kpBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r||!r.success){out.replaceChildren(el('p',String((r&&r.message)||'Status tidak dapat dibaca.'),'amd-meta'));return;}
   kp26=r;
   const f=$('amd-kp26-f');if(f){f.replaceChildren();const o=el('option','Semua status ('+r.items.length+')');o.value='';f.append(o);Object.entries(r.ringkasan||{}).forEach(([k,v])=>{const x=el('option',k+' ('+v+')');x.value=k;f.append(x);});}
   drawKempen2026();
 }
 function drawKempen2026(){
   const out=$('amd-kp-out-2026');if(!out||!kp26)return;out.replaceChildren();
   const sum=el('div',undefined,'amd-sum');
   const sw=el('div',undefined,'amd-stat');sw.append(el('b',kp26.suis||'—'),el('small','Suis kempen'));sum.append(sw);
   Object.entries(kp26.ringkasan||{}).forEach(([k,v])=>{const c=el('div',undefined,'amd-stat');c.append(el('b',String(v)),el('small',k));sum.append(c);});
   out.append(sum);
   const f=$('amd-kp26-f')?.value||'',q=String($('amd-kp26-q')?.value||'').trim().toLowerCase();
   const rows=kp26.items.filter(x=>(!f||x.status===f)&&(!q||x.nama.toLowerCase().includes(q)));
   out.append(el('p',rows.length+' rekod dipaparkan','upkk-admin-note'));
   rows.slice(0,150).forEach(x=>{
     const c=el('article',undefined,'amd-card');
     c.append(el('span',x.status,x.status==='DIHANTAR'?'amd-ok':'amd-owe'));
     c.append(el('h4',x.nama));
     c.append(el('p','Bulan: '+(x.bulan||'—')+' · Jadual: '+(x.jadual||'—')+(x.dihantar?' · Dihantar: '+x.dihantar:'')+(x.catatan?' · '+x.catatan:''),'amd-meta'));
     c.append(kpWaButton(x.phone,x.mesej,'2026',x.nama));
     out.append(c);
   });
   if(rows.length>150)out.append(el('p','150 pertama dipaparkan. Tapis untuk melihat yang lain.','amd-meta'));
 }
 async function loadKempen2027(){
   if(kpBusy||!token)return;
   const out=$('amd-kp-out-2027'),bulan=$('amd-kp27-m')?.value;if(!out||!bulan)return;
   const session=token;kpBusy=true;out.replaceChildren(el('p','Menyemak bayaran…','amd-meta'));
   upkkModal({type:'loading',title:'Menyemak bayaran…',text:'Mencari keluarga yang belum bayar bulan dipilih.'});
   const r=await kpRpc('senarai2027',[session,bulan]);
   upkkModalClose();kpBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r||!r.success){out.replaceChildren(el('p',String((r&&r.message)||'Senarai tidak dapat dibaca.'),'amd-meta'));return;}
   out.replaceChildren(el('p',r.items.length+' keluarga belum bayar yuran '+r.label+(r.tanpaTelefon?' · '+r.tanpaTelefon+' tiada no. telefon sah':''),'upkk-admin-note'));
   if(!r.items.length){out.append(el('p','Semua sudah bayar atau menunggu semakan. ✓','amd-meta'));return;}
   r.items.forEach(x=>{
     const c=el('article',undefined,'amd-card');
     c.append(el('span','RM'+x.jumlahRM,'amd-owe'));
     c.append(el('h4',x.penjaga||'Penjaga'));
     c.append(el('p','Anak: '+x.anak.join(', ')+(x.phone?' · tel …'+x.phone.slice(-4):''),'amd-meta'));
     const ta=el('textarea',undefined,'form-inp');ta.value=x.mesej;ta.rows=4;ta.style.cssText='width:100%;font-size:12px;margin-top:6px';ta.setAttribute('aria-label','Mesej WhatsApp');
     c.append(ta);
     c.append(kpWaButton(x.phone,()=>ta.value,'2027',x.penjaga||x.anak[0]));out.append(c);
   });
 }
 /* ---------- Profil Murid (baca sahaja) ---------- */
 let profilBusy=false;
 async function profilRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesProfilMurid2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function buildProfilSection(){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-profil';
   const note=el('p','Cari ikut nama murid, nama penjaga atau e-mel penjaga. Satu profil = satu keluarga: anak 2026 (yuran Jan–Nov), permohonan 2027 dan bayaran eBayar 2027. Baca sahaja.');note.className='upkk-admin-note';box.append(note);
   const tools=el('form');tools.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:10px 0';
   const q=el('input',undefined,'form-inp');q.type='search';q.id='amd-profil-q';q.placeholder='Contoh: Umar / nama penjaga / email@gmail.com';q.setAttribute('aria-label','Cari profil murid');q.style.cssText='flex:1;min-width:220px';
   const go=el('button','🔍 Cari','btn btn-green');go.type='submit';go.id='amd-profil-btn';
   tools.append(q,go);tools.onsubmit=e=>{e.preventDefault();void cariProfil();};box.append(tools);
   const out=el('div');out.id='amd-profil-out';box.append(out);
   return box;
 }
 function openProfil(email){
   const q=$('amd-profil-q');if(q)q.value=email;
   selectMenu('profil');void cariProfil();
 }
 function pfTable(head,rows){
   const wrap=el('div');wrap.style.cssText='overflow-x:auto;margin:6px 0 12px';
   const t=el('table');t.style.cssText='width:100%;border-collapse:collapse;font-size:13px;color:#173b2e;background:#fff;border-radius:12px';
   const hr=el('tr');head.forEach(h=>{const th=el('th',h);th.style.cssText='text-align:left;padding:8px;background:#e9f5ef;color:#07553e;white-space:nowrap';hr.append(th);});t.append(hr);
   rows.forEach(r=>{const tr=el('tr');r.forEach(v=>{const td=el('td',String(v??''));td.style.cssText='padding:7px 8px;border-top:1px solid #eef5f1;color:#173b2e';tr.append(td);});t.append(tr);});
   wrap.append(t);return wrap;
 }
 function drawProfil(p){
   const card=el('article',undefined,'amd-card');card.style.marginBottom='16px';
   card.append(p.tunggakan2026RM>0?el('span','Tunggakan 2026: RM'+p.tunggakan2026RM,'amd-owe'):el('span','Tiada tunggakan 2026 ✓','amd-ok'));
   card.append(el('h4',(p.penjaga||'Penjaga')));
   card.append(el('p',p.email+(p.tel?' · tel …'+p.tel:''),'amd-meta'));
   const h=t=>{const x=el('h5',t);x.style.cssText='margin:12px 0 4px;color:#07553e;font-size:14px';return x;};
   card.append(h('Sesi 2026'));
   if(!p.anak2026.length)card.append(el('p','Tiada rekod 2026.','amd-meta'));
   p.anak2026.forEach(m=>{
     card.append(el('p','• '+m.nama+' · daftar '+(m.tarikhDaftar||'—')+' ('+m.statusDaftar+')'+(m.belum?' · belum bayar '+m.belum+' bulan (RM'+m.tunggakanRM+')':' · yuran lengkap'),'amd-meta'));
     const chips=el('div',undefined,'amd-chips');
     (m.bulan||[]).forEach(b=>chips.append(el('span',b.b+(b.s==='Y'?' ✓':b.s==='N'?' ✗':' –'),'amd-chip '+(b.s==='Y'?'amd-Y':b.s==='N'?'amd-N':'amd-x'))));
     card.append(chips);
   });
   card.append(h('Sesi 2027 · Pendaftaran'));
   if(!p.anak2027.length)card.append(el('p','Tiada permohonan 2027.','amd-meta'));
   else card.append(pfTable(['Murid','MyKid','Tahun','Mod','Status','Resit daftar','Disahkan','Bulan pertama'],p.anak2027.map(a=>[a.nama,a.mykid?'…'+a.mykid:'—',a.tahun,a.mod,a.status,a.resitDaftar||'—',a.dibayarRM?'RM'+a.dibayarRM:'—',a.bulanPertama||'—'])));
   card.append(h('Sesi 2027 · Bayaran bulanan (eBayar)'));
   if(!p.bayaran2027.length)card.append(el('p','Tiada bayaran bulanan direkod.','amd-meta'));
   else card.append(pfTable(['Murid','Bulan','Jumlah','Kaedah','Status','Resit','Tarikh'],p.bayaran2027.map(b=>[b.murid,b.bulan+' '+b.tahun,'RM'+b.jumlahRM,b.kaedah||'—',b.status,b.resit||'—',b.tarikh||'—'])));
   return card;
 }
 async function cariProfil(){
   if(profilBusy||!token)return;
   const q=String($('amd-profil-q')?.value||'').trim(),out=$('amd-profil-out');if(!out)return;
   if(q.length<3){out.replaceChildren(el('p','Masukkan sekurang-kurangnya 3 huruf.','amd-meta'));return;}
   const session=token;profilBusy=true;out.replaceChildren(el('p','Mencari profil…','amd-meta'));
   upkkModal({type:'loading',title:'Mencari profil…',text:'Menyemak rekod 2026 dan 2027. Sila tunggu sebentar.'});
   const r=await profilRpc('cari',[session,q]);
   upkkModalClose();profilBusy=false;if(session!==token)return;if(handleExpiredAdmin(r,session))return;
   if(!r||!r.success){out.replaceChildren(el('p',String((r&&r.message)||'Profil tidak dapat dibaca.'),'amd-meta'));return;}
   out.replaceChildren();
   if(!r.profiles.length){out.append(el('p','Tiada murid/penjaga sepadan.','amd-meta'));return;}
   out.append(el('p',r.jumlahPadanan+' keluarga sepadan'+(r.lebih?' (8 pertama dipaparkan, perhalusi carian)':''),'upkk-admin-note'));
   r.profiles.forEach(p=>out.append(drawProfil(p)));
 }
 /* ---------- Log Aktiviti Admin (baca sahaja) ---------- */
 let logBusy=false;
 async function logRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesLogAktiviti2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function buildLogSection(){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-log';
   const note=el('p','Rekod tindakan Admin: log masuk/keluar, tukar e-mel, kelulusan pendaftaran 2027, kemas kini yuran dan polisi. 150 rekod terkini. Baca sahaja.');note.className='upkk-admin-note';box.append(note);
   const tools=el('div');tools.style.cssText='display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0';
   tools.append(makeButton('↻ Muat semula','amd-log-btn',()=>loadLog(true)));
   const q=el('input');q.type='search';q.id='amd-log-q';q.placeholder='Tapis: admin, tindakan atau butiran…';q.style.cssText='flex:1;min-width:200px;padding:10px 12px;border:1px solid #9fc9b4;border-radius:10px';
   tools.append(q);box.append(tools);
   const out=el('div');out.id='amd-log-out';box.append(out);
   q.addEventListener('input',()=>drawLog());
   return box;
 }
 let logItems=null;
 function drawLog(){
   const out=$('amd-log-out');if(!out)return;out.replaceChildren();
   if(!logItems){out.append(el('p','Memuatkan log…'));return;}
   const f=String($('amd-log-q')?.value||'').trim().toLowerCase();
   const rows=logItems.filter(x=>!f||[x.admin,x.tindakan,x.butiran,x.masa].join(' ').toLowerCase().includes(f));
   if(!rows.length){out.append(el('p',logItems.length?'Tiada rekod sepadan tapisan.':'Belum ada aktiviti direkod.'));return;}
   const wrap=el('div');wrap.style.cssText='overflow-x:auto;background:#fff;border-radius:14px;box-shadow:0 2px 0 #dcebe3';
   const t=el('table');t.style.cssText='width:100%;border-collapse:collapse;font-size:13px;color:#173b2e';
   const hr=el('tr');for(const h of ['Masa','Admin','Tindakan','Butiran']){const th=el('th',h);th.style.cssText='text-align:left;padding:9px 10px;background:#e9f5ef;color:#07553e;white-space:nowrap';hr.append(th);}
   t.append(hr);
   for(const x of rows){
     const tr=el('tr');
     for(const [v,ws] of [[x.masa,1],[x.admin,1],[x.tindakan,1],[x.butiran,0]]){const td=el('td',String(v||''));td.style.cssText='padding:8px 10px;border-top:1px solid #eef5f1;color:#173b2e;vertical-align:top'+(ws?';white-space:nowrap':'');tr.append(td);}
     t.append(tr);
   }
   wrap.append(t);out.append(wrap);
 }
 async function loadLog(force){
   if(logBusy||!token)return;
   if(logItems&&!force){drawLog();return;}
   const session=token;logBusy=true;if(force)logItems=null;drawLog();
   upkkModal({type:'loading',title:'Memuatkan log…',text:'Membaca rekod aktiviti Admin.'});
   const r=await logRpc('senarai',[session,150]);
   upkkModalClose();logBusy=false;
   if(session!==token)return;
   if(!r||!r.success){logItems=[];const out=$('amd-log-out');if(out){out.replaceChildren(el('p',String((r&&r.message)||'Log tidak dapat dibaca.')));}if(r&&/Sesi Admin|tidak sah|tamat/i.test(String(r.message||'')))handleExpiredAdmin(r,session);return;}
   logItems=Array.isArray(r.items)?r.items:[];drawLog();
 }
 function buildDuplikatSection(year){
   amdStyle();
   const box=el('section',undefined,'amd-box');box.id='amd-dup-'+year;
   const note=el('p',year==='2026'?'Imbas MyKid berganda dalam pendaftaran 2026 (DAFTAR UPKK). Baca sahaja.':'Imbas MyKid berganda dalam permohonan 2027 (tidak termasuk yang ditolak). Baca sahaja.');note.className='upkk-admin-note';box.append(note);
   box.append(makeButton('🔍 Imbas Duplikat MyKid '+year,'amd-dup-btn-'+year,()=>scanDuplikat(year)));
   const out=el('div');out.id='amd-dup-out-'+year;out.style.marginTop='12px';box.append(out);
   return box;
 }
 async function scanDuplikat(year){
   if(dupBusy||!token)return;
   const session=token;dupBusy=true;
   upkkModal({type:'loading',title:'Mengimbas MyKid…',text:'Menyemak semua rekod '+year+'. Sila tunggu sebentar.'});
   const r=await amdRpc('duplikat',[session,year]);
   dupBusy=false;upkkModalClose();
   if(token!==session)return;if(handleExpiredAdmin(r,session))return;
   const out=$('amd-dup-out-'+year);if(out)out.replaceChildren();
   if(!r.success){void upkkModal({type:'error',title:'Imbasan tidak berjaya',text:r.message||'Cuba lagi.'});return;}
   if(out){
     const head=el('p',r.diperiksa+' rekod diperiksa · '+r.total+' MyKid berganda'+(r.tiadaMykid&&r.tiadaMykid.length?' · '+r.tiadaMykid.length+' tiada MyKid sah':''));head.className='upkk-admin-note';out.append(head);
     (r.duplikat||[]).forEach(g=>{
       const card=el('article',undefined,'amd-card amd-dup');
       card.append(el('h4','MyKid '+g.mykidHujung+' · '+g.rekod.length+' rekod'));
       const ul=el('ul');ul.style.cssText='margin:6px 0 0 18px;padding:0';
       g.rekod.forEach(x=>ul.append(el('li',x.nama+' — '+(x.penjaga||'—')+' · '+(x.tarikh||'—')+' · '+(x.status||'—')+' · baris '+x.baris)));
       card.append(ul);out.append(card);
     });
     if(r.tiadaMykid&&r.tiadaMykid.length){
       const card=el('article',undefined,'amd-card');card.append(el('h4','Tiada MyKid sah'));
       card.append(el('p',r.tiadaMykid.map(x=>x.nama+' (baris '+x.baris+')').join(', '),'amd-meta'));out.append(card);
     }
   }
   void upkkModal(r.total?{type:'error',title:r.total+' MyKid berganda dijumpai',text:'Senarai penuh dipaparkan di bawah. Semak dan betulkan rekod berkenaan.'}:{type:'success',title:'Tiada duplikat MyKid',rows:[['Sesi',year],['Rekod diperiksa',String(r.diperiksa)]]});
 }
 /* ---------- Popup 3D (Tukar E-mel) ---------- */
 function upkkModalStyle(){
   if($('upkk-modal-style'))return;
   const st=el('style');st.id='upkk-modal-style';
   st.textContent=`
#upkk-modal{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(8,30,22,.55);backdrop-filter:blur(4px);perspective:1100px;animation:upkkFade .25s ease}
#upkk-modal .um-card{position:relative;width:min(460px,100%);max-height:88vh;overflow:auto;border-radius:22px;padding:26px 22px 20px;background:linear-gradient(160deg,#ffffff 0%,#f3faf6 55%,#e6f3ec 100%);color:#173b2e;
 box-shadow:0 2px 0 #ffffff inset,0 -6px 0 #cfe6da inset,0 30px 60px -12px rgba(3,40,26,.55),0 18px 36px -18px rgba(3,40,26,.6);transform-style:preserve-3d;animation:upkkPop .55s cubic-bezier(.2,1.25,.35,1) both;border:1px solid #cfe3d8}
#upkk-modal .um-card:before{content:"";position:absolute;inset:0;border-radius:22px;pointer-events:none;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.65) 50%,transparent 65%);background-size:250% 100%;animation:upkkShine 2.4s ease .3s 1}
#upkk-modal .um-icon{width:70px;height:70px;margin:-2px auto 12px;border-radius:50%;display:grid;place-items:center;font-size:34px;color:#fff;transform:translateZ(40px);
 box-shadow:0 10px 18px -6px rgba(0,0,0,.35),inset 0 3px 0 rgba(255,255,255,.35),inset 0 -5px 0 rgba(0,0,0,.18);animation:upkkFloat 3s ease-in-out .6s infinite}
#upkk-modal.t-confirm .um-icon{background:radial-gradient(circle at 30% 25%,#ffe9a8,#e0a72b 70%)}
#upkk-modal.t-success .um-icon{background:radial-gradient(circle at 30% 25%,#7ee2b0,#0b7a52 70%)}
#upkk-modal.t-error .um-icon{background:radial-gradient(circle at 30% 25%,#ff9d8f,#c0392b 70%)}
#upkk-modal.t-loading .um-icon{background:radial-gradient(circle at 30% 25%,#8fd3ff,#1b6fa8 70%)}
#upkk-modal .um-title{margin:0 0 8px;text-align:center;font-size:20px;font-weight:800;color:#07553e}
#upkk-modal .um-body{font-size:14px;line-height:1.55;color:#173b2e}
#upkk-modal .um-row{display:grid;grid-template-columns:110px 1fr;gap:8px;padding:7px 10px;border-radius:10px;background:#fff;margin:6px 0;box-shadow:0 1px 0 #dcebe3}
#upkk-modal .um-row b{color:#45685a;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.03em}
#upkk-modal .um-row span{word-break:break-word;font-weight:600}
#upkk-modal .um-note{margin:10px 0 0;font-size:12.5px;color:#5b6f66;text-align:center}
#upkk-modal .um-actions{display:flex;gap:10px;margin-top:18px}
#upkk-modal .um-btn{flex:1;border:0;border-radius:14px;padding:13px 14px;font-weight:800;font-size:15px;cursor:pointer;transition:transform .12s,box-shadow .12s}
#upkk-modal .um-btn:active{transform:translateY(3px)}
#upkk-modal .um-ok{background:linear-gradient(180deg,#14916a,#0a6b4c);color:#fff;box-shadow:0 5px 0 #054a33,0 10px 18px -6px rgba(5,74,51,.6)}
#upkk-modal .um-cancel{background:linear-gradient(180deg,#ffffff,#eef4f1);color:#173b2e;box-shadow:0 5px 0 #c9d9d0,0 10px 18px -8px rgba(0,0,0,.25)}
#upkk-modal .um-spin{width:34px;height:34px;border:4px solid rgba(255,255,255,.45);border-top-color:#fff;border-radius:50%;animation:upkkSpin .8s linear infinite}
@keyframes upkkFade{from{opacity:0}to{opacity:1}}
@keyframes upkkPop{0%{opacity:0;transform:translateY(40px) rotateX(-28deg) scale(.82)}60%{opacity:1}100%{opacity:1;transform:translateY(0) rotateX(0) scale(1)}}
@keyframes upkkShine{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes upkkFloat{0%,100%{transform:translateZ(40px) translateY(0)}50%{transform:translateZ(40px) translateY(-5px)}}
@keyframes upkkSpin{to{transform:rotate(360deg)}}
@keyframes upkkOut{to{opacity:0;transform:translateY(24px) rotateX(18deg) scale(.9)}}
@media (prefers-reduced-motion:reduce){#upkk-modal,#upkk-modal *{animation:none!important}}`;
   document.head.append(st);
 }
 function upkkModalClose(){
   const m=$('upkk-modal');if(!m)return;
   const card=m.querySelector('.um-card');
   if(card&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){card.style.animation='upkkOut .2s ease forwards';setTimeout(()=>m.remove(),190);}
   else m.remove();
 }
 /** opts: {type:'confirm'|'success'|'error'|'loading', title, rows:[[label,value]], text, note, ok, cancel} -> Promise<boolean> */
 function upkkModal(opts){
   upkkModalStyle();
   const old=$('upkk-modal');if(old)old.remove();
   return new Promise(resolve=>{
     const type=opts.type||'confirm';
     const m=el('div');m.id='upkk-modal';m.className='t-'+type;m.setAttribute('role',type==='confirm'?'alertdialog':'dialog');m.setAttribute('aria-modal','true');
     const card=el('div',undefined,'um-card');
     const icon=el('div',undefined,'um-icon');
     if(type==='loading')icon.append(el('div',undefined,'um-spin'));else icon.textContent=type==='success'?'✓':type==='error'?'!':'✉';
     const title=el('h3',opts.title||'',  'um-title');title.id='upkk-modal-title';m.setAttribute('aria-labelledby','upkk-modal-title');
     const body=el('div',undefined,'um-body');
     if(opts.text)body.append(el('p',opts.text));
     (opts.rows||[]).forEach(([k,v])=>{const r=el('div',undefined,'um-row');r.append(el('b',k),el('span',String(v==null?'—':v)));body.append(r);});
     if(opts.note)body.append(el('p',opts.note,'um-note'));
     card.append(icon,title,body);
     const done=v=>{document.removeEventListener('keydown',onKey);upkkModalClose();resolve(v);};
     const onKey=e=>{if(type==='loading')return;if(e.key==='Escape')done(false);};
     if(type!=='loading'){
       const actions=el('div',undefined,'um-actions');
       if(type==='confirm'){const c=el('button',opts.cancel||'Batal','um-btn um-cancel');c.type='button';c.onclick=()=>done(false);actions.append(c);}
       const ok=el('button',opts.ok||(type==='confirm'?'Ya, teruskan':'OK'),'um-btn um-ok');ok.type='button';ok.onclick=()=>done(true);actions.append(ok);
       card.append(actions);
       setTimeout(()=>ok.focus(),60);
       m.addEventListener('click',e=>{if(e.target===m&&type!=='confirm')done(false);});
     }else resolve(true);
     document.addEventListener('keydown',onKey);
     m.append(card);document.body.append(m);
   });
 }
 /** Popup loading di tengah skrin untuk tindakan yang memanggil pelayan. Tidak menutup popup pengesahan/ralat. */
 let upkkBusyCount=0;
 function upkkBusyStart(title,text){
   upkkBusyCount++;
   const cur=$('upkk-modal');
   if(cur&&!cur.classList.contains('t-loading'))return;
   void upkkModal({type:'loading',title:title||'Memproses…',text:text||'Sila tunggu sebentar.'});
 }
 function upkkBusyEnd(){
   upkkBusyCount=Math.max(0,upkkBusyCount-1);
   if(upkkBusyCount)return;
   const cur=$('upkk-modal');
   if(cur&&cur.classList.contains('t-loading'))upkkModalClose();
 }
 async function upkkWithBusy(title,text,fn){upkkBusyStart(title,text);try{return await fn();}finally{upkkBusyEnd();}}
 /* ---------- Tukar E-mel Penjaga (sesi 2026 + 2027) ---------- */
 let tukarEmelBusy=false,tukarEmelPreview=null;
 async function tukarEmelRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesTukarEmel2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia. Status perubahan tidak dapat dipastikan: tekan Semak semula sebelum cuba lagi.'};}
   finally{clearTimeout(timeout);}
 }
 function tukarEmelMsg(text){const n=$('native-admin-tukaremel-message');if(n)n.textContent=text||'';}
 function buildTukarEmelSection(){
   const box=el('section');box.id='native-admin-tukaremel';box.style.cssText='margin:24px 0;padding:18px;border:1px solid #9fc9b4;border-radius:14px;background:#f6fbf8;color:#173b2e';
   const st=el('style');st.textContent='#native-admin-tukaremel,#native-admin-tukaremel p,#native-admin-tukaremel label,#native-admin-tukaremel li,#native-admin-tukaremel strong{color:#173b2e}#native-admin-tukaremel h3{color:#07553e}#native-admin-tukaremel button{color:#fff}';box.append(st);
   box.append(el('h3','Tukar E-mel Penjaga'));
   const desc=el('p','Untuk penjaga yang perlu tukar ke Gmail atau DELIMa (@moe-dl.edu.my). Sahkan dahulu permintaan datang dari nombor telefon dalam rekod (lihat 4 digit akhir di bawah). Tukaran dibuat serentak dalam rekod 2026 dan 2027, dan direkod dalam tab TUKAR_EMEL_LOG.');
   desc.style.cssText='font-size:12px;line-height:1.5';box.append(desc);
   const oldF=makeField('1. E-mel lama','email','native-admin-tukaremel-old');box.append(oldF);
   box.append(makeButton('Semak','native-admin-tukaremel-preview',previewTukarEmel));
   const result=el('div');result.id='native-admin-tukaremel-result';result.style.cssText='margin:12px 0;font-size:13px;line-height:1.5';box.append(result);
   const step2=el('div');step2.id='native-admin-tukaremel-step2';step2.hidden=true;
   step2.append(makeField('2. E-mel baharu (Gmail / DELIMa)','email','native-admin-tukaremel-new'));
   step2.append(makeField('3. Sebab (cth. "Permintaan penjaga via WhatsApp, no. sepadan")','text','native-admin-tukaremel-reason'));
   step2.append(makeButton('Tukar E-mel','native-admin-tukaremel-apply',applyTukarEmel));
   box.append(step2);
   const msg=el('p','');msg.id='native-admin-tukaremel-message';msg.setAttribute('role','status');msg.style.cssText='font-size:12px;margin:10px 0;font-weight:600';box.append(msg);
   oldF.querySelector('input').addEventListener('input',()=>{tukarEmelPreview=null;step2.hidden=true;result.textContent='';});
   return box;
 }
 function renderTukarEmelPreview(r){
   const box=$('native-admin-tukaremel-result');if(!box)return;box.textContent='';
   const line=(label,value)=>{const p=el('p');const b=el('strong',label+': ');p.append(b,document.createTextNode(value||'—'));p.style.margin='4px 0';box.append(p);};
   line('Jumlah rekod',String(r.total));
   line('Penjaga',(r.guardians||[]).join(', '));
   line('Murid',(r.students||[]).join(', '));
   line('4 digit akhir telefon dalam rekod',(r.phoneTails||[]).map(t=>'…'+t).join(', '));
   const ul=el('ul');ul.style.cssText='margin:6px 0 0 18px;font-size:12px';
   (r.perTab||[]).forEach(t=>ul.append(el('li',t.tab+' ('+t.column+'): '+t.count)));
   box.append(ul);
 }
 async function previewTukarEmel(){
   if(tukarEmelBusy||!token)return;
   const old=String($('native-admin-tukaremel-old')?.value||'').trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(old)){tukarEmelMsg('Masukkan e-mel lama yang sah.');return;}
   const session=token;tukarEmelBusy=true;tukarEmelMsg('');
   upkkModal({type:'loading',title:'Menyemak rekod…',text:'Mencari e-mel ini dalam rekod 2026 dan 2027. Sila tunggu sebentar.'});
   const r=await tukarEmelRpc('preview',[session,old]);
   tukarEmelBusy=false;upkkModalClose();
   if(token!==session)return;if(handleExpiredAdmin(r,session))return;
   const step2=$('native-admin-tukaremel-step2');
   if(!r.success){tukarEmelPreview=null;if(step2)step2.hidden=true;$('native-admin-tukaremel-result').textContent='';tukarEmelMsg(r.message||'Semakan gagal.');await upkkModal({type:'error',title:'Semakan tidak berjaya',text:r.message||'Semakan gagal.'});return;}
   tukarEmelPreview={old:r.oldEmail,total:r.total,guardians:r.guardians||[]};
   renderTukarEmelPreview(r);if(step2)step2.hidden=false;
   tukarEmelMsg('Semak nama dan 4 digit telefon di atas dengan nombor WhatsApp yang menghantar permintaan.');
 }
 async function applyTukarEmel(){
   if(tukarEmelBusy||!token||!tukarEmelPreview)return;
   const neu=String($('native-admin-tukaremel-new')?.value||'').trim().toLowerCase();
   const why=String($('native-admin-tukaremel-reason')?.value||'').trim();
   const bad=m=>{tukarEmelMsg(m);return upkkModal({type:'error',title:'Semak semula',text:m});};
   if(!/^[^\s@]+@((gmail|googlemail)\.com|moe-dl\.edu\.my)$/.test(neu)){await bad('E-mel baharu mesti Gmail (@gmail.com) atau DELIMa (@moe-dl.edu.my).');return;}
   if(neu===tukarEmelPreview.old){await bad('E-mel baharu sama dengan e-mel lama.');return;}
   if(why.length<3){await bad('Isi sebab (sekurang-kurangnya 3 aksara).');return;}
   const yes=await upkkModal({type:'confirm',title:'Tukar e-mel penjaga?',rows:[['E-mel lama',tukarEmelPreview.old],['E-mel baharu',neu],['Penjaga',tukarEmelPreview.guardians.join(', ')||'—'],['Rekod',tukarEmelPreview.total+' rekod']],note:'Selepas ini penjaga perlu log masuk dengan e-mel baharu.',ok:'Ya, tukar',cancel:'Batal'});
   if(!yes||!token)return;
   const session=token,oldEmail=tukarEmelPreview.old;tukarEmelBusy=true;tukarEmelMsg('');
   upkkModal({type:'loading',title:'Menyimpan…',text:'Mengemas kini e-mel dalam semua rekod. Jangan tutup halaman ini.'});
   const r=await tukarEmelRpc('apply',[session,oldEmail,neu,why,tukarEmelPreview.total]);
   tukarEmelBusy=false;upkkModalClose();
   if(token!==session)return;if(handleExpiredAdmin(r,session))return;
   tukarEmelMsg(r.message||'Status perubahan belum disahkan. Tekan Semak semula.');
   if(r.success)void upkkModal({type:'success',title:'E-mel berjaya ditukar',rows:[['E-mel lama',oldEmail],['E-mel baharu',neu],['Dikemas kini',(r.total||0)+' rekod'],['E-mel pengesahan',r.emailSent?'✓ Dihantar ke e-mel baharu':'✗ Tidak dihantar — maklumkan penjaga sendiri']],note:'Penjaga boleh log masuk dengan e-mel baharu sekarang.'});
   else void upkkModal({type:'error',title:'Tukaran tidak berjaya',text:r.message||'Status perubahan belum disahkan. Tekan Semak semula sebelum cuba lagi.'});
   if(r.success){
     tukarEmelPreview=null;
     ['native-admin-tukaremel-old','native-admin-tukaremel-new','native-admin-tukaremel-reason'].forEach(id=>{const n=$(id);if(n)n.value='';});
     const step2=$('native-admin-tukaremel-step2');if(step2)step2.hidden=true;
     const res=$('native-admin-tukaremel-result');if(res)res.textContent='';
   }
 }
 /* ---------- Program Rujukan 2027 (Ajak Kawan) ---------- */
 let referralBusy=false;
 async function referralRpc(fn,args){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesReferral2027',rpc:fn,args}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     return await response.json();
   }catch(_){return {success:false,message:'Sambungan pentadbir tidak tersedia.'};}
   finally{clearTimeout(timeout);}
 }
 function referralMsg(text){const n=$('native-admin-referral-message');if(n)n.textContent=text||'';}
 function buildReferralSection(){
   const box=el('section');box.id='native-admin-referral';box.style.cssText='margin:24px 0;padding:18px;border:1px solid #dfbd77;border-radius:14px;background:#fffdf6;color:#173b2e';
   const rh=el('h3','Program Rujukan · Ajak Kawan 2027');rh.style.color='#07553e';box.append(rh);
   const rstyle=el('style');rstyle.textContent='#native-admin-referral,#native-admin-referral p,#native-admin-referral label,#native-admin-referral div,#native-admin-referral h4,#native-admin-referral strong{color:#173b2e}#native-admin-referral h3{color:#07553e}#native-admin-referral button{color:#fff}';box.append(rstyle);
   const desc=el('p','1 pelajar baharu yang DILULUSKAN = 1 bulan percuma untuk perujuk. Adik-beradik/anak sendiri tidak dikira (semak nota SEMAK). Bulan percuma untuk seorang anak sahaja. Ganjaran kekal walaupun pelajar berhenti. Admin sahkan setiap rujukan dan tandakan bulan percuma secara manual.');
   desc.style.cssText='font-size:12px;line-height:1.5';box.append(desc);
   const setting=el('div');setting.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0';
   const state=el('strong','—');state.id='native-admin-referral-state';
   const startLabel=el('label','Tarikh mula:');startLabel.style.cssText='font-size:12px';
   const start=el('input',undefined,'form-inp');start.type='date';start.id='native-admin-referral-start';start.style.cssText='max-width:170px';
   startLabel.append(start);
   const dateLabel=el('label','Tarikh tamat:');dateLabel.style.cssText='font-size:12px';
   const date=el('input',undefined,'form-inp');date.type='date';date.id='native-admin-referral-end';date.style.cssText='max-width:170px';
   dateLabel.append(date);
   const toggle=makeButton('—','native-admin-referral-toggle',()=>saveReferralSettings(null));
   const saveDate=makeButton('Simpan Tarikh','native-admin-referral-date',()=>saveReferralSettings(undefined));
   setting.append(state,startLabel,dateLabel,toggle,saveDate);box.append(setting);
   const actions=el('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
   actions.append(makeButton('Muat Senarai Rujukan','native-admin-referral-load',()=>loadReferral()));
   actions.append(makeButton('Jana REFF ID Semua Ibu Bapa','native-admin-referral-generate',generateReferralCodes));
   box.append(actions);
   const msg=el('p','');msg.id='native-admin-referral-message';msg.setAttribute('role','status');msg.style.cssText='font-size:12px;margin:10px 0';box.append(msg);
   const summary=el('div');summary.id='native-admin-referral-summary';box.append(summary);
   const list=el('div');list.id='native-admin-referral-list';box.append(list);
   return box;
 }
 let referralSettings=null;
 function renderReferralState(settings,active){
   referralSettings=settings;
   const st=$('native-admin-referral-state'),btn=$('native-admin-referral-toggle'),date=$('native-admin-referral-end');
   if(st){st.textContent=settings.enabled?(active?'Status: ON (aktif)':'Status: ON (di luar tempoh tarikh)'):'Status: OFF';st.style.color=active?'#07553e':'#9a3412';}
   const start=$('native-admin-referral-start');if(start)start.value=settings.startDate||'';
   if(btn)btn.textContent=settings.enabled?'Tukar ke OFF':'Tukar ke ON';
   if(date)date.value=settings.endDate||'';
 }
 async function saveReferralSettings(mode){
   if(!token||referralBusy||!referralSettings){referralMsg(referralSettings?'':'Tekan "Muat Senarai Rujukan" dahulu.');return;}
   const enabled=mode===null?!referralSettings.enabled:referralSettings.enabled;
   const endDate=$('native-admin-referral-end')?.value||referralSettings.endDate;
   const startDate=$('native-admin-referral-start')?.value||referralSettings.startDate;
   if(mode===null&&!window.confirm(enabled?'Hidupkan Program Rujukan? Medan kod rujukan akan dipaparkan di eDaftar.':'Matikan Program Rujukan? Rujukan baharu tidak lagi diterima. Kredit sedia ada kekal.'))return;
   const session=token;referralBusy=true;referralMsg('Menyimpan tetapan...');
   const r=await upkkWithBusy('Menyimpan tetapan…','Mengemas kini Program Rujukan.',()=>referralRpc('adminSettings',[session,enabled,startDate,endDate]));
   referralBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   if(!r?.success){referralMsg(r?.message||'Tetapan gagal disimpan.');void upkkModal({type:'error',title:'Tetapan tidak disimpan',text:r?.message||'Cuba lagi.'});return;}
   renderReferralState(r.settings,r.active);referralMsg('Tetapan disimpan.');
   void upkkModal({type:'success',title:'Tetapan disimpan',rows:[['Status',r.settings&&r.settings.enabled?'ON':'OFF'],['Tarikh mula',r.settings&&r.settings.startDate||'—'],['Tarikh tamat',r.settings&&r.settings.endDate||'—']]});
 }
 async function generateReferralCodes(){
   if(!token||referralBusy)return;
   if(!window.confirm('Jana REFF ID untuk semua ibu bapa yang mempunyai anak APPROVED 2027? Kod sedia ada tidak berubah.'))return;
   const session=token;referralBusy=true;referralMsg('Menjana REFF ID...');
   const r=await upkkWithBusy('Menjana REFF ID…','Menyemak ibu bapa APPROVED 2027 yang belum ada kod.',()=>referralRpc('adminGenerate',[session]));
   referralBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   referralMsg(r?.success?('Selesai. Kod baharu: '+r.created+' · Jumlah ibu bapa berkod: '+r.total):(r?.message||'Gagal menjana kod.'));
   void upkkModal(r?.success?{type:'success',title:'REFF ID dijana',rows:[['Kod baharu',String(r.created)],['Jumlah ibu bapa berkod',String(r.total)]]}:{type:'error',title:'Gagal menjana kod',text:r?.message||'Cuba lagi.'});
   if(r?.success)loadReferral();
 }
 async function loadReferral(){
   if(!token||referralBusy)return;
   const session=token;referralBusy=true;referralMsg('Memuatkan...');
   const r=await upkkWithBusy('Memuatkan rujukan…','Membaca REFF ID dan rekod rujukan.',()=>referralRpc('adminGet',[session]));
   referralBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   if(!r?.success){referralMsg(r?.message||'Senarai rujukan tidak dapat dimuatkan.');return;}
   renderReferralState(r.settings,r.active);
   referralMsg('REFF ID dikeluarkan: '+r.codesIssued+' · Rekod rujukan: '+r.items.length);
   const summary=$('native-admin-referral-summary');summary.replaceChildren();
   if(r.summary.length){
     summary.append(el('h4','Baki bulan percuma mengikut perujuk'));
     for(const s of r.summary){
       const line=el('p',(s.nama||s.email)+' · '+(s.code||'-')+' · Layak '+s.layak+' · Diguna '+s.diguna+' · Baki '+s.baki+(s.pending?' · Menunggu '+s.pending:''));
       line.style.cssText='font-size:12px;margin:4px 0';summary.append(line);
     }
   }
   const list=$('native-admin-referral-list');list.replaceChildren();
   if(!r.items.length){list.append(el('p','Belum ada rujukan.'));return;}
   for(const it of r.items){
     const card=el('div');card.style.cssText='border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin:8px 0;font-size:12px;line-height:1.6;background:#fff;color:#173b2e';
     card.append(el('strong',it.refId+' · '+it.status));
     card.append(el('div','Perujuk: '+(it.referrerName||it.referrerEmail||'-')+' ('+it.code+')'));
     card.append(el('div','Pelajar baharu: '+(it.studentName||'-')+' · Status daftar: '+it.nativeStatus));
     card.append(el('div','Tarikh: '+it.createdAt+(it.usedMonth?' · Bulan percuma: '+it.usedMonth:'')));
     if(it.note){const n=el('div','Nota: '+it.note);if(/^SEMAK/.test(it.note))n.style.cssText='color:#9a3412;font-weight:700';card.append(n);}
     if(it.decidedBy)card.append(el('div','Oleh: '+it.decidedBy+' · '+it.decidedAt));
     const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
     const act=(label,action)=>{const b=el('button',label,'btn btn-green');b.type='button';b.style.cssText='padding:6px 12px;font-size:12px';b.onclick=()=>decideReferral(it,action);row.append(b);};
     if(it.status==='PENDING'){act('Sahkan LAYAK','LAYAK');act('Batal','BATAL');}
     if(it.status==='LAYAK'){act('Guna Bulan Percuma','DIGUNA');act('Batal','BATAL');}
     if(row.childElementCount)card.append(row);
     list.append(card);
   }
 }
 async function decideReferral(it,action){
   if(!token||referralBusy)return;
   let value='';
   if(action==='DIGUNA'){
     value=String(window.prompt('Bulan yang dijadikan PERCUMA untuk '+(it.referrerName||it.referrerEmail)+' (format YYYY-MM, cth. 2027-02):','')||'').trim();
     if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)){if(value)referralMsg('Format bulan tidak sah.');return;}
     const child=String(window.prompt('Nama anak yang menerima bulan percuma (seorang anak sahaja):','')||'').trim();
     if(!child)return;
     value=value+'|'+child;
   }else if(action==='BATAL'){
     value=String(window.prompt('Sebab batal:','')||'').trim();if(!value)return;
   }else if(!window.confirm('Sahkan '+it.refId+' sebagai LAYAK (1 bulan percuma untuk perujuk)?'))return;
   const session=token;referralBusy=true;referralMsg('Menyimpan...');
   const r=await upkkWithBusy('Menyimpan…','Mengemas kini status rujukan.',()=>referralRpc('adminDecide',[session,it.refId,action,value,it.status]));
   referralBusy=false;
   if(token!==session||handleExpiredAdmin(r,session))return;
   if(!r?.success){referralMsg(r?.message||'Gagal disimpan.');void upkkModal({type:'error',title:'Tidak disimpan',text:r?.message||'Cuba lagi.'});return;}
   referralMsg(it.refId+' dikemas kini.');void upkkModal({type:'success',title:'Rujukan dikemas kini',rows:[['REFF',it.refId],['Status baharu',action]]});loadReferral();
 }
 function buildNativeDashboard(container){
   const controls=el('div');controls.style.cssText='display:grid;gap:10px;margin:14px 0';
   const search=el('input',undefined,'form-inp');search.type='search';search.placeholder='Cari murid / penjaga / ID permohonan';
   search.setAttribute('aria-label','Cari permohonan Native 2027');
   search.addEventListener('input',()=>{query=search.value.trim().toLocaleLowerCase('ms-MY');fillList();});
   const select=el('select',undefined,'form-inp');select.setAttribute('aria-label','Tapis status permohonan');
   [['ALL','Semua status'],['PENDING 2027','Menunggu Semakan'],
     ['APPROVED 2027','Diluluskan'],['REJECTED 2027','Ditolak'],['TARIK DIRI 2027','Tarik Diri']].forEach(([value,label])=>{
       const option=el('option',label);option.value=value;select.append(option);
     });
   select.addEventListener('change',()=>{filter=select.value;fillList();});
   controls.append(search,select);container.append(controls);
   container.append(makeButton('Muat Semula Permohonan','native-admin-refresh',()=>upkkWithBusy('Memuatkan permohonan…','Membaca senarai Native 2027.',()=>refresh())));
   container.append(makeButton('Log Keluar Admin','native-admin-logout',logout));
   const result=el('p');result.id='native-admin-results';result.style.cssText='margin:14px 0 8px;font-size:12px';container.append(result);
   const listing=el('div');listing.id='native-admin-list';container.append(listing);

   const monthly=el('section');monthly.id='native-admin-monthly';monthly.style.cssText='margin:24px 0;padding:18px;border:1px solid #d5e5d4;border-radius:14px';
   monthly.append(el('h3','Bayaran Bulanan · Native eBayar 2027'));
   const desc=el('p','Bukti yang menunggu pengesahan Admin. Kelulusan menetapkan SELESAI dan APPROVED_BY untuk proses resit AutoCrat.');
   desc.style.cssText='font-size:12px;line-height:1.5';monthly.append(desc);
   const count=el('p','—');count.id='native-admin-monthly-count';count.style.cssText='font-size:20px;font-weight:700;color:#07553e';
   monthly.append(count);
   monthly.append(makeButton('Muat Semula Bayaran Bulanan','native-admin-monthly-refresh',()=>upkkWithBusy('Memuatkan bayaran…','Membaca bukti bayaran yang menunggu.',()=>refreshMonthly())));
   const message=el('p','');message.id='native-admin-monthly-message';message.setAttribute('role','status');
   message.style.cssText='font-size:12px;margin:10px 0';monthly.append(message);
   const list=el('div');list.id='native-admin-monthly-list';monthly.append(list);
   container.append(monthly);
   container.append(buildReferralSection());
   container.append(buildTukarEmelSection());
   container.append(buildWaBlastSection());
 }
 async function refresh(skipMonthly=false){
   if(busy||!token)return;const session=token;setBusy(true);status('Memuatkan permohonan...');
   void refreshDashboard2027();
   const r=await rpc('listAdminV2',[session]);
   if(token!==session)return;
   setBusy(false);
   if(handleExpiredAdmin(r,session))return;
   if(!r.success){status(r.message||'Gagal memuatkan data.');return;}
   items=Array.isArray(r.items)?r.items:[];itemsReady=true;fillList();status('Senarai Native 2027 dikemas kini.');
   if(skipMonthly!==true)await refreshMonthly();
 }
 async function withdrawStudent(item,action){
   if(busy||!token)return;
   if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(item.applicationId||'')){status('Application ID tidak sah.');return;}
   let reason='';
   if(action==='WITHDRAW'){
     reason=String(window.prompt('Sebab tarik diri '+(item.murid||'')+' (3–200 aksara), cth. "Dapat kelas 1-to-1":','')||'').trim();
     if(reason.length<3)return;
     if(!window.confirm('Tandakan '+(item.murid||'murid')+' sebagai TARIK DIRI 2027?\n\nKesan: ibu bapa tidak boleh log masuk sesi 2027, tiada bayaran bulanan dan tiada jemputan WhatsApp. Boleh dibatalkan semula.'))return;
   }else if(!window.confirm('Pulihkan '+(item.murid||'murid')+' kepada APPROVED 2027?'))return;
   const session=token;setBusy(true);status('Menyimpan...');
   let r;
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
   upkkBusyStart(action==='WITHDRAW'?'Menanda tarik diri…':'Memulihkan murid…','Jangan tutup halaman ini.');
   try{
     const response=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesWithdraw2027',rpc:'adminSet',args:[session,item.applicationId,action,reason]}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
     if(!response.ok)throw new Error('x');
     r=await response.json();
   }catch(_){r={success:false,message:'Sambungan pentadbir tidak tersedia.'};}
   finally{clearTimeout(timeout);upkkBusyEnd();}
   if(token!==session)return;
   setBusy(false);if(handleExpiredAdmin(r,session))return;
   status(r.message||'Tindakan belum disahkan.');
   void upkkModal(r.success?{type:'success',title:action==='WITHDRAW'?'Ditanda TARIK DIRI':'Dipulihkan',rows:[['Murid',item.murid||'—']]}:{type:'error',title:'Tindakan belum disahkan',text:r.message||'Cuba lagi.'});
   if(r.success)refresh();
 }
 async function decide(item,decision){
   if(busy||!token)return;
   if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(item.applicationId||'')){status('Application ID tidak sah.');return;}
   const amount=decision==='APPROVE'?(item.pilihanBayaran==='FULL'?100:50):0;
   const reason=decision==='REJECT'?window.prompt('Masukkan sebab penolakan (5–250 aksara):',''):'';
   if(decision==='REJECT'&&(!reason||reason.trim().length<5))return;
   if(!window.confirm(decision==='APPROVE'?'Sahkan bukti bayaran RM'+amount+' bagi murid '+(item.murid||'')+'?':'Tolak permohonan murid '+(item.murid||'')+'?'))return;
   const session=token;setBusy(true);status('Menyimpan keputusan...');
   const r=await upkkWithBusy(decision==='APPROVE'?'Meluluskan permohonan…':'Menolak permohonan…','Jangan tutup halaman ini.',()=>rpc('decideAdminV2Application',[session,item.applicationId,decision,amount,reason,item.version]));
   if(token!==session)return;
   setBusy(false);if(handleExpiredAdmin(r,session))return;
   status(r.message||'Keputusan belum disahkan.');
   void upkkModal(r.success?{type:'success',title:decision==='APPROVE'?'Permohonan diluluskan':'Permohonan ditolak',rows:[['Murid',item.murid||'—']]}:{type:'error',title:'Keputusan belum disahkan',text:r.message||'Cuba lagi.'});
   if(r.success)refresh();
 }
 const ADM_SESS_KEY='upkk:admin:sess:v1',ADM_SESS_MAX=30*60*1000;let admSessTimer=null;
 function clearAdminSession(){try{sessionStorage.removeItem(ADM_SESS_KEY);}catch(_){}if(admSessTimer){clearTimeout(admSessTimer);admSessTimer=null;}}
 function readAdminSession(){
   try{
     const v=JSON.parse(sessionStorage.getItem(ADM_SESS_KEY)||'null');
     if(!v||!/^[0-9a-f-]{72}$/i.test(v.t||'')||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.e||'')||!Number.isFinite(v.at)||Date.now()-v.at>=ADM_SESS_MAX||v.at>Date.now()+60000){clearAdminSession();return null;}
     return v;
   }catch(_){clearAdminSession();return null;}
 }
 function saveAdminSession(name){
   try{
     const prev=readAdminSession();
     const at=prev&&prev.t===token?prev.at:Date.now();
     sessionStorage.setItem(ADM_SESS_KEY,JSON.stringify({t:token,e:email,n:String(name||'Admin').slice(0,80),at}));
     scheduleAdminExpiry(at);
   }catch(_){}
 }
 function scheduleAdminExpiry(at){
   if(admSessTimer)clearTimeout(admSessTimer);
   const left=Math.max(0,at+ADM_SESS_MAX-Date.now()),session=token;
   admSessTimer=setTimeout(()=>{admSessTimer=null;if(token===session){clearAdminSession();handleExpiredAdmin({success:false,message:'Sesi Admin tamat.'},session);}},left);
 }
 async function enterAdminSession(result,verifiedEmail){
   if(!result||!result.success||typeof result.token!=='string'||!/^[0-9a-f-]{72}$/i.test(result.token)||!verifiedEmail){
     status('Sesi Admin tidak dapat disahkan.');return;
   }
   token=result.token;email=verifiedEmail;ticket='';
   saveAdminSession(result.name);
   try{localStorage.removeItem('upkk_session');}catch(_){}
   if(typeof S!=='undefined')S.user={success:true,role:'admin',nama:result.name||'Admin',email};
   $('page-admin')?.classList.add('native-otp-premium');
   switchView('dashboard');
   await loadLegacy2026();
 }
 function googleFallback(message){
   status(message||'Log masuk Google belum berjaya. Cuba sekali lagi (pastikan pop-up dibenarkan).');
 }
 function loadAdminGis(){
   if(window.google?.accounts?.oauth2?.initCodeClient)return Promise.resolve();
   return new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     const fail=()=>{
       clearTimeout(timeout);
       script.remove();
       reject(new Error('Google Identity Services tidak tersedia.'));
     };
     const timeout=setTimeout(fail,15000);
     script.src='https://accounts.google.com/gsi/client';
     script.async=true;
     script.onerror=fail;
     script.onload=()=>{
       if(!window.google?.accounts?.oauth2?.initCodeClient){fail();return;}
       clearTimeout(timeout);
       resolve();
     };
     document.head.append(script);
   });
 }
 async function prepareAdminGoogle(retry=false){
   const button=$('native-admin-google');
   if(!googleEnabled||!button||$('native-admin-otp').hidden||busy||token||preparingGoogle)return;
   preparingGoogle=true;
   googlePending=null;
   button.disabled=true;
   if(retry)status('Menyiapkan sesi pengesahan Google...');
   try{
     await loadAdminGis();
     const verifier=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
     const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
     const challenge=btoa(String.fromCharCode(...digest)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
     const requestedAt=Date.now();
     const reply=await rpc('beginAdminGooglePopupV24',[challenge]);
     if($('native-admin-otp').hidden||token)return;
     if(!reply?.success||!/^upkk-admin-v23-[a-f0-9]{64}$/.test(reply.state||'')||
        !/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(reply.clientId||'')||
        !Number.isInteger(reply.expiresIn)||reply.expiresIn<30||reply.expiresIn>300){
       googleFallback(reply?.message);return;
     }
     googlePending={state:reply.state,clientId:reply.clientId,verifier,expiresAt:requestedAt+reply.expiresIn*1000-15000};
     if(retry)status('Sesi Google tersedia. Tekan Teruskan dengan Google.');
   }catch(_){
     if(!$('native-admin-otp').hidden&&!token)googleFallback();
   }finally{
     preparingGoogle=false;
     button.disabled=busy;
   }
 }
 function cancelAdminGoogle(attempt,message){
   if(googleAttempt!==attempt)return;
   googleAttempt=null;
   setBusy(false);
   googleFallback(message);
   void prepareAdminGoogle();
 }
 async function exchangeAdminGooglePopup(attempt,response){
   if(googleAttempt!==attempt)return;
   if(response?.error||typeof response?.code!=='string'){
     cancelAdminGoogle(attempt,'Pengesahan Google dibatalkan. Sila cuba lagi.');return;
   }
   if(Date.now()>=attempt.expiresAt){
     cancelAdminGoogle(attempt,'Sesi pengesahan Google tamat. Sila cuba lagi.');return;
   }
   googleAttempt=null;
   status('Mengesahkan akaun Admin...');
   const reply=await rpc('exchangeAdminGooglePopupV24',[attempt.state,attempt.verifier,response.code]);
   setBusy(false);
   if(!reply?.success||typeof reply.email!=='string'||!reply.email){
     googleFallback(reply?.message);
     void prepareAdminGoogle();
     return;
   }
   await enterAdminSession(reply,reply.email);
 }
 function beginAdminGoogle(){
   if(busy||token||!googleEnabled||preparingGoogle)return;
   if(!googlePending||Date.now()>=googlePending.expiresAt){
     void prepareAdminGoogle(true);return;
   }
   const attempt=googlePending;
   googlePending=null;
   googleAttempt=attempt;
   setBusy(true);
   status('Membuka pengesahan Google...');
   try{
     const client=window.google.accounts.oauth2.initCodeClient({
       client_id:attempt.clientId,scope:'openid email',include_granted_scopes:false,ux_mode:'popup',
       callback:response=>{void exchangeAdminGooglePopup(attempt,response);},
       error_callback:error=>cancelAdminGoogle(attempt,error?.type==='popup_failed_to_open'
         ?'Pelayar menyekat tetingkap Google. Benarkan pop-up dan cuba semula.'
         :'Pengesahan Google dibatalkan. Sila cuba lagi.')
     });
     client.requestCode();
   }catch(_){cancelAdminGoogle(attempt);}
 }
 // Complete V23.1 redirect attempts that were already open during the release.
 async function finishAdminGoogle(){
   let pending=null;
   try{
     const raw=sessionStorage.getItem(googleRequestKey);
     sessionStorage.removeItem(googleRequestKey);
     pending=JSON.parse(raw);
   }catch(_){}
   if(!pending||!Number.isFinite(pending.expiresAt)||Date.now()>=pending.expiresAt){
     googleFallback('Sesi pengesahan Google tamat. Sila log masuk semula.');return;
   }
   setBusy(true);
   status('Mengesahkan akaun Admin...');
   const reply=await rpc('finishAdminGoogleV23',[pending.state,pending.verifier]);
   setBusy(false);
   if(!reply||!reply.success||typeof reply.email!=='string'||!reply.email){
     googleFallback(reply?.message);return;
   }
   await enterAdminSession(reply,reply.email);
 }
 async function logout(){
   if(busy)return;
   if(token){
     const session=token;setBusy(true);
     const result=await rpc('logoutAdminV2',[session]);
     if(token!==session)return;
     setBusy(false);
     if(handleExpiredAdmin(result,session))return;
     if(!result||!result.success){
       const message='Log keluar belum dapat disahkan. Cuba lagi.';
       if(typeof window.toast==='function')window.toast(message);else window.alert(message);
       return;
     }
   }
   clearAdminSession();
   try{sessionStorage.removeItem(googleRequestKey);}catch(_){}
   switchView('parent');
   if(typeof window.doLogout==='function')window.doLogout();
 }
 document.addEventListener('DOMContentLoaded',()=>{
   const pane=$('lcp-login');if(!pane)return;
   const legacy=el('div');legacy.id='native-admin-legacy';
   while(pane.firstChild)legacy.append(pane.firstChild);
   pane.append(legacy);
   const toggler=makeButton('Log Masuk Admin','native-admin-switch',()=>switchView('otp'));
   toggler.style.cssText='margin-top:12px;background:#f4ecd2;color:#07553e;width:100%';
   pane.append(toggler);
   const panel=el('div');panel.id='native-admin-panel';panel.hidden=true;
   const otp=el('div');otp.id='native-admin-otp';
   otp.append(el('h3','Log Masuk Admin'));
   if(googleEnabled){
     const googleBtn=makeButton('Log masuk dengan Google','native-admin-google',beginAdminGoogle);
     googleBtn.classList.add('upkk-google-signin');
     const googleMark=document.createElementNS('http://www.w3.org/2000/svg','svg');
     googleMark.setAttribute('viewBox','0 0 48 48');
     googleMark.setAttribute('width','23');googleMark.setAttribute('height','23');
     googleMark.setAttribute('aria-hidden','true');
     googleMark.innerHTML='<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.76 7.18l7.73 6C44.42 38.03 46.98 31.86 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.2C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>';
     googleBtn.prepend(googleMark);
     otp.append(googleBtn);
   }
   // 29 Dis 2026: OTP e-mel & kata laluan Admin ditutup. Google sahaja. Medan e-mel tersorok dikekalkan untuk prefill.
   const otpFields=el('div');otpFields.id='native-admin-otp-fields';otpFields.hidden=true;
   otpFields.append(makeField('E-mel Admin','email','native-admin-email'));
   otp.append(otpFields);
   otp.append(Object.assign(el('p','Admin log masuk dengan akaun Google berdaftar sahaja.'),{className:'upkk-admin-note'}));
   otp.append(makeButton('Kembali ke Log Masuk Ibu Bapa','native-admin-parent',logout));
   const dashboard=el('div');dashboard.id='native-admin-dashboard';dashboard.hidden=true;
   buildNativeDashboard(dashboard);
   // The 2027 records and monthly payments are inserted into the ORIGINAL premium dashboard body.
   const adminBody=$('admin-tab-dashboard')?.querySelector('.adm-body');
   if(!adminBody)throw new Error('Original Admin premium dashboard not found');
   adminBody.append(dashboard);
   const readonly=el('p','Sesi 2026: ringkasan melalui sesi Admin (read-only). Fungsi Legacy yang belum mempunyai kawalan token tidak dibuka.');
   readonly.id='native-admin-legacy-readonly';readonly.style.cssText='font-size:12px;margin:12px 0;color:#58705e';
   adminBody.prepend(readonly);
   createNavigation();
   const pickerBar=$('page-admin')?.querySelector('.adm-tab-bar');
   if(!pickerBar)throw new Error('Original Admin tabs not found');
   const picker=el('select');picker.id='native-admin-session-select';
   picker.className='adm-sel';picker.setAttribute('aria-label','Pilih sesi Admin');
   for(const year of ['2026','2027']){const option=el('option','Sesi '+year);option.value=year;picker.append(option);}
   picker.value='2026';picker.addEventListener('change',()=>showSession(picker.value));
   // Keep the selector outside the legacy tab flex column (which causes a giant white block).
   const sessionDock=el('div');sessionDock.id='native-admin-session-dock';
   sessionDock.style.cssText='display:flex;align-items:center;width:100%;max-width:210px;padding:0;box-sizing:border-box;';
   picker.style.cssText='display:block;flex:none!important;width:100%;height:44px;min-height:44px;max-height:44px;padding:8px 12px;box-sizing:border-box;background:#fffaf0;color:#174737;border:1px solid #dfbd77;border-radius:12px;font:600 12px Poppins,sans-serif;';
   sessionDock.append(picker);
   // Togol sesi 2026 | 2027 di atas menu (bawah 'Selamat datang', atas 'Dashboard Utama').
   picker.style.setProperty('display','none','important');picker.setAttribute('aria-hidden','true');picker.tabIndex=-1;
   const tog=el('div');tog.className='upkk-ses-tog';tog.setAttribute('role','group');tog.setAttribute('aria-label','Pilih sesi Admin');
   for(const year of ['2026','2027']){
     const b=el('button','Sesi '+year);b.type='button';b.dataset.sesi=year;
     b.addEventListener('click',()=>{if(activeYear!==year)showSession(year);});
     tog.append(b);
   }
   sessionDock.append(tog);sessionDock.classList.add('in-bar');
   if(!$('upkk-ses-tog-style')){
     const st=el('style');st.id='upkk-ses-tog-style';
     st.textContent=`#page-admin #native-admin-session-dock.in-bar{position:static!important;display:flex!important;left:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:0 0 10px!important;padding:0!important;flex:none!important;z-index:auto!important}
#page-admin .upkk-ses-tog{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:100%;padding:4px;border-radius:14px;background:rgba(255,255,255,.10);border:1px solid rgba(233,188,89,.55);box-shadow:inset 0 2px 6px rgba(0,0,0,.25)}
#page-admin .upkk-ses-tog button{border:0;cursor:pointer;border-radius:10px;padding:9px 6px;font-weight:800;font-size:13px;letter-spacing:.02em;color:#f6dc97;background:transparent;transition:transform .12s,background .2s,color .2s}
#page-admin .upkk-ses-tog button:hover{background:rgba(255,255,255,.08)}
#page-admin .upkk-ses-tog button.active{color:#12352a;background:linear-gradient(180deg,#ffeab0,#e9bc59);box-shadow:0 3px 0 #a9791f,0 6px 12px -6px rgba(0,0,0,.5)}
#page-admin .upkk-ses-tog button:active{transform:translateY(2px)}
@media(min-width:1100px){#page-admin .adm-tab-bar{bottom:92px!important}}
#page-admin #native-admin-session-dock.in-hdr{position:relative!important;z-index:1!important;display:flex!important;left:auto!important;bottom:auto!important;width:100%!important;max-width:250px!important;margin:12px 0 0!important;padding:0!important}
#page-admin #native-admin-session-dock.in-hdr .upkk-ses-tog button{padding:7px 6px;font-size:12.5px}
#page-admin #upkk-hdr-row{position:relative;z-index:1;display:flex;align-items:center;gap:8px;margin-top:12px}
#page-admin #upkk-hdr-row #native-admin-session-dock.in-hdr{margin:0!important;flex:1 1 auto!important;max-width:240px!important}
#page-admin #upkk-menu-btn{flex:0 0 auto;display:flex;align-items:center;gap:7px;max-width:48%;height:44px;padding:0 14px;border-radius:14px;border:1px solid rgba(233,188,89,.55);background:linear-gradient(180deg,#ffeab0,#e9bc59);color:#12352a;font-weight:800;font-size:13px;box-shadow:0 3px 0 #a9791f;cursor:pointer}
#page-admin #upkk-menu-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #a9791f}
#page-admin #upkk-menu-btn .upkk-burger{font-size:18px;line-height:1}
#page-admin #upkk-menu-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#page-admin.upkk-burger-mode .adm-tab-bar{display:none!important}
#page-admin #upkk-drawer-ov{position:fixed;inset:0;z-index:9990;background:rgba(5,20,15,.45);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .25s}
#page-admin #upkk-drawer-ov.open{opacity:1;pointer-events:auto}
#page-admin #upkk-drawer{position:fixed;top:0;left:0;bottom:0;z-index:9991;width:min(86vw,320px);display:flex;flex-direction:column;background:linear-gradient(180deg,#123a6b,#0d2a4d);box-shadow:12px 0 40px rgba(0,0,0,.35);transform:translateX(-105%);transition:transform .28s cubic-bezier(.2,.8,.2,1);border-radius:0 22px 22px 0;padding-bottom:env(safe-area-inset-bottom)}
#page-admin #upkk-drawer.open{transform:none}
#page-admin #upkk-drawer .upkk-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(18px + env(safe-area-inset-top)) 16px 14px;border-bottom:1px solid rgba(233,188,89,.3)}
#page-admin #upkk-drawer .upkk-drawer-head b{display:block;color:#ffe2a2;font-size:17px}
#page-admin #upkk-drawer .upkk-drawer-head small{color:#c9d6e8;font-size:11px}
#page-admin #upkk-drawer .upkk-drawer-x{width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
#page-admin #upkk-drawer .upkk-drawer-body{flex:1;overflow-y:auto;padding:12px 10px 20px;-webkit-overflow-scrolling:touch}
#page-admin #upkk-drawer #native-admin-menu{flex-direction:column!important;overflow:visible!important;gap:4px!important;width:100%!important}
#page-admin #upkk-drawer .upkk-admin-menu-btn{width:100%!important;white-space:normal!important;background:transparent;font-size:14px!important;padding:12px 14px!important;color:#f1f6ec}
#page-admin #upkk-drawer .upkk-admin-menu-btn.active{color:#174737;background:linear-gradient(110deg,#ffe9ae,#d2a658)}
@media (prefers-reduced-motion:reduce){#page-admin #upkk-drawer,#page-admin #upkk-drawer-ov{transition:none}}`;
     document.head.append(st);
   }
   // Desktop: atas sidebar. Telefon/tablet: dalam header (bawah "Admin UPKK") supaya menu mendatar tidak terhimpit.
   const hdr=$('page-admin')?.querySelector('.adm-hdr');
   const mq=window.matchMedia('(max-width:1099px)');
   // Telefon/iPad: menu hamburger (☰) — laci dari kiri; nav asal dipindah (handler kekal), bar mendatar disorok.
   const navEl=$('native-admin-menu');
   const hdrRow=el('div');hdrRow.id='upkk-hdr-row';
   const menuBtn=el('button');menuBtn.type='button';menuBtn.id='upkk-menu-btn';menuBtn.setAttribute('aria-label','Buka menu Admin');menuBtn.setAttribute('aria-expanded','false');
   menuBtn.append(el('span','☰','upkk-burger'),Object.assign(el('span','Menu'),{id:'upkk-menu-label'}));
   const drawerOv=el('div');drawerOv.id='upkk-drawer-ov';
   const drawer=el('aside');drawer.id='upkk-drawer';drawer.setAttribute('aria-label','Menu Admin');drawer.setAttribute('aria-hidden','true');
   const dHead=el('div');dHead.className='upkk-drawer-head';
   const dTitle=el('div');dTitle.append(el('b','Menu Admin'),el('small','Kafa & UPKK Syafie Legacy'));
   const dClose=el('button','✕');dClose.type='button';dClose.className='upkk-drawer-x';dClose.setAttribute('aria-label','Tutup menu');
   dHead.append(dTitle,dClose);
   const dBody=el('div');dBody.className='upkk-drawer-body';
   drawer.append(dHead,dBody);
   $('page-admin').append(drawerOv,drawer);
   const openDrawer=()=>{drawer.classList.add('open');drawerOv.classList.add('open');drawer.setAttribute('aria-hidden','false');menuBtn.setAttribute('aria-expanded','true');document.documentElement.style.overflow='hidden';setTimeout(()=>dBody.querySelector('button.active,button')?.focus(),260);};
   const closeDrawer=()=>{if(!drawer.classList.contains('open'))return;drawer.classList.remove('open');drawerOv.classList.remove('open');drawer.setAttribute('aria-hidden','true');menuBtn.setAttribute('aria-expanded','false');document.documentElement.style.overflow='';};
   menuBtn.onclick=openDrawer;dClose.onclick=closeDrawer;drawerOv.onclick=closeDrawer;
   document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer();});
   dBody.addEventListener('click',e=>{if(e.target.closest('button[data-admin-menu]'))setTimeout(closeDrawer,120);});
   window.__upkkMenuLabel=key=>{const it=navItems.find(([k])=>k===key);const lb=$('upkk-menu-label');if(lb)lb.textContent=it?it[1].replace(/^\W+\s*/,''):'Menu';};
   const placeDock=()=>{
     const mobile=mq.matches&&!!hdr;
     sessionDock.classList.toggle('in-bar',!mobile);sessionDock.classList.toggle('in-hdr',mobile);
     $('page-admin').classList.toggle('upkk-burger-mode',mobile);
     if(mobile){
       if(hdrRow.parentNode!==hdr)hdr.append(hdrRow);
       if(sessionDock.parentNode!==hdrRow)hdrRow.append(sessionDock);
       if(menuBtn.parentNode!==hdrRow)hdrRow.append(menuBtn);
       if(navEl&&navEl.parentNode!==dBody)dBody.append(navEl);
     }else{
       closeDrawer();
       if(navEl&&navEl.parentNode!==pickerBar)pickerBar.prepend(navEl);
       if(sessionDock.parentNode!==pickerBar||pickerBar.firstChild!==sessionDock)pickerBar.prepend(sessionDock);
       if(hdrRow.parentNode)hdrRow.remove();
     }
   };
   placeDock();
   try{mq.addEventListener('change',placeDock);}catch(_){try{mq.addListener(placeDock);}catch(__){}}
   // Native OTP backend does not authorise the old Legacy-specific tools.
   for(const name of ['murid','senarai','sync']){
     const tab=$('admin-tabBtn-'+name);
     if(tab){tab.hidden=true;tab.style.display='none';}
   }
   // Keep legacy action shortcuts locked: they still call unauthorised Legacy APIs.
   const actionPanel=$('adm-action-panel');
   if(actionPanel){actionPanel.hidden=true;actionPanel.style.display='none';}
   const oldRefresh=$('btn-adm-refresh');
   if(oldRefresh)oldRefresh.addEventListener('click',event=>{
     if(!token)return;
     event.preventDefault();event.stopImmediatePropagation();
     if(activeYear==='2027')void refreshDashboard2027();
     else loadLegacy2026();
   },true);
   const oldLogout=$('page-admin')?.querySelector('.adm-hdr .btn-out');
   if(oldLogout)oldLogout.addEventListener('click',event=>{
     if(!token)return;
     event.preventDefault();event.stopImmediatePropagation();logout();
   },true);
   const chartButtons=$('adm-bulan-grid');
   if(chartButtons)chartButtons.addEventListener('click',event=>{
     if(!token)return;
     if(event.target.closest('button')){event.preventDefault();event.stopPropagation();}
   },true);
   const actions=$('adm-action-panel');
   if(actions){actions.hidden=true;actions.style.display='none';}
   const message=el('p');message.id='native-admin-message';message.setAttribute('role','status');message.style.margin='12px 0';
   panel.append(otp,message);pane.append(panel);switchView('parent');
   const url=new URL(location.href);
   if(url.searchParams.get('admin')==='1'){
     if(typeof window.showPage==='function')window.showPage('page-login');
     switchView('otp');
     if(googleEnabled&&url.searchParams.get('google_admin_return')==='1'){
       url.searchParams.delete('google_admin_return');
       history.replaceState(history.state,'',url.href);
       void finishAdminGoogle();
     }
   }else{
     // Pulihkan sesi Admin selepas refresh (tab yang sama sahaja, maksimum 30 minit dari log masuk).
     const saved=readAdminSession();
     if(saved)setTimeout(async()=>{
       if(token)return;
       // Sahkan token dengan pelayan dahulu (semakan ringan, tiada data dibaca/ditulis).
       const r=await tukarEmelRpc('preview',[saved.t,'-']);
       if(token)return;
       if(!r||!/E-mel lama tidak sah/i.test(String(r.message||''))){clearAdminSession();return;}
       void enterAdminSession({success:true,token:saved.t,name:saved.n},saved.e);
     },300);
   }
 });
})();
