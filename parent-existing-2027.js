/* UPKK SL V2 — add approved 2027 children to the original Parent dashboard.
 * Same email + 6-digit phone login. No OTP. POST only, no workbook writes.
 * Server verifies identity and only returns APPROVED Native children.
 */
(function(){
'use strict';
const cfg=window.UPKK_PARENT_EXISTING_CONFIG||{};
const enabled=cfg.enabled===true&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(cfg.endpoint||'');
const $=id=>document.getElementById(id);
const el=(tag,value)=>{const node=document.createElement(tag);if(value!==undefined)node.textContent=String(value);return node;};
let requestId=0, children=[], nativeOnly=false, activeIndex=0, tunggakan2026=null, receipts2027=[];
const monthStatusKnown=new Map(); // status bulan yang disahkan pelayan dalam sesi halaman ini (memori sahaja)
let activeLookup=null, checkStatus='reauth', promptOpen=false;
const normalEmail=value=>String(value||'').trim().toLowerCase();

/* Session selector eligibility is a UI hint, NEVER an access token.
 * It is derived only from the PIN-verified Native 2027 response, bound to
 * the already-existing tab-scoped Legacy Parent session and child index.
 * Neither credentials nor Native child records are persisted here.
 */
const studentKey=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
function eligibleLegacyIndices(nativeRows){
 const legacy=typeof S==='undefined'?[]:S.user?.anak;
 if(!Array.isArray(legacy)||!Array.isArray(nativeRows))return [];
 const nativeKeys=nativeRows.map(child=>studentKey(child?.studentName)).filter(Boolean);
 const legacyKeys=legacy.map(child=>studentKey(child?.namaMurid));
 return legacyKeys.reduce((out,key,i)=>{
  if(key&&legacyKeys.filter(x=>x===key).length===1&&nativeKeys.filter(x=>x===key).length===1)out.push(i);
  return out;
 },[]);
}
function nativeOtherChildEligible(nativeRows){
 const legacy=typeof S==='undefined'?[]:S.user?.anak;
 if(!Array.isArray(legacy)||!Array.isArray(nativeRows))return false;
 const keys=legacy.map(child=>studentKey(child?.namaMurid)).filter(Boolean);
 return nativeRows.some(child=>{
  const key=studentKey(child?.studentName);
  return !!key&&!keys.includes(key);
 });
}
function savedOtherChildEligible(){
 try{
  const user=typeof S==='undefined'?null:S.user;
  const saved=JSON.parse(sessionStorage.getItem('upkk_session')||'null');
  return !!user&&user.role==='parent'&&!!saved&&saved.user?.role==='parent'&&
   normalEmail(saved.user.email)===normalEmail(user.email)&&
   Number.isFinite(saved.expiresAt)&&saved.expiresAt>Date.now()&&
   saved.native2027OtherChildEligible===true;
 }catch(_){return false;}
}
function otherChildEligible(){
 return children.length?nativeOtherChildEligible(children):savedOtherChildEligible();
}
function savedEligibleIndices(){
 try{
  const user=typeof S==='undefined'?null:S.user;
  const saved=JSON.parse(sessionStorage.getItem('upkk_session')||'null');
  if(!user||user.role!=='parent'||!Array.isArray(user.anak)||!saved||saved.user?.role!=='parent'||
     normalEmail(saved.user.email)!==normalEmail(user.email)||
     !Number.isFinite(saved.expiresAt)||saved.expiresAt<=Date.now())return [];
  return Array.isArray(saved.native2027EligibleChildIndices)
   ?saved.native2027EligibleChildIndices.filter(i=>Number.isInteger(i)&&i>=0&&i<user.anak.length):[];
 }catch(_){return [];}
}
function saveEligibleIndices(indices,otherChild=false){
 try{
  const user=typeof S==='undefined'?null:S.user;
  const saved=JSON.parse(sessionStorage.getItem('upkk_session')||'null');
  if(!user||user.role!=='parent'||!Array.isArray(user.anak)||!saved||saved.user?.role!=='parent'||
     normalEmail(saved.user.email)!==normalEmail(user.email)||
     !Number.isFinite(saved.expiresAt)||saved.expiresAt<=Date.now())return;
  saved.native2027EligibleChildIndices=Array.isArray(indices)
   ?[...new Set(indices.filter(i=>Number.isInteger(i)&&i>=0&&i<user.anak.length))]:[];
  saved.native2027OtherChildEligible=otherChild===true;
  sessionStorage.setItem('upkk_session',JSON.stringify(saved));
 }catch(_){/* Session restore hint is optional; Native authorisation remains mandatory. */}
}
function selectedChildEligible(){
 if(nativeOnly)return true;
 const user=typeof S==='undefined'?null:S.user;
 const idx=Number.isInteger(S.anakIdx)?S.anakIdx:0;
 if(!user||!Array.isArray(user.anak)||!user.anak[idx])return false;
 return (children.length?eligibleLegacyIndices(children):savedEligibleIndices()).includes(idx);
}

const checkMessages={
 reauth:'Sahkan semula nombor telefon untuk buka sesi 2027.',
 checking:'Menyemak akses sesi 2027…',
 denied:'Akses sesi 2027 belum dapat disahkan. Semak nombor telefon atau status kelulusan.',
 limited:'Had percubaan sesi 2027 dicapai. Sila cuba kemudian.',
 timeout:'Semakan sesi 2027 melebihi masa. Sila cuba semula.',
 unavailable:'Sambungan sesi 2027 terganggu. Sila cuba semula.'
};
const style=document.createElement('style');
style.textContent=`
#page-dashboard #d-session-selector{flex-wrap:wrap;align-items:center}
#d-session-selector .native-session-note{flex-basis:100%;margin:0;color:#496d5b;font-size:13px;line-height:1.5}
#d-session-selector .native-session-form{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-bottom:4px}
#d-session-selector .native-session-form label{font-size:13px;font-weight:600}
#d-session-selector .native-session-form .form-inp{width:8rem}
#d-session-selector button:disabled{opacity:.6;cursor:wait}
#page-dashboard.native-parent-2027-view .dash-body > :not(#native-parent-2027-inline){display:none!important}
#page-dashboard.native-parent-2027-view .parent-side-nav{display:none!important}
#page-dashboard.native-parent-2027-view #d-anak-selector{display:none!important}
#page-dashboard #native-parent-2027-inline{grid-column:1/-1;grid-row:1 / span 8;width:100%;min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:break-word}
#native-parent-2027-inline .native-note{font-size:13px;line-height:1.7;margin:10px 0 20px;color:#496d5b}
#native-parent-2027-inline .native-picker{margin:12px 0 18px;max-width:440px}
#native-parent-2027-inline .native-picker label{display:block;margin-bottom:8px;font-weight:700;font-size:13px}
#native-parent-2027-inline .native-picker select{width:100%;max-width:100%;min-width:0}
#native-parent-2027-inline .native-student{display:flex;align-items:center;gap:16px;padding:20px;border-radius:20px;background:linear-gradient(115deg,#07543d,#0a8058);color:white;margin:14px 0 20px}
#native-parent-2027-inline .native-student img{height:55px;width:55px;flex:none;object-fit:contain;border-radius:50%}
#native-parent-2027-inline .native-student h3{font-size:18px;line-height:1.4;color:#fff;margin:3px 0}
#native-parent-2027-inline .native-student p{font-size:12px;line-height:1.5;color:#eef9f2}
#native-parent-2027-inline .native-student small{font-size:10px;letter-spacing:.08em}
#native-parent-2027-inline .native-payment-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:15px}
#native-parent-2027-inline .native-stat{min-width:0;border-radius:16px;padding:18px 12px;background:#f0f8f0;border:1px solid #d5e8d8;text-align:center;display:flex;flex-direction:column;gap:7px}
#native-parent-2027-inline .native-stat strong{font-size:clamp(14px,2vw,22px);color:#07543d;overflow-wrap:anywhere}
#native-parent-2027-inline .native-stat span{font-size:11px;color:#456b55}
#native-parent-2027-inline .native-receipt{font-size:13px;margin:8px 0 24px;color:#3d6853}
#native-parent-2027-inline>.yg{display:grid!important;width:100%;grid-template-columns:repeat(6,minmax(0,1fr));gap:11px;padding:16px;background:#fff;border-radius:20px;margin-top:12px;margin-bottom:8px}
#native-parent-2027-inline .native-month-card{cursor:default;min-width:0;min-height:94px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:1px solid #e6ece5;border-radius:14px;background:#fbfdfa;text-align:center}
#native-parent-2027-inline .native-month-card .ym{font-weight:700;color:#628c77}
#native-parent-2027-inline .native-month-card .ybadge{font-size:9px;white-space:normal}
#native-parent-2027-inline .native-start-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0 22px}
#native-parent-2027-inline .native-start-card{min-width:0;border:1px solid #e2d3a5;border-radius:16px;padding:16px;background:#fff8e8;display:flex;flex-direction:column;gap:9px}
#native-parent-2027-inline .native-start-card h4{color:#07543d;font-size:15px}
#native-parent-2027-inline .native-start-card strong{font-size:13px;color:#134e39}
#native-parent-2027-inline .native-start-card p{font-size:12px;color:#52705e}
#native-parent-2027-inline .native-slip-link{align-self:flex-start;display:inline-flex;align-items:center;min-height:36px;margin-top:3px;padding:6px 11px;border:1px solid #ccb176;border-radius:10px;background:#fffdf5;color:#0a573d;font-size:12px;font-weight:700;text-decoration:none}
#native-parent-2027-inline .native-slip-link:hover{text-decoration:underline}
#native-parent-2027-inline .native-slip-link:focus-visible{outline:2px solid #0a573d;outline-offset:2px}
#native-parent-2027-inline .native-start-card .native-status-pending{color:#9a5716}
#native-parent-2027-inline .native-start-card .native-status-ok{color:#0b774a}
#native-parent-2027-inline .native-month-card small{font-size:10px;color:#466c58;overflow-wrap:anywhere}
#native-parent-2027-inline .native-pay-action,.native-pay-dialog .native-pay-action{cursor:pointer;border:0;background:#0b7853;color:#fff;border-radius:10px;padding:9px 12px;font-size:12px;font-weight:700;margin-top:5px}
#native-parent-2027-inline .native-pay-action:disabled,.native-pay-dialog .native-pay-action:disabled{opacity:.5;cursor:default}
.native-pay-cover{position:fixed;z-index:99999;inset:0;background:rgba(3,27,17,.72);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
.native-pay-dialog{width:min(100%,480px);max-height:95vh;overflow:auto;border-radius:18px;background:#fff;padding:24px;display:flex;flex-direction:column;gap:12px;color:#134934}
.native-pay-dialog label{font-weight:700;font-size:13px}
.native-pay-dialog input,.native-pay-dialog select{width:100%;padding:11px;border:1px solid #b5c8bc;border-radius:9px;font:inherit}
.native-pay-dialog form{display:flex;flex-direction:column;gap:10px}
.native-pay-dialog form[hidden]{display:none}
.native-pay-dialog .native-pay-close{align-self:flex-end;cursor:pointer;border:1px solid #ccc;background:white;border-radius:9px;padding:6px 12px}
.native-pay-dialog [role=status]{font-size:13px;line-height:1.5}

@media(max-width:580px){#native-parent-2027-inline .native-start-grid{grid-template-columns:1fr}}

@media(max-width:900px){#native-parent-2027-inline>.yg{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:580px){#native-parent-2027-inline .native-payment-summary{grid-template-columns:1fr}#native-parent-2027-inline>.yg{grid-template-columns:repeat(2,minmax(0,1fr));padding:10px}#native-parent-2027-inline .native-student{padding:14px}}

/* Parent 2027 Premium Glass extension: visual only; no payment logic. */
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-picker select,
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-stat,
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-start-card,
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-month-card,
#page-dashboard.native-parent-2027-view #native-parent-2027-inline>.yg,
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-payment-summary {
  background:linear-gradient(140deg,rgba(255,255,255,.94),rgba(240,251,244,.86) 67%,rgba(255,247,228,.86));
  border:1px solid rgba(225,190,123,.56);
  border-radius:19px;
  box-shadow:0 12px 27px rgba(8,71,48,.10),inset 0 1px rgba(255,255,255,.88);
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-student{
  border:1px solid rgba(240,198,115,.58);
  background:linear-gradient(118deg,#064835,#0c805b 75%,#125a48);
  box-shadow:0 16px 29px rgba(3,73,50,.16);
  border-radius:22px;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-stat strong{
  color:#0b674b;font-variant-numeric:tabular-nums;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-start-card{
  padding:18px;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-month-card{
  min-height:98px;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-month-card .ym{
  color:#0d6247;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-note{
  line-height:1.7;color:#587367;
}
#page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-pay-action{
  background:linear-gradient(115deg,#0c7b56,#07543c);
  border:1px solid rgba(224,192,123,.58);
  box-shadow:0 6px 14px rgba(5,69,50,.15);
  border-radius:12px;
}
.native-pay-cover{
  -webkit-backdrop-filter:blur(7px);
  backdrop-filter:blur(7px);
}
.native-pay-dialog{
  background:linear-gradient(143deg,#fffefa,#edf8f0);
  border:1px solid rgba(228,188,115,.72);
  box-shadow:0 24px 64px rgba(3,35,26,.3),inset 0 1px rgba(255,255,255,.95);
  border-radius:23px;
  animation:upkkParentEnter .28s ease-out both;
}
.native-pay-dialog .native-pay-action{
  background:linear-gradient(118deg,#0d8b61,#07573f);
  border:1px solid rgba(229,193,125,.48);
  box-shadow:0 7px 19px rgba(3,72,49,.15);
}
@media(hover:hover) and (pointer:fine){
  #page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-pay-action:hover{
    filter:brightness(1.05)
  }
}
@media(min-width:1100px) and (prefers-reduced-transparency:no-preference){
  #page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-stat,
  #page-dashboard.native-parent-2027-view #native-parent-2027-inline .native-month-card{
    -webkit-backdrop-filter:blur(8px);
    backdrop-filter:blur(8px);
  }
}
@media(prefers-reduced-motion:reduce){
  .native-pay-dialog{animation:none!important}
}
`;
document.head.append(style);
function clear(){
 requestId++;
 activeLookup?.abort();
 activeLookup=null;
 children=[];
 monthStatusKnown.clear();
 nativeOnly=false;
 activeIndex=0;
 checkStatus='reauth';
 promptOpen=false;
 $('native-parent-2027-inline')?.remove();
 $('d-referral')?.remove();
 const selector=$('d-session-selector');
 if(selector){selector.replaceChildren();selector.style.display='none';}
 $('page-dashboard')?.classList.remove('native-parent-2027-view');
}

async function lookup(email,pin){
 if(!enabled)return {status:'unavailable'};
 if(!/^\d{6}$/.test(pin))return {status:'denied'};
 const ctrl=new AbortController();
 activeLookup=ctrl;
 const timer=setTimeout(()=>ctrl.abort(),25000);
 try{
  const response=await fetch(cfg.endpoint,{
   method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',
   signal:ctrl.signal,headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({action:'pagesParentExistingLogin',rpc:'readApproved2027',args:[email,pin]})
  });
  if(response.status===429)return {status:'limited'};
  if(!response.ok)return {status:'unavailable'};
  const result=await response.json();
  if(result?.success===false){
   if(result.withdrawn===true&&typeof result.message==='string')return {status:'withdrawn',message:result.message.slice(0,400)};
   return {status:/^Terlalu banyak percubaan\b/i.test(String(result.message||'').trim())?'limited':'denied'};
  }
  if(result?.success!==true||result.role!=='parent'||String(result.session)!=='2027'||
     normalEmail(result.email)!==normalEmail(email)||!Array.isArray(result.children)||!result.children.length||
     result.children.some(child=>!child||typeof child!=='object'||Array.isArray(child))){
   return {status:'unavailable'};
  }
  return {status:'verified',children:result.children,guardianName:result.guardianName,referral:result.referral,tunggakan2026:result.tunggakan2026||null,receipts2027:Array.isArray(result.receipts2027)?result.receipts2027:[]};
 }catch(_){
  return {status:ctrl.signal.aborted?'timeout':'unavailable'};
 }finally{
  clearTimeout(timer);
  if(activeLookup===ctrl)activeLookup=null;
 }
}

// Program Rujukan 2027: REFF ID di bawah nama penjaga (hanya selepas login disahkan pelayan).
function renderReferral(info){
 $('d-referral')?.remove();
 const code=String(info&&info.code||'').trim();
 const anchor=$('d-penjaga');
 if(!anchor||!/^SL[A-Z]{1,8}\d{2}$/.test(code))return;
 const box=document.createElement('div');
 box.id='d-referral';
 box.style.cssText='margin-top:6px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:12px;opacity:.95';
 const label=document.createElement('span');label.textContent='REFF ID:';
 const value=document.createElement('strong');value.textContent=code;value.style.cssText='letter-spacing:1px;font-size:14px';
 const copy=document.createElement('button');copy.type='button';copy.textContent='Salin';
 copy.style.cssText='font-size:11px;padding:2px 10px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer';
 copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(code);copy.textContent='Disalin ✓';}
  catch(_){copy.textContent=code;}
  setTimeout(()=>{copy.textContent='Salin';},2000);
 });
 box.append(label,value,copy);
 const baki=Number(info.baki)||0,pending=Number(info.pending)||0;
 if(baki>0||pending>0){
  const note=document.createElement('span');
  note.textContent='Bulan percuma: '+baki+(pending>0?' (+'+pending+' dalam semakan)':'');
  box.append(note);
 }
 anchor.insertAdjacentElement('afterend',box);
}

function renderSelector(){
 const box=$('d-session-selector');
 const user=typeof S==='undefined'?null:S.user;
 if(!enabled||!box||user?.role!=='parent')return false;
 box.style.display='flex';
 box.replaceChildren();
 const selectedEligible=selectedChildEligible();
 const otherNative=!selectedEligible&&otherChildEligible();
 const eligible=selectedEligible||otherNative;
 const years=nativeOnly?['2027']:(eligible&&children.length?['2026','2027']:['2026']);
 for(const year of years){
  const button=el('button',year==='2027'&&otherNative?'Sesi 2027 (anak lain)':'Sesi '+year);
  const selected=S.paymentSession===year;
  button.type='button';
  button.className='anak-pill'+(selected?' active':'');
  button.setAttribute('aria-pressed',String(selected));
  button.addEventListener('click',()=>{if(S.paymentSession!==year)(year==='2027'?show2027:show2026)();});
  box.append(button);
 }
 // Neither a denied Native lookup nor an unverified Legacy-only child receives a 2027 control.
 if(nativeOnly||children.length||!eligible)return true;

 const checking=checkStatus==='checking';
 const verify=el('button',otherNative?'Sahkan sesi 2027 (anak lain)':'Sahkan sesi 2027');
 verify.id='native-session-verify';
 verify.type='button';
 verify.className='anak-pill';
 verify.disabled=checking;
 verify.setAttribute('aria-expanded',String(promptOpen));
 verify.addEventListener('click',()=>{
  promptOpen=!promptOpen;
  renderSelector();
  $(promptOpen?'native-session-pin':'native-session-verify')?.focus();
 });
 const note=el('p',checkMessages[checkStatus]);
 note.className='native-session-note';
 note.setAttribute('role','status');
 box.append(verify,note);
 if(!promptOpen)return true;

 const form=el('form');
 form.className='native-session-form';
 const label=el('label','Enam digit terakhir nombor telefon');
 label.htmlFor='native-session-pin';
 const input=el('input');
 input.id='native-session-pin';
 input.className='form-inp';
 input.type='password';
 input.inputMode='numeric';
 input.autocomplete='off';
 input.maxLength=6;
 input.pattern='[0-9]{6}';
 input.required=true;
 input.disabled=checking;
 const submit=el('button','Sahkan');
 submit.type='submit';
 submit.className='anak-pill';
 submit.disabled=checking;
 form.append(label,input,submit);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(S.user!==user||checkStatus==='checking'||!/^\d{6}$/.test(input.value))return;
  const pin=input.value;
  input.value='';
  afterLegacyLogin(user.email,pin,true);
 });
 box.append(form);
 return true;
}

function ensureSection(){
 const page=$('page-dashboard'),body=page?.querySelector('.dash-body');if(!body)return null;
 let section=$('native-parent-2027-inline');
 if(!section){
  section=el('section');section.id='native-parent-2027-inline';
  section.style.cssText='margin:18px 0;padding:clamp(14px,2.5vw,26px);border:1px solid #d3dcbf;border-left:4px solid #c3a05a;border-radius:18px;background:#fffef7;color:#174c38';
  body.append(section);
 }
 return section;
}

const monthNames=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
const shortMonths=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogos','Sep','Okt','Nov','Dis'];

/* Monthly eBayar: same Native POST endpoint, server alone decides eligibility.
 * Parents re-enter existing 6-digit phone PIN for each payment action; do not
 * persist credentials, slip bytes or payment authorisation in localStorage.
 */
function malaysiaMonthKey(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit'}).formatToParts(new Date());
 const value=k=>parts.find(x=>x.type===k)?.value||'';
 return value('year')+'-'+value('month');
}
function malaysiaDateKey(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const value=k=>parts.find(x=>x.type===k)?.value||'';
 return value('year')+'-'+value('month')+'-'+value('day');
}
function canOfferMonthly(child,key,status){
 return !!child?.applicationId && /^202(6|7)-(0[1-9]|1[0-2])$/.test(key) &&
  key>='2026-12' && key<=malaysiaMonthKey() &&
  (!child.firstMonthKey||key>=child.firstMonthKey) &&
  !['SELESAI','PENDING','PERLU SEMAKAN','TIDAK BERKENAAN'].includes(String(status||'').toUpperCase());
}
// Status kad bulan: bulan pertama ikut rekod pendaftaran; bulan lain ikut resit/semakan pelayan.
// Bulan yang sudah dibuka tanpa status disahkan dipaparkan SEMAK STATUS (mungkin PENDING); quote pelayan tetap penentu muktamad.
function monthCardStatus(child,key,isFirst){
 const known=monthStatusKnown.get(child.applicationId+'|'+key);
 if(known)return known;
 if(isFirst)return paidStatus(child);
 const m=monthInfo(key);
 const paid=(receipts2027||[]).some(r=>r&&r.applicationId===child.applicationId&&
  String(r.tahun)===String(m.year)&&RS_BULAN[r.bulan]===monthNames[m.month-1]);
 if(paid)return 'SELESAI';
 return canOfferMonthly(child,key)?'SEMAK STATUS':'BELUM TERSEDIA';
}
function rememberMonthStatus(child,key,status){
 const value=String(status||'').trim().toUpperCase();
 if(!['SELESAI','PENDING','BELUM BAYAR','TIDAK BERKENAAN'].includes(value)||!children.includes(child))return;
 monthStatusKnown.set(child.applicationId+'|'+key,value);
 // Kegagalan paparan tidak boleh mengubah mesej hasil semakan/penghantaran.
 try{if(typeof S!=='undefined'&&S.paymentSession==='2027')render2027();}catch(_){}
}
function payNotice(message){
 if(typeof toast==='function')toast(message,'err');else window.alert(message);
}
async function nativeEbayarRpc(rpc,args){
 if(!enabled)throw new Error('Sambungan Native tidak tersedia.');
 const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',
  referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'pagesNativeEbayar',rpc,args})});
 if(!response.ok)throw new Error('Sambungan bayaran tidak tersedia.');
 const result=await response.json();
 if(!result?.success)throw new Error(result?.message||'Native eBayar belum tersedia.');
 return result;
}
function proofAsBase64(file){
 return new Promise((resolve,reject)=>{
  if(!file||file.size<8||file.size>3*1024*1024||
   !['image/jpeg','image/png','application/pdf'].includes(file.type)){
   reject(new Error('Pilih bukti JPEG, PNG atau PDF sehingga 3 MB.'));return;
  }
  const reader=new FileReader();
  reader.onerror=()=>reject(new Error('Fail bukti tidak dapat dibaca.'));
  reader.onload=()=>resolve({mimeType:file.type,base64:String(reader.result||'').split(',')[1]||''});
  reader.readAsDataURL(file);
 });
}
function offerMonthlyButton(container,child,key,status){
 if(!canOfferMonthly(child,key,status))return;
 const btn=el('button','Semak / bayar yuran');
 btn.type='button';btn.className='native-pay-action';
 btn.addEventListener('click',()=>{
  try{openMonthlyEbayar(child,key,status);}
  catch(_){payNotice('Borang bayaran tidak dapat dibuka. Muat semula halaman dan cuba lagi.');}
 });
 container.append(btn);
}
function openMonthlyEbayar(child,key,status){
 if(!canOfferMonthly(child,key,status)){
  payNotice('Bayaran '+monthLabel(key)+' belum boleh dibuka. Muat semula halaman atau hubungi urusetia.');
  return;
 }
 // A modal within the authenticated dashboard, never a Legacy eBayar form.
 $('native-ebayar-dialog')?.remove();
 const cover=el('div');cover.id='native-ebayar-dialog';cover.className='native-pay-cover';
 const dialog=el('section');dialog.className='native-pay-dialog';
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 dialog.setAttribute('aria-label','Native eBayar '+monthLabel(key));
 const title=el('h3','Native eBayar · '+monthLabel(key));
 const sub=el('p',String(child.studentName||'Murid')+' · Sesi Akademik 2027');
 const close=el('button','Tutup');close.type='button';close.className='native-pay-close';
 close.addEventListener('click',()=>cover.remove());
 const msg=el('p','Masukkan enam digit akhir telefon untuk semak kelayakan bayaran.');msg.setAttribute('role','status');
 const labelPin=el('label','Enam digit akhir telefon');
 const pin=el('input');pin.type='password';pin.inputMode='numeric';pin.autocomplete='off';pin.maxLength=6;pin.placeholder='••••••';
 const check=el('button','Semak bayaran');check.type='button';check.className='native-pay-action';
 const form=el('form');form.hidden=true;
 const dateLabel=el('label','Tarikh bayaran');
 const date=el('input');date.type='date';date.max=malaysiaDateKey();date.min='2026-12-01';date.value=malaysiaDateKey();date.required=true;
 const methodLabel=el('label','Kaedah bayaran');
 const method=el('select');for(const m of ['TRANSFER','CASH']){const opt=el('option',m==='TRANSFER'?'Pindahan bank':'Tunai');opt.value=m;method.append(opt);}
 const fileLabel=el('label','Bukti pembayaran (JPEG / PNG / PDF, maksimum 3 MB)');
 const file=el('input');file.type='file';file.accept='image/jpeg,image/png,application/pdf';file.required=true;
 const send=el('button','Hantar bukti bayaran');send.type='submit';send.className='native-pay-action';
 form.append(dateLabel,date,methodLabel,method,fileLabel,file,send);
 dialog.append(title,sub,close,labelPin,pin,check,msg,form);cover.append(dialog);
 // Prevent clicking outside from submitting or changing session.
 cover.addEventListener('click',e=>{if(e.target===cover)cover.remove();});
 document.body.append(cover);
 let quoted=null,working=false;
 check.addEventListener('click',async()=>{
  if(working)return;
  if(!/^\d{6}$/.test(pin.value)){msg.textContent='Masukkan enam digit telefon yang sah.';return;}
  working=true;check.disabled=true;form.hidden=true;msg.textContent='Menyemak status dan jumlah sebenar...';
  try{
   quoted=await nativeEbayarRpc('quote',[String(S.user.email||''),pin.value,child.applicationId,key]);
   msg.textContent='Status: '+quoted.status+' · '+(quoted.canSubmit?'Baki RM'+Number(quoted.amount).toFixed(2)+' untuk dihantar.':'Tiada bayaran boleh dihantar bagi bulan ini.');
   form.hidden=!quoted.canSubmit;
   rememberMonthStatus(child,key,quoted.status);
  }catch(e){quoted=null;msg.textContent=e.message||'Semakan belum tersedia.';}
  finally{working=false;check.disabled=false;}
 });
 form.addEventListener('submit',async(e)=>{
  e.preventDefault();
  if(working||!quoted?.canSubmit)return;
  working=true;send.disabled=true;msg.textContent='Menghantar bukti. Jangan tutup halaman sehingga keputusan dipaparkan.';
  try{
   // Server rechecks child ownership, month, credit and duplicate under lock.
   const proof=await proofAsBase64(file.files[0]);
   const result=await nativeEbayarRpc('submit',[String(S.user.email||''),pin.value,child.applicationId,key,date.value,method.value,proof]);
   msg.textContent=result.message||'Bukti bayaran diterima untuk semakan Admin.';
   form.hidden=true;check.disabled=true;pin.value='';
   rememberMonthStatus(child,key,result.status||'PENDING');
  }catch(err){msg.textContent=err.message||'Status penghantaran tidak dapat dipastikan. Hubungi urusetia sebelum cuba lagi.';}
  finally{working=false;send.disabled=false;}
 });
}

function dateInfo(raw){
 const value=String(raw||'').trim();
 let d,m,y;
 let match=value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 if(match){d=+match[1];m=+match[2];y=+match[3];}
 else{
  match=value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  if(!match)return null;
  y=+match[1];m=+match[2];d=+match[3];
 }
 const check=new Date(Date.UTC(y,m-1,d));
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==m-1||check.getUTCDate()!==d)return null;
 return {key:y+'-'+String(m).padStart(2,'0'),day:String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0')+'/'+y};
}
function monthInfo(raw){
 const v=String(raw||'').trim(),m=v.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
 return m?{key:v,year:+m[1],month:+m[2],label:monthNames[+m[2]-1]+' '+m[1]}:null;
}
function monthLabel(key){
 const m=monthInfo(key);
 return m?m.label:'Bulan belum tersedia';
}
function paidStatus(child){
 const raw=String(child.firstMonthStatus||'').trim().toUpperCase();
 return ['SELESAI','BELUM BAYAR','PENDING','PERLU SEMAKAN'].includes(raw)?raw:'BELUM TERSEDIA';
}
function firstPaidLabel(child){return child.firstMonthPaid===null?'Perlu semakan':'RM'+(Number(child.firstMonthPaid)||0).toFixed(2);}
function appendFirstPayment(container,child){
 if(Number.isFinite(child.firstMonthBalance))container.append(el('p','Baki yuran: RM'+child.firstMonthBalance.toFixed(2)));
 if(child.monthlyReceipt)container.append(el('p','No. resit bulanan: '+child.monthlyReceipt));
}
function eventCard(key,registration,first,child,created){
 const card=el('article');card.className='native-start-card';
 card.append(el('h4',monthLabel(key)));
 if(registration){
  card.append(el('strong','DAFTAR PADA '+(created?created.day:'TARIKH BELUM TERSEDIA')));
  card.append(el('p','Yuran pendaftaran: RM'+(Number(child.registrationPaid)||0).toFixed(2)+' diterima'));
  const slipUrl=String(child.registrationSlipUrl||'');
  if(/^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{15,}\/view$/.test(slipUrl)){
   const link=el('a','Lihat Slip Pendaftaran');
   link.className='native-slip-link';
   link.href=slipUrl;
   link.target='_blank';
   link.rel='noopener noreferrer';
   card.append(link);
  }
 }
 if(first){
  const status=paidStatus(child);
  const statusNode=el('strong','Yuran bulan pertama: '+status);
  statusNode.className=status==='SELESAI'?'native-status-ok':status==='BELUM BAYAR'?'native-status-pending':'';
  card.append(statusNode);
  card.append(el('p','Dibayar: '+firstPaidLabel(child)));
 }
 if(first)appendFirstPayment(card,child);
 if(first)offerMonthlyButton(card,child,key,paidStatus(child));
 return card;
}

// Resit bulanan 2027: senarai daripada pelayan (kunci sementara selepas login disahkan).
const RS_BULAN={JAN:'Januari',FEB:'Februari',MAC:'Mac',APRIL:'April',APR:'April',MEI:'Mei',JUN:'Jun',JUL:'Julai',JULAI:'Julai',OGOS:'Ogos',SEPT:'September',SEP:'September',OKT:'Oktober',NOV:'November',DIS:'Disember'};
function buildReceipts2027(child){
 if(!document.getElementById('upkk-rs27-style')){
  const st=document.createElement('style');st.id='upkk-rs27-style';
  st.textContent=`#upkk-rs27{margin:16px 0;padding:16px;border-radius:18px;background:linear-gradient(160deg,#ffffff,#f1f8f4);border:1px solid #cfe3d8;box-shadow:0 2px 0 #fff inset,0 -4px 0 #d9ebe1 inset,0 14px 28px -18px rgba(3,40,26,.5)}
#upkk-rs27 h3{margin:0 0 10px;color:#07553e;font-size:16px}#upkk-rs27 *{color:#173b2e}
#upkk-rs27 .rs-row{display:flex;align-items:center;gap:10px;justify-content:space-between;background:#fff;border-radius:12px;padding:10px 12px;margin:7px 0;box-shadow:0 2px 0 #dcebe3}
#upkk-rs27 .rs-row b{display:block;font-size:14px}#upkk-rs27 .rs-row small{font-size:11.5px;opacity:.75}
#upkk-rs27 .rs-dl{flex:none;border:0;cursor:pointer;font-weight:800;font-size:13px;padding:9px 13px;border-radius:11px;color:#fff!important;background:linear-gradient(180deg,#14916a,#0a6b4c);box-shadow:0 4px 0 #054a33,0 8px 14px -8px rgba(5,74,51,.6);transition:transform .1s}
#upkk-rs27 .rs-dl:active{transform:translateY(3px)}#upkk-rs27 .rs-dl[disabled]{opacity:.6;cursor:wait}
#upkk-rs27 .rs-empty,#upkk-rs27 .rs-msg{font-size:12.5px;opacity:.85}`;
  document.head.append(st);
 }
 const box=el('section');box.id='upkk-rs27';
 box.append(el('h3','🧾 Resit Bayaran Bulanan 2027'));
 const mine=(receipts2027||[]).filter(r=>r&&r.applicationId===child.applicationId&&/^[0-9a-f]{64}$/.test(String(r.token||'')));
 if(!mine.length){
  const p=el('p','Tiada resit bulanan lagi. Resit dipaparkan di sini selepas bayaran disahkan oleh urusetia (salinan juga dihantar ke e-mel).');p.className='rs-empty';box.append(p);
  return box;
 }
 const msg=el('p','');msg.className='rs-msg';msg.setAttribute('role','status');
 mine.forEach(r=>{
  const row=el('div');row.className='rs-row';
  const info=el('div');info.append(el('b',(RS_BULAN[r.bulan]||r.bulan)+' '+(r.tahun||'')),el('small',String(r.noResit)+(r.tarikh?' · disahkan '+r.tarikh:'')));
  const btn=el('button','⬇️ Muat turun');btn.type='button';btn.className='rs-dl';
  btn.addEventListener('click',()=>downloadReceipt2027(r,btn,msg));
  row.append(info,btn);box.append(row);
 });
 box.append(msg);
 return box;
}
async function downloadReceipt2027(r,btn,msg){
 if(btn.disabled)return;
 btn.disabled=true;const old=btn.textContent;btn.textContent='Memuat turun...';msg.textContent='';
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),30000);
 try{
  const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',
   signal:ctrl.signal,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'pagesResit2027',rpc:'download',args:[r.token]})});
  const res=response.ok?await response.json():null;
  if(!res||res.success!==true||typeof res.base64!=='string'){msg.textContent=(res&&res.message)||'Resit tidak dapat dimuat turun. Cuba lagi.';return;}
  const bin=atob(res.base64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const a=document.createElement('a');a.href=url;a.download=String(res.fileName||'Resit.pdf').replace(/[^\w .()-]/g,'');document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  msg.textContent='Resit '+r.noResit+' dimuat turun.';
 }catch(_){msg.textContent=ctrl.signal.aborted?'Masa tamat. Cuba lagi.':'Sambungan tidak tersedia. Cuba lagi.';}
 finally{clearTimeout(timer);btn.disabled=false;btn.textContent=old;}
}
function showReceipts(){
 const box=document.getElementById('upkk-rs27');
 if(box){box.scrollIntoView({behavior:'smooth',block:'start'});return true;}
 return false;
}

// Banner tunggakan yuran 2026 (data daripada pelayan selepas login disahkan; baca sahaja).
const T26_KEYS={Jan:'JAN',Feb:'FEB',Mac:'MAC',Apr:'APRIL',Mei:'MEI',Jun:'JUN',Jul:'JUL',Ogos:'OGOS',Sep:'SEPT',Okt:'OKT',Nov:'NOV'};
function buildTunggakanBanner(){
 const t=tunggakan2026;
 if(!t||!Array.isArray(t.anak)||!t.anak.length||!(Number(t.jumlahRM)>0))return null;
 if(!document.getElementById('upkk-t26-style')){
  const st=document.createElement('style');st.id='upkk-t26-style';
  st.textContent=`#upkk-t26{position:relative;margin:14px 0 18px;padding:18px 18px 16px;border-radius:20px;color:#5a1a10;
 background:linear-gradient(150deg,#fff6e0 0%,#ffe1d6 60%,#ffd0c2 100%);border:1px solid #f2b8a4;
 box-shadow:0 2px 0 #fff inset,0 -5px 0 #f3c2b2 inset,0 18px 34px -16px rgba(150,40,20,.55);transform-origin:top center;animation:upkkT26In .6s cubic-bezier(.2,1.2,.35,1) both}
#upkk-t26 *{color:#5a1a10}
#upkk-t26 .t26-top{display:flex;align-items:center;gap:12px}
#upkk-t26 .t26-ico{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:24px;color:#fff;
 background:radial-gradient(circle at 30% 25%,#ffb199,#d9472b 70%);box-shadow:0 8px 14px -6px rgba(0,0,0,.35),inset 0 3px 0 rgba(255,255,255,.35),inset 0 -4px 0 rgba(0,0,0,.18);animation:upkkT26Pulse 2.4s ease-in-out infinite}
#upkk-t26 h3{margin:0;font-size:16px;font-weight:800;color:#8a2412}
#upkk-t26 .t26-amt{font-size:26px;font-weight:900;color:#b3261e;line-height:1.1}
#upkk-t26 ul{margin:12px 0 4px;padding:0;list-style:none}
#upkk-t26 li{background:rgba(255,255,255,.75);border-radius:12px;padding:8px 11px;margin:6px 0;font-size:13px;line-height:1.45}
#upkk-t26 li b{color:#5a1a10}
#upkk-t26 .t26-chip{display:inline-block;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;background:#fde2de;color:#a8321f;margin:3px 3px 0 0}
#upkk-t26 .t26-tag{display:inline-block;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;padding:2px 7px;border-radius:999px;background:#fff1c9;color:#8a5a00!important;border:1px solid #f0d58a}
#upkk-t26 .t26-hint{font-size:11.5px;margin-top:6px;opacity:.85}
#upkk-t26 .t26-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
#upkk-t26 .t26-pay{border:0;cursor:pointer;font-size:12px;font-weight:800;padding:7px 11px;border-radius:11px;color:#fff;background:linear-gradient(180deg,#e2553a,#b3261e);box-shadow:0 3px 0 #7d150e,0 6px 12px -6px rgba(125,21,14,.6);transition:transform .1s}
#upkk-t26 .t26-pay:active{transform:translateY(2px)}
#upkk-t26 .t26-note{font-size:12.5px;margin:8px 0 12px;line-height:1.5}
#upkk-t26 .t26-btn{width:100%;border:0;border-radius:14px;padding:12px 14px;font-weight:800;font-size:15px;cursor:pointer;color:#fff;
 background:linear-gradient(180deg,#e2553a,#b3261e);box-shadow:0 5px 0 #7d150e,0 10px 18px -6px rgba(125,21,14,.55);transition:transform .12s}
#upkk-t26 .t26-btn:active{transform:translateY(3px)}
@keyframes upkkT26In{0%{opacity:0;transform:perspective(900px) rotateX(-22deg) translateY(-10px)}100%{opacity:1;transform:none}}
@keyframes upkkT26Pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@media (prefers-reduced-motion:reduce){#upkk-t26,#upkk-t26 *{animation:none!important}}`;
  document.head.append(st);
 }
 const box=el('section');box.id='upkk-t26';box.setAttribute('role','alert');
 const top=el('div');top.className='t26-top';
 const ico=el('div','!');ico.className='t26-ico';
 const head=el('div');head.append(el('h3','Tunggakan Yuran Sesi 2026'));
 const amt=el('div','RM'+Number(t.jumlahRM).toLocaleString('ms-MY'));amt.className='t26-amt';head.append(amt);
 top.append(ico,head);box.append(top);
 const ul=el('ul');
 t.anak.forEach(a=>{
  const li=el('li');const b=el('b',String(a.nama||'Murid'));const tag=el('span','murid sesi 2026');tag.className='t26-tag';
  li.append(b,document.createTextNode(' '),tag,document.createTextNode(' · RM'+Number(a.rm||0)));
  const hint=el('div','Pilih nama ini dalam borang eBayar:');hint.className='t26-hint';li.append(hint);
  const chips=el('div');chips.className='t26-chips';
  (a.bulan||[]).forEach(m=>{
   const key=T26_KEYS[String(m)];
   const url=(typeof GF_URLS!=='undefined'&&key)?GF_URLS[key]:'';
   if(url){const b=el('button','💳 Bayar '+String(m));b.type='button';b.className='t26-pay';b.title='Buka borang eBayar '+String(m)+' 2026';
    b.addEventListener('click',()=>window.open(url,'_blank','noopener'));chips.append(b);}
   else{const c=el('span',String(m));c.className='t26-chip';chips.append(c);}
  });
  li.append(chips);ul.append(li);
 });
 box.append(ul);
 const note=el('p','Tekan butang bulan untuk hantar eBayar (satu bulan satu slip, RM'+(Number(t.yuranRM)||40)+' sebulan). Abaikan bulan yang baru dihantar dan sedang disemak.');note.className='t26-note';box.append(note);
 if(!nativeOnly&&typeof S!=='undefined'&&S.user?.anak?.length){
  const btn=el('button','Buka Kad Bulan Sesi 2026');btn.type='button';btn.className='t26-btn';
  btn.addEventListener('click',()=>{show2026();window.scrollTo({top:0,behavior:'smooth'});});
  box.append(btn);
 }else{
  const n2=el('p','Untuk melihat kad bulan dan resit Sesi 2026, log masuk dengan 6 digit terakhir no. telefon yang didaftarkan pada 2026, atau hubungi urusetia jika nombor telah bertukar.');
  n2.className='t26-note';n2.style.cssText='font-weight:700;margin-bottom:0';box.append(n2);
 }
 return box;
}

function render2027(){
 const section=ensureSection();if(!section)return;
 section.hidden=typeof S==='undefined'||S.paymentSession!=='2027';
 section.replaceChildren();
 section.append(el('h2','Dashboard Parent · Sesi 2027'));
 const banner=buildTunggakanBanner();if(banner)section.append(banner);
 const note=el('p','Pendaftaran dan bayaran bulan pertama mengikut rekod yang disahkan. Status yuran bulan lain hanya dipaparkan apabila tersedia.');
 note.className='native-note';section.append(note);
 if(children.length>1){
  const pickerWrap=el('div');pickerWrap.className='native-picker';
  const label=el('label','Pilih anak sesi 2027');label.htmlFor='native-child-picker';pickerWrap.append(label);
  const picker=el('select');picker.id='native-child-picker';picker.className='form-inp';
  children.forEach((c,i)=>{const opt=el('option',c.studentName||'Anak '+(i+1));opt.value=String(i);picker.append(opt);});
  picker.value=String(activeIndex);
  picker.addEventListener('change',()=>{activeIndex=Number(picker.value)||0;render2027();});
  pickerWrap.append(picker);section.append(pickerWrap);
 }
 const child=children[activeIndex]||children[0];if(!child)return;
 const pupil=el('div');pupil.className='native-student';
 const img=el('img');img.src='./assets/branding/portal-logo.png';img.alt='Logo Kafa & UPKK Syafie Legacy';
 const names=el('div');names.append(el('small','NAMA MURID'),el('h3',child.studentName||'Murid'));
 names.append(el('p','Tahun kelas: '+String(child.classYear||'—')+' · Mod pembelajaran: '+String(child.mode||'—')));
 pupil.append(img,names);section.append(pupil);

 const created=dateInfo(child.createdAt||child.registrationDate);
 const first=monthInfo(child.firstMonthKey);
 const summary=el('div');summary.className='native-payment-summary';
 const metrics=[
  ['Yuran Pendaftaran', 'RM'+(Number(child.registrationPaid)||0).toFixed(2)],
  ['Yuran Bulan Pertama', firstPaidLabel(child)],
  [first?first.label:'Bulan Pertama',paidStatus(child)]
 ];
 metrics.forEach(([name,value])=>{const tile=el('div');tile.className='native-stat';tile.append(el('strong',value),el('span',name));summary.append(tile);});
 section.append(summary);
 const receipt=el('p','No. resit pendaftaran: '+String(child.receiptNumber||'—'));
 receipt.className='native-receipt';section.append(receipt);
 section.append(buildReceipts2027(child));

 section.append(el('h3','Permulaan Sesi'));
 const starts=el('div');starts.className='native-start-grid';
 // Pre-2027 events are displayed separately; events within 2027 belong to the 12-month grid below.
 const extraKeys=[...new Set([created?.key,first?.key].filter(key=>key&&key.slice(0,4)!=='2027'))].sort();
 extraKeys.forEach(key=>starts.append(eventCard(key,created?.key===key,first?.key===key,child,created)));
 if(!created||!first){
  const reminder=el('p','Tarikh pendaftaran atau bulan pertama belum dibekalkan oleh backend. Paparan tidak akan meneka bulan daripada amaun bayaran.');
  reminder.className='native-note';starts.append(reminder);
 }
 if(extraKeys.length) section.append(starts);
 else if(created||first){const hint=el('p','Peristiwa dalam tahun 2027 ditandakan terus pada kad bulan yang berkaitan di bawah.');hint.className='native-note';section.append(hint);}
 else section.append(starts);

 section.append(el('h3','Status Yuran Jan–Dis 2027'));
 const grid=el('div');grid.className='yg native-month-grid';
 shortMonths.forEach((month,i)=>{
  const key='2027-'+String(i+1).padStart(2,'0');
  const isReg=created?.key===key,isFirst=first?.key===key;
  const status=monthCardStatus(child,key,isFirst);
  // Kelas 'na' mematikan klik (pointer-events:none), jadi hanya untuk kad tanpa tindakan.
  const look=canOfferMonthly(child,key,status)?'blm':status==='SELESAI'?'ok':status==='PENDING'?'tgu':'na';
  const tile=el('div');tile.className='yc '+look+' native-month-card';
  const name=el('div',month);name.className='ym';tile.append(name);
  const badge=el('span',status);badge.className='ybadge '+(status==='SELESAI'?'b-ok':status==='PENDING'?'b-tgu':['BELUM BAYAR','SEMAK STATUS'].includes(status)?'b-blm':'b-na');
  tile.append(badge);
  if(isReg)tile.append(el('small','Daftar '+created.day));
  if(isFirst)tile.append(el('small','Yuran pertama: '+firstPaidLabel(child)));
  if(isFirst)appendFirstPayment(tile,child);
  offerMonthlyButton(tile,child,key,status);
  grid.append(tile);
 });
 section.append(grid);
 const explanation=el('p','Nota: SEMAK STATUS bermaksud bulan sudah dibuka; tekan butang untuk semak sama ada sudah dibayar, sedang disemak atau belum dibayar. BELUM TERSEDIA bukan tunggakan.');
 explanation.className='native-note';section.append(explanation);
}

function show2027(){
 if(!children.length)return false;
 if(typeof S==='undefined'||!S.user||S.user.role!=='parent')return false;
 if(!nativeOnly){
  const selected=S.user.anak?.[S.anakIdx];
  const key=studentKey(selected?.namaMurid);
  const idx=key?children.findIndex(child=>studentKey(child?.studentName)===key):-1;
  if(idx>=0&&eligibleLegacyIndices(children).includes(S.anakIdx))activeIndex=idx;
  else{
   const legacyKeys=(S.user.anak||[]).map(child=>studentKey(child?.namaMurid)).filter(Boolean);
   const other=children.findIndex(child=>{const k=studentKey(child?.studentName);return !!k&&!legacyKeys.includes(k);});
   if(other<0)return false;
   activeIndex=other;
  }
 }
 S.paymentSession='2027';S.dashboardRequest++;S.dashboard=null;
 render2027();$('page-dashboard')?.classList.add('native-parent-2027-view');
 renderSelector();
 if(typeof showPage==='function')showPage('page-dashboard');
 return true;
}
function show2026(){
 if(!children.length||nativeOnly||S.user?.role!=='parent'||!S.user.anak?.length)return false;
 $('page-dashboard')?.classList.remove('native-parent-2027-view');
 const nativePanel=$('native-parent-2027-inline');if(nativePanel)nativePanel.hidden=true;
 S.paymentSession='2026';
 renderSelector();
 const child=S.user.anak[S.anakIdx]||S.user.anak[0];
 if(typeof loadDashboard==='function')loadDashboard(S.user.email,child.namaMurid||'',child.tarikhDaftar||'');
 return true;
}
async function afterLegacyLogin(email,pin,open2027=false){
 const user=typeof S==='undefined'?null:S.user;
 if(!enabled||user?.role!=='parent'||user.nativeOnly||normalEmail(user.email)!==normalEmail(email)||
    checkStatus==='checking')return;

 const request=++requestId;
 checkStatus='checking';
 renderSelector();
 const result=await lookup(email,pin);
 if(request!==requestId||S.user!==user)return;

 checkStatus=result.status;
 if(result.status==='verified'){
  children=result.children;tunggakan2026=result.tunggakan2026||null;receipts2027=result.receipts2027||[];
  renderReferral(result.referral);
  saveEligibleIndices(eligibleLegacyIndices(children),nativeOtherChildEligible(children));
  activeIndex=0;
  promptOpen=false;
  if(open2027){
   if(show2027())return;
   checkStatus='denied';
  }
 }else if(!open2027&&result.status==='denied'){
  // At fresh Legacy login the same PIN was just checked; no approved Native match.
  saveEligibleIndices([]);
 }
 renderSelector();
 if(open2027)$('native-session-pin')?.focus();
}

async function tryNativeOnly(email,pin){
 const request=++requestId;
 const result=await lookup(email,pin);
 if(request!==requestId||S.user||!$('page-login')?.classList.contains('active'))return 'cancelled';
 if(result.status==='withdrawn'){if(typeof showErr==='function')showErr('err-login',result.message);return 'cancelled';}
 if(result.status!=='verified')return result.status;

 try{sessionStorage.removeItem('upkk_session');localStorage.removeItem('upkk_session');}catch(_){}
 children=result.children;tunggakan2026=result.tunggakan2026||null;receipts2027=result.receipts2027||[];
 nativeOnly=true;
 activeIndex=0;
 const guardian=String(result.guardianName||children[0]?.guardianName||'').trim();
 S.user={success:true,role:'parent',email:normalEmail(email),namaIbuBapa:guardian,anak:children.map(c=>({namaMurid:c.studentName,tarikhDaftar:''})),nativeOnly:true};
 S.anakIdx=0;
 if($('d-penjaga'))$('d-penjaga').textContent=guardian||'Nama penjaga belum tersedia';
 renderReferral(result.referral);
 show2027();
 return 'verified';
}

window.UPKKParentExistingV2=Object.freeze({afterLegacyLogin,tryNativeOnly,renderSelector,show2027,show2026,clear,showReceipts});
})();
