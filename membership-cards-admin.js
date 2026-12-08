(function(){
'use strict';
const $m=id=>document.getElementById(id);
const bucket='gc-advertisements', folder='membership-cards';
const liveBase='https://guruconnnect.in/membership-card.html?id=';
let selectedMember=null, currentToken=null, generated=false;
const escM=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todayM=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const plusYearM=s=>{const d=new Date((s||todayM())+'T12:00:00');d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtM=s=>{if(!s)return '—';const p=String(s).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s};
const normM=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function formatCardNumberM(value){const digits=String(value||'').replace(/\D/g,'').slice(0,16);return digits.replace(/(\d{4})(?=\d)/g,'$1 ').trim()||'---- ---- ---- ----'}
window.formatCardNumberM=formatCardNumberM;
function membersM(){
 try{return (users||[]).filter(u=>['student','tutor'].includes(String(u.role||'').toLowerCase()))}catch(_){return []}
}
function fillMembersM(){
 const q=($m('gcmMemberSearch')?.value||'').trim().toLowerCase(),sel=$m('gcmMember');
 if(!sel)return;
 const prior=sel.value;
 const list=membersM().filter(u=>!q||[u.name,u.full_name,u.email,u.phone,u.mobile,u.public_id,u.member_id,u.student_id,u.tutor_id,u.user_id].some(v=>String(v||'').toLowerCase().includes(q)));
 sel.innerHTML='<option value="">Select registered Student / Tutor</option>'+list.map(u=>'<option value="'+escM(u.user_id||u.id)+'">'+escM(String(u.role||'').toUpperCase()+' · '+(u.full_name||u.name||'Member')+' · '+(u.public_id||u.member_id||u.student_id||u.tutor_id||''))+'</option>').join('');
 if(prior&&list.some(u=>String(u.user_id||u.id)===prior))sel.value=prior;
 if(!list.length)sel.innerHTML='<option value="">No matching registered members found</option>';
}
function memberByIdM(id){return membersM().find(u=>String(u.user_id||u.id)===String(id))||null}
function sayM(t){$m('gcmStatus').textContent=t}
function cardDataM(){
 const role=String($m('gcmCategory').value||'').toLowerCase();
 return {
  name:$m('gcmName').value.trim(), category:role,
  plan:$m('gcmPlan').value, amount:Number($m('gcmAmount').value||0),
  annual:$m('gcmAnnual').checked, from:$m('gcmFrom').value, to:$m('gcmTo').value,
  memberId:$m('gcmMemberPublicId').value.trim(), notes:$m('gcmNotes').value.trim()
 };
}
function eligibilityM(d){
 if(d.category==='tutor')return d.annual&&normM(d.plan).includes('tutorpremium');
 if(d.category==='student')return d.annual&&normM(d.plan).includes('studenthelpline')&&[5000,6000].includes(d.amount);
 return false;
}
function cardMarkupM(d,qrMarkup){
 const tutor=d.category==='tutor',plan=tutor?'TUTOR PREMIUM':'STUDENT PREMIUM';
 const cardNo=formatCardNumberM(d.cardNumber||d.membershipNo);
 const memberType=tutor?'PREMIUM TUTOR MEMBER':'PREMIUM STUDENT MEMBER';
 return '<article class="gcm-card '+(tutor?'tutor':'student')+'" id="gcmCardFace">'+
  '<div class="gcm-top"><div class="gcm-brand"><img class="gcm-brand-logo" src="/R-EMB.webp?v=20261208" alt="Official GURU CONNECT symbol"><span class="gcm-brand-text"><b>GURU CONNECT</b><small>Connecting Mind - Creating Future</small></span></div>'+
  '<div class="gcm-plan"><b>'+plan+'</b><small>'+ (tutor?'PREMIUM TUTOR MEMBER':'PREMIUM STUDENT MEMBER') +'</small></div></div>'+
  '<div class="gcm-main"><div class="gcm-chip" aria-hidden="true"></div><div class="gcm-contactless" aria-hidden="true">)))</div>'+
  '<div class="gcm-premium-label">PREMIUM MEMBERSHIP</div><div class="gcm-number">'+escM(cardNo)+'</div>'+
  '<div class="gcm-qr">'+(qrMarkup||'<span class="gcm-qr-placeholder">QR<br>VERIFY</span>')+'<small>SCAN TO VERIFY</small></div>'+
  '<div class="gcm-holder"><div class="gcm-name">'+escM(d.name||'MEMBER NAME')+'</div><div class="gcm-member-type">'+memberType+'</div></div>'+
  '<div class="gcm-details"><div><small>MEMBER SINCE</small><b>'+fmtM(d.from)+'</b></div><div><small>VALID THRU</small><b>'+fmtM(d.to)+'</b></div></div>'+
  '<div class="gcm-seal"><span>✦</span><b>PREMIUM</b><small>MEMBER</small><span>★ ★ ★</span></div></div>'+
  '<div class="gcm-bottom"><b>GURU CONNECT</b><small>CONNECTING MIND · CREATING FUTURE</small></div></article>';
}
function renderPreviewM(){
 const d=cardDataM();const target=$m('gcmPreview');
 if(!target)return;
 target.innerHTML=cardMarkupM(d,'<span class="gcm-qr-placeholder">QR<br>VERIFY</span>');
}
function syncRoleM(){
 const m=selectedMember,role=String($m('gcmCategory').value||'student');
 $m('gcmPlan').value=role==='tutor'?'TUTOR PREMIUM MEMBERSHIP':'STUDENT HELPLINE MEMBERSHIP';
 $m('gcmAmount').disabled=role==='tutor';
 $m('gcmAmount').value=role==='tutor'?'':($m('gcmAmount').value||'5000');
 renderPreviewM();
}
function newMembershipNoM(role){
 const bytes=new Uint8Array(12);
 crypto.getRandomValues(bytes);
 return '8801'+Array.from(bytes,b=>String(b%10)).join('');
}
function makeQrM(url){
 if(typeof QRCode!=='function')throw new Error('QR library is unavailable. Refresh the Admin Panel and try again.');
 const host=document.createElement('div');new QRCode(host,{text:url,width:300,height:300,correctLevel:QRCode.CorrectLevel.H});
 const canvas=host.querySelector('canvas');
 if(canvas)return canvas.toDataURL('image/png');
 const img=host.querySelector('img');if(img&&img.src)return img.src;
 throw new Error('Could not create the membership QR code.');
}
async function saveCardM(){
 const btn=$m('gcmGenerate');btn.disabled=true;
 try{
  const d=cardDataM(),override=$m('gcmOverride').checked;
  if(!selectedMember)throw new Error('Select a registered Student or Tutor first.');
  if(!d.name||!d.from||!d.to)throw new Error('Member name and both validity dates are required.');
  if(d.to<d.from)throw new Error('Validity end date cannot be earlier than issue date.');
  if(!d.annual&&!override)throw new Error('Only annual plans qualify. Tick Admin Manual Grant if you are intentionally issuing a complimentary / exception card.');
  if(!override&&!$m('gcmPaymentConfirmed').checked)throw new Error('Confirm that the annual membership payment has been received before issuing the card.');
  if(!eligibilityM(d)&&!override)throw new Error(d.category==='student'?'Student cards require an annual Helpline plan of ₹5,000 or ₹6,000.':'Tutor cards require the annual Tutor Premium Membership plan.');
  if(String(selectedMember.role||'').toLowerCase()!==d.category&&!override)throw new Error('The selected member category does not match this membership type. Use Admin Manual Grant only if intentional.');
  const session=(await sb.auth.getSession()).data?.session;
  if(!session)throw new Error('Admin session expired. Please sign in again.');
  const membershipNo=String($m('gcmMembershipNo').value||'').replace(/\D/g,'')||newMembershipNoM(d.category);
  if(!/^\d{16}$/.test(membershipNo))throw new Error('Card number must contain exactly 16 digits.');
  const token=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const record={v:1,token,membershipNo,cardNumber:membershipNo,name:d.name,category:d.category,plan:d.plan,amount:d.amount||null,annual:d.annual,memberId:d.memberId,memberUserId:String(selectedMember.user_id||selectedMember.id||''),from:d.from,to:d.to,status:'ACTIVE',notes:d.notes,adminGrant:override,paymentConfirmed:$m('gcmPaymentConfirmed').checked,eligibleByPlan:eligibilityM(d),createdAt:new Date().toISOString(),createdBy:session.user.email||session.user.id};
  const qr=makeQrM(liveBase+encodeURIComponent(token));
  const path=folder+'/'+token+'.json';
  const up=await sb.storage.from(bucket).upload(path,new Blob([JSON.stringify(record)],{type:'application/json'}),{upsert:false,contentType:'application/json',cacheControl:'no-store'});
  if(up.error)throw up.error;
  currentToken=token;generated=true;
  const card={...record,cardNumber:membershipNo};
  $m('gcmPreview').innerHTML=cardMarkupM(card,'<img alt="Membership verification QR" src="'+qr+'">');
  $m('gcmMembershipNo').value=formatCardNumberM(membershipNo);
  $m('gcmLiveLink').value=liveBase+token;
  $m('gcmLiveLinkWrap').hidden=false;
  $m('gcmPrint').disabled=false;$m('gcmCopy').disabled=false;
  sayM('✓ Membership card generated and saved. QR opens the live membership verification page. Admin grant: '+(override?'YES':'NO')+'.');
  await loadRecordsM();
 }catch(e){sayM('Membership card generation failed: '+(e.message||e));}
 finally{btn.disabled=false}
}
async function loadRecordsM(){
 const box=$m('gcmRecords');if(!box)return;
 box.innerHTML='<div class="empty">Loading membership cards…</div>';
 try{
  const q=await sb.storage.from(bucket).list(folder,{limit:1000,sortBy:{column:'created_at',order:'desc'}});
  if(q.error)throw q.error;
  const files=(q.data||[]).filter(f=>/\.json$/i.test(f.name||''));
  if(!files.length){box.innerHTML='<div class="empty">No premium membership cards generated yet.</div>';return}
  const rows=[];
  for(const f of files){try{const dl=await sb.storage.from(bucket).download(folder+'/'+f.name);if(dl.error)continue;const d=JSON.parse(await dl.data.text());rows.push(d)}catch(_){}}
  box.innerHTML=rows.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).map(d=>'<article class="gcm-record"><div><b>'+escM(d.name)+'</b><small>'+escM(d.category.toUpperCase())+' · '+escM(formatCardNumberM(d.cardNumber||d.membershipNo))+' · '+escM(d.plan)+' · '+escM(d.status)+'</small><small>Valid: '+fmtM(d.from)+' – '+fmtM(d.to)+'</small></div><div class="gcm-record-actions"><button type="button" data-gcm-view="'+escM(d.token)+'">LIVE VERIFY</button><button type="button" data-gcm-revoke="'+escM(d.token)+'">REVOKE</button><button type="button" data-gcm-delete="'+escM(d.token)+'" style="background:#a51d2d;color:#fff;border:1px solid #a51d2d">DELETE</button></div></article>').join('');
  box.querySelectorAll('[data-gcm-view]').forEach(b=>b.onclick=()=>window.open(liveBase+encodeURIComponent(b.dataset.gcmView),'_blank','noopener'));
  box.querySelectorAll('[data-gcm-revoke]').forEach(b=>b.onclick=async()=>{if(!confirm('Revoke this membership card? Its live QR will immediately show REVOKED.'))return;b.disabled=true;try{const path=folder+'/'+b.dataset.gcmRevoke+'.json';const dl=await sb.storage.from(bucket).download(path);if(dl.error)throw dl.error;const d=JSON.parse(await dl.data.text());d.status='REVOKED';d.revokedAt=new Date().toISOString();const up=await sb.storage.from(bucket).update(path,new Blob([JSON.stringify(d)],{type:'application/json'}),{upsert:true,contentType:'application/json',cacheControl:'no-store'});if(up.error)throw up.error;sayM('Membership revoked. QR verification will now show REVOKED.');await loadRecordsM()}catch(e){sayM('Could not revoke membership: '+e.message);b.disabled=false}});
   box.querySelectorAll('[data-gcm-delete]').forEach(b=>b.onclick=async()=>{const token=b.dataset.gcmDelete;if(!confirm('PERMANENTLY DELETE this membership card? Its digital QR verification will no longer find this card. This action cannot be undone.'))return;b.disabled=true;try{const path=folder+'/'+token+'.json';const rm=await sb.storage.from(bucket).remove([path]);if(rm.error)throw rm.error;sayM('Membership card permanently deleted. Its QR verification record has been removed.');await loadRecordsM()}catch(e){sayM('Could not delete membership card: '+(e.message||e));b.disabled=false}});
 }catch(e){box.innerHTML='<div class="empty">Could not load membership register: '+escM(e.message||e)+'</div>'}
}
function printCardM(){
 const card=$m('gcmPreview').querySelector('.gcm-card');if(!card||!generated){sayM('Generate a membership card before printing.');return}
 const qrImg=card.querySelector('.gcm-qr img');if(!qrImg){sayM('Membership QR is not ready.');return}
 const html='<!doctype html><html><head><meta charset="utf-8"><title>GURU CONNECT Membership Card</title><style>'+document.querySelector('#gcmAdminStyles').textContent+'@page{size:86mm 54mm;margin:0}body{margin:0;padding:0;background:#fff}.gcm-card{width:86mm!important;height:54mm!important;aspect-ratio:auto!important;margin:0!important;box-shadow:none!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.gcm-main{height:37mm!important}.gcm-top{height:12mm!important}.gcm-bottom{height:5mm!important}</style></head><body>'+card.outerHTML+'<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>';
 const w=window.open('','_blank','width=1000,height=700');if(!w){sayM('Allow pop-ups to print the membership card.');return}w.document.open();w.document.write(html);w.document.close();
}
function initM(){
 if(!$m('gcmMember'))return;
 $m('gcmMemberSearch').addEventListener('input',fillMembersM);
 $m('gcmMember').addEventListener('focus',fillMembersM);
 document.querySelector('[data-sec="membership"]')?.addEventListener('click',()=>setTimeout(fillMembersM,0));
 $m('gcmMember').addEventListener('change',()=>{
  selectedMember=memberByIdM($m('gcmMember').value);
  if(!selectedMember){renderPreviewM();return}
  const role=String(selectedMember.role||'student').toLowerCase();
  $m('gcmCategory').value=role;
  $m('gcmName').value=selectedMember.full_name||selectedMember.name||'';
  $m('gcmMemberPublicId').value=selectedMember.public_id||selectedMember.member_id||selectedMember.student_id||selectedMember.tutor_id||'';
  $m('gcmAmount').value=role==='student'?'5000':'';
  $m('gcmAnnual').checked=true;
  syncRoleM();
 });
 $m('gcmCategory').addEventListener('change',syncRoleM);
 ['gcmName','gcmPlan','gcmAmount','gcmFrom','gcmTo','gcmMembershipNo','gcmNotes'].forEach(id=>$m(id).addEventListener('input',renderPreviewM));
 $m('gcmFrom').value=todayM();$m('gcmTo').value=plusYearM(todayM());
 $m('gcmGenerate').addEventListener('click',saveCardM);
 $m('gcmRecordsRefresh').addEventListener('click',loadRecordsM);
 $m('gcmPrint').addEventListener('click',printCardM);
 $m('gcmCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($m('gcmLiveLink').value);sayM('Live membership link copied.')}catch(_){$m('gcmLiveLink').select();document.execCommand('copy');sayM('Live membership link copied.')}});
 $m('gcmReset').addEventListener('click',()=>{selectedMember=null;currentToken=null;generated=false;$m('gcmMemberSearch').value='';$m('gcmMember').value='';['gcmName','gcmMemberPublicId','gcmMembershipNo','gcmNotes','gcmLiveLink'].forEach(id=>$m(id).value='');$m('gcmCategory').value='tutor';$m('gcmPlan').value='TUTOR PREMIUM MEMBERSHIP';$m('gcmAmount').value='';$m('gcmAnnual').checked=true;$m('gcmFrom').value=todayM();$m('gcmTo').value=plusYearM(todayM());$m('gcmOverride').checked=false;$m('gcmPaymentConfirmed').checked=false;$m('gcmLiveLinkWrap').hidden=true;$m('gcmPrint').disabled=true;$m('gcmCopy').disabled=true;fillMembersM();renderPreviewM();sayM('Select a member, confirm the annual plan and generate the card.')});
 $m('gcmOverride').addEventListener('change',()=>sayM($m('gcmOverride').checked?'Admin manual grant enabled. This exception will be recorded in the membership record.':'Manual grant disabled. Standard plan eligibility applies.'));
 fillMembersM();renderPreviewM();
}
window.gcMembershipRefreshMembers=fillMembersM;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initM);else initM();
})();