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
  '<div class="gcm-details"><div><small>MEMBER SINCE:</small><b>'+fmtM(d.from).slice(-4)+'</b></div><div><small>VALID THRU:</small><b>'+fmtM(d.to).slice(3)+'</b></div><div><small>VALIDITY:</small><b>'+fmtM(d.from)+' - '+fmtM(d.to)+'</b></div></div>'+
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
 const html='<!doctype html><html><head><meta charset="utf-8"><title>GURU CONNECT Membership Card</title><style>'+(document.querySelector('#gcmAdminStyles')?.textContent||'')+(document.querySelector('#gcmPremiumReferenceDesign')?.textContent||'')+'@page{size:86mm 54mm;margin:0}body{margin:0;padding:0;background:#fff}.gcm-card{width:86mm!important;height:54mm!important;aspect-ratio:auto!important;margin:0!important;box-shadow:none!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.gcm-main{height:37mm!important}.gcm-top{height:12mm!important}.gcm-bottom{height:5mm!important}</style></head><body>'+card.outerHTML+'<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>';
 const w=window.open('','_blank','width=1000,height=700');if(!w){sayM('Allow pop-ups to print the membership card.');return}w.document.open();w.document.write(html);w.document.close();
}
function injectMembershipDesignM(){if(document.getElementById('gcmPremiumReferenceDesign'))return;const s=document.createElement('style');s.id='gcmPremiumReferenceDesign';s.textContent="\n.gcm-card{--card-a:#07538b;--card-b:#0878b8;--card-c:#043b70;width:100%;aspect-ratio:1.586;border-radius:22px;overflow:hidden;position:relative;color:#eef5fb;border:7px solid #aeb8c2;outline:1px solid #f7fbff;box-shadow:0 20px 42px rgba(0,0,0,.27),inset 0 0 0 2px rgba(255,255,255,.7);background:radial-gradient(ellipse at 76% 35%,rgba(88,190,239,.28),transparent 35%),linear-gradient(115deg,var(--card-a),var(--card-b) 54%,var(--card-c));display:flex;flex-direction:column;isolation:isolate}\n.gcm-card.student{--card-a:#8e0712;--card-b:#c90e1d;--card-c:#760711}\n.gcm-card:before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.9;background:radial-gradient(circle at 72% 9%,#fff9 0 1px,transparent 5px),radial-gradient(circle at 88% 18%,#fff9 0 2px,transparent 6px),radial-gradient(circle at 79% 43%,#fff9 0 2px,transparent 6px),radial-gradient(circle at 96% 56%,#fff9 0 2px,transparent 6px),linear-gradient(58deg,transparent 0 57%,rgba(255,255,255,.8) 57.1%,transparent 57.4%),linear-gradient(112deg,transparent 0 69%,rgba(255,255,255,.65) 69.1%,transparent 69.4%),linear-gradient(145deg,transparent 0 78%,rgba(255,255,255,.55) 78.1%,transparent 78.4%),repeating-radial-gradient(ellipse at 0% 88%,transparent 0 9px,rgba(255,255,255,.16) 10px 11px,transparent 12px 19px)}\n.gcm-card:after{content:\"\";position:absolute;inset:5px;border:1px solid rgba(255,255,255,.78);border-radius:15px;pointer-events:none;z-index:7;box-shadow:inset 0 0 0 1px rgba(25,45,65,.25)}\n.gcm-top{height:27%;flex:0 0 27%;display:flex;align-items:center;justify-content:space-between;padding:2.6% 4%;position:relative;z-index:2;border:0;background:linear-gradient(90deg,rgba(0,0,0,.12),rgba(255,255,255,.04))}\n.gcm-brand{width:60%;gap:10px}.gcm-brand-logo{width:clamp(34px,6.3vw,62px);height:clamp(34px,6.3vw,62px);border-radius:50%;background:radial-gradient(circle,#0b63b5,#062d67);box-shadow:0 3px 10px #001a3b99}\n.gcm-brand-text{color:#e6edf3;text-shadow:0 2px 3px #00152c}.gcm-brand-text b{font-size:clamp(10px,1.7vw,19px);letter-spacing:.02em;text-shadow:0 2px 2px #0009}.gcm-brand-text small{font-size:clamp(6px,.88vw,10px);font-weight:650;letter-spacing:0;color:#dce6ef}\n.gcm-plan{min-width:30%;max-width:39%;padding:6px 9px;border-radius:5px;background:linear-gradient(135deg,#fff,#aeb6bc 36%,#f7f8f8 58%,#929ba2);border:2px solid #eef2f4;box-shadow:0 3px 8px #0008,inset 0 0 0 1px #626b72;color:#20272c}\n.gcm-plan b{font-size:clamp(8px,1.3vw,15px);letter-spacing:.015em;color:#20272c}.gcm-plan small{font-size:clamp(5px,.72vw,8px);letter-spacing:.015em;color:#20272c}\n.gcm-main{height:73%;flex:1;position:relative;padding:0 4%;z-index:1}\n.gcm-chip{left:9%;top:18%;width:13%;height:24%;border-radius:8px;background:linear-gradient(135deg,#f3f0e5,#aeb4b5 42%,#f9f8ef 68%,#7e878b);border:2px solid #333b40;box-shadow:0 3px 7px #0008,inset 0 0 0 1px #fff}\n.gcm-chip:before,.gcm-chip:after{content:\"\";position:absolute;left:33%;top:0;height:100%;width:33%;border-left:1px solid #596168;border-right:1px solid #596168}\n.gcm-chip:after{left:0;top:33%;width:100%;height:33%;border:0;border-top:1px solid #596168;border-bottom:1px solid #596168}\n.gcm-contactless{left:23%;top:23%;font-size:clamp(17px,2.8vw,29px);color:#dce4e8;letter-spacing:-.18em;transform:none;text-shadow:0 2px 2px #0009}\n.gcm-premium-label{left:37%;top:17%;font-size:clamp(13px,2.15vw,25px);letter-spacing:.025em;color:#e8edf1;text-shadow:0 3px 2px #000b,0 0 4px #fff;font-weight:950}\n.gcm-number{left:9%;top:49%;width:82%;font-family:\"Arial\",sans-serif;font-size:clamp(16px,2.9vw,32px);font-weight:900;letter-spacing:.12em;color:#e8edf2;text-shadow:0 2px 1px #26313a,0 4px 3px #000b,0 -1px 1px #fff;white-space:nowrap}\n.gcm-qr{right:4%;top:31%;width:9.5%;padding:3px;background:#fff;border:2px solid #aeb8c2;border-radius:3px;z-index:4}\n.gcm-qr img{display:block;width:100%;aspect-ratio:1;object-fit:contain}.gcm-qr small{font-size:clamp(4px,.55vw,6px);color:#20272c;white-space:nowrap}\n.gcm-qr-placeholder{display:grid;place-items:center;aspect-ratio:1;background:#fff;color:#111;font-size:clamp(5px,.7vw,8px);font-weight:950}\n.gcm-holder{left:9%;bottom:8%;max-width:65%;z-index:3}.gcm-name{font-size:clamp(12px,2vw,22px);letter-spacing:.025em;color:#edf2f5;text-shadow:0 2px 2px #000b,0 0 3px #fff;font-weight:950}.gcm-member-type{font-size:clamp(7px,.95vw,10px);letter-spacing:.045em;color:#dce4e9;text-shadow:0 1px 2px #000}\n.gcm-details{left:9%;bottom:1.5%;width:78%;gap:3%;z-index:3}.gcm-details small{font-size:clamp(5px,.7vw,8px);color:#d9e1e6}.gcm-details b{font-size:clamp(7px,1vw,11px);color:#f3f5f6;text-shadow:0 1px 2px #000;white-space:nowrap}\n.gcm-seal{right:4%;bottom:7%;width:15%;z-index:4;background:radial-gradient(circle,#1b4e7a 0 42%,#dce2e5 43% 49%,#fff 50% 55%,#7e898f 56% 63%,#f7f8f8 64% 69%,#657078 70% 74%,transparent 75%);color:#fff}\n.gcm-card.student .gcm-seal{background:radial-gradient(circle,#8b101b 0 42%,#dce2e5 43% 49%,#fff 50% 55%,#7e898f 56% 63%,#f7f8f8 64% 69%,#657078 70% 74%,transparent 75%)}\n.gcm-seal b{font-size:clamp(6px,.88vw,10px)}.gcm-bottom{display:none}\n.gcm-main:after{content:\"\";position:absolute;right:-1%;bottom:-1%;width:23%;height:22%;z-index:2;pointer-events:none;background:linear-gradient(145deg,transparent 0 35%,#fff 36% 39%,#9da7ad 40% 44%,#fff 45% 49%,transparent 50%);clip-path:polygon(38% 0,100% 0,100% 100%,0 100%)}\n@media(max-width:560px){.gcm-card{border-radius:12px;border-width:4px}.gcm-number{font-size:clamp(10px,2.1vw,18px);letter-spacing:.05em}.gcm-plan{padding:4px 5px}.gcm-brand{gap:5px}}\n@media(max-width:390px){.gcm-number{font-size:9px}.gcm-name{font-size:10px}.gcm-plan b{font-size:7px}.gcm-plan small{font-size:5px}}\n";document.head.appendChild(s)}
function initM(){
 injectMembershipDesignM();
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