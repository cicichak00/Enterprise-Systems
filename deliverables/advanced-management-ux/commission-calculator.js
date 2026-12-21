(()=>{
if(typeof state!=='undefined')return;
const sheet=document.createElement('dialog');
sheet.className='commission-sheet';
sheet.setAttribute('aria-labelledby','calcHeading');
sheet.innerHTML=`
<div class="calc-handle"></div>
<div class="calc-title"><b id="calcHeading">分成计算器</b><button id="calcClose" aria-label="关闭">×</button></div>
<div class="calc-body">
  <section class="calc-module calc-summary">
    <h4>预计分成结果<span>单位：元</span></h4>
    <div id="calcResult" aria-live="polite"></div>
    <div class="trial-row">
      <label>可分配收益<span><input id="calcAmount" type="number" inputmode="decimal" min="0" step=".01">元</span></label>
      <div id="calcQuick">${[100,500,1000].map(n=>`<button data-amount="${n}" aria-label="试算${n}元">${n}</button>`).join('')}</div>
    </div>
  </section>
  <section class="rates">
    <label>团队分成比例<span><input id="poolA" type="number" inputmode="numeric" min="0" max="100" placeholder="请输入">%</span></label>
    <label>组员分成比例<span><input id="poolB" type="number" inputmode="numeric" min="0" max="100" placeholder="请输入">%</span></label>
    <div id="splitNote" aria-live="polite"></div>
  </section>
</div>
<div class="calc-actions"><button id="calcReset">重置</button><button id="calcFill">填入当前配置</button></div>`;
document.body.append(sheet);
const q=id=>sheet.querySelector('#'+id);
const money=n=>(n/100).toFixed(2);
function compute(){
  const amount=q('calcAmount').valueAsNumber;
  const a=q('poolA').valueAsNumber,b=q('poolB').valueAsNumber;
  const cents=Math.round(amount*100);
  const validAmount=Number.isSafeInteger(cents)&&amount>=0;
  const rate=n=>Number.isInteger(n)&&n>=0&&n<=100;
  const ready=validAmount&&rate(a),complete=ready&&rate(b);
  const team=Math.floor(cents*a/100),owner=cents-team;
  const member=Math.floor(team*b/100),leader=team-member;
  q('calcQuick').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.amount===amount));
  const invalid=['poolA','poolB'].find(id=>{
    const field=q(id);
    return field.validity.badInput || (field.value!==''&&!rate(field.valueAsNumber));
  });
  const note=q('splitNote');
  note.classList.toggle('error',!!invalid||!validAmount);
  note.textContent=!validAmount?'请输入有效的可分配收益。':invalid?
    (invalid==='poolA'?'团队':'组员')+'分成比例须为 0～100 的整数。':
    ready?`组员从团队的 ${money(team)} 元中分成，剩余归组长。`:
    '组员出单时，按团队所得分成，剩余归组长。';
  q('calcFill').disabled=!complete;
  const show=(value,valid)=>valid?money(value):'—';
  q('calcResult').innerHTML=`<table aria-label="两种出单情况下各方预计所得（元）">
    <thead><tr><th>出单方</th><th>企业主</th><th>组长</th><th>组员</th></tr></thead>
    <tbody><tr><th scope="row">组长出单</th><td>${show(owner,ready)}</td><td class="earned">${show(team,ready)}</td><td aria-label="不参与">—</td></tr>
    <tr><th scope="row">组员出单</th><td>${show(owner,ready)}</td><td>${show(leader,complete)}</td><td class="earned">${show(member,complete)}</td></tr></tbody></table>`;

}
function open(){
  q('calcAmount').value=100;
  q('poolA').value=document.getElementById('own').value;
  q('poolB').value=document.getElementById('member').value;
  compute();
  sheet.showModal();
  sheet.querySelector('.calc-body').scrollTop=0;
}
sheet.oninput=compute;
q('calcFill').onclick=()=>{
  document.getElementById('templateRule').value='pool';
  document.getElementById('own').value=q('poolA').valueAsNumber;
  document.getElementById('member').value=q('poolB').valueAsNumber;
  document.getElementById('bonus').value='';
  bindCalc();
  sheet.close();
};
q('calcClose').onclick=()=>sheet.close();q('calcReset').onclick=()=>{q('calcAmount').value=100;q('poolA').value=q('poolB').value='';compute()};q('calcQuick').onclick=e=>{if(e.target.dataset.amount){q('calcAmount').value=e.target.dataset.amount;compute()}};sheet.onclick=e=>{if(e.target===sheet)sheet.close()};let touchY;sheet.querySelector('.calc-handle').ontouchstart=e=>touchY=e.touches[0].clientY;sheet.querySelector('.calc-handle').ontouchend=e=>{if(e.changedTouches[0].clientY-touchY>45)sheet.close()};sheet.onfocusin=e=>setTimeout(()=>e.target.scrollIntoView({block:'nearest',behavior:'smooth'}),200);
function attach(){if(typeof state!=='undefined')return;let advanced=false,target=advanced?document.getElementById('ruleSelector'):document.getElementById('templateRule')?.closest('.card');if(!target)return;let existing=document.getElementById('openCommissionCalc');if(existing){existing.hidden=advanced&&state.role!=='leader';if(!advanced){let top=document.querySelector('.template-basic-module');if(top&&existing.parentElement!==top)top.append(existing);document.querySelectorAll('.template-calculator-trigger').forEach(b=>b.remove())}return}let b=document.createElement('button');b.id='openCommissionCalc';b.type='button';b.textContent='分成计算器';b.onclick=open;if(advanced){target.after(b);b.hidden=state.role!=='leader'}else (document.querySelector('.template-basic-module')||target).append(b)}new MutationObserver(attach).observe(document.getElementById('app')||document.querySelector('main'),{childList:true,subtree:true});attach();let style=document.createElement('style');style.textContent=`
#openCommissionCalc{font-size:12px;color:#7669c3;margin:5px 0}
.commission-sheet{position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,430px);max-width:100%;padding:0;border:0;border-radius:24px 24px 0 0;overflow:hidden;background:white;color:#222840;box-shadow:0 -8px 48px #1b204422;font-variant-numeric:tabular-nums}
.commission-sheet[open]{display:flex;flex-direction:column;max-height:min(90dvh,var(--calc-visible-height,90dvh))}
.commission-sheet::backdrop{background:#161d385e;backdrop-filter:blur(3px)}
.calc-handle{flex:none;height:20px;cursor:grab;touch-action:none}
.calc-handle:after{content:'';display:block;background:#d8dae5;width:34px;height:4px;border-radius:6px;margin:8px auto}
.calc-title,.calc-actions,.trial-row,.calc-body label,.calc-body h4{display:flex;align-items:center;justify-content:space-between}
.calc-title{padding:0 18px 13px;flex:none}
.commission-sheet .calc-title b{font-size:18px;letter-spacing:.3px}
#calcClose{padding:0;width:30px;height:30px;min-height:0;border-radius:50%;font:20px/30px system-ui;color:#71788b;background:#f3f4f8;border:0}
.calc-body{overflow:auto;overscroll-behavior:contain;min-height:0;padding:0 18px;scroll-padding:14px}
.calc-summary{background:linear-gradient(115deg,#f1efff,#f4f7ff);padding:13px 14px 8px;border-radius:16px}
.calc-body h4{margin:0 0 6px;font-size:14px;color:#343358}
.calc-body h4 span{color:#727692;font-size:11px;font-weight:400}
.commission-sheet #calcResult{overflow:auto;border-radius:0}
#calcResult table{width:100%;white-space:nowrap;border-collapse:collapse}
#calcResult :is(th,td){text-align:right;padding:5px 0;font-size:12px;font-weight:500;color:#6c718d}
#calcResult th:first-child{text-align:left}
#calcResult tbody th{color:#414661}
#calcResult td{color:#272a48;font-weight:650;font-size:16px}
#calcResult td.earned{color:#6353c9}
#calcResult td[aria-label]{color:#9ca2bb}
.trial-row{margin-top:7px;padding-top:8px;border-top:1px solid #dfdff3;gap:4px;flex-wrap:wrap}
.commission-sheet .trial-row label{color:#636985;font-size:12px;gap:5px}
.calc-body label>span,#calcQuick{display:flex;align-items:center;gap:4px}
.commission-sheet .calc-body input{margin:0!important;box-sizing:border-box;padding:4px 8px!important;text-align:right;width:68px!important;border-radius:8px;background:#f5f6fa;border:1px solid transparent;height:34px;color:#333654}
.calc-body input:focus{outline:2px solid #b9b1ff;background:white}
.calc-body input::-webkit-inner-spin-button{appearance:none}
.commission-sheet .calc-body #calcAmount{font-size:14px!important;font-weight:500;width:65px!important;height:30px;background:#fff}
#calcQuick button{font-size:12px;font-weight:500;color:#6b708b;padding:0 6px;min-height:30px;background:none;border:0;border-radius:7px}
#calcQuick button[aria-pressed=true]{background:#fff;color:#5845bd;box-shadow:0 1px 4px #44457914}
.rates{padding:7px 3px 14px}
.commission-sheet .rates label{font-size:14px;min-height:51px;color:#2c3149}
.rates label+label{border-top:1px solid #f0f1f6}
.rates label>span{gap:7px;color:#717890}
#splitNote{font-size:12px;line-height:1.6;color:#6a7187;margin-top:3px}
#splitNote.error{color:#bc423a}
.calc-actions{flex:none;padding:11px 18px calc(12px + env(safe-area-inset-bottom));gap:10px;border-top:1px solid #eff0f6}
.commission-sheet .calc-actions button{border:0;border-radius:11px;height:44px;font-size:14px}
#calcReset{background:#f2f3f8;color:#555c74;flex:1}
#calcFill{background:linear-gradient(110deg,#8276e0,#6c60cc);color:white;flex:2}
#calcFill:disabled{opacity:.43}
@media(max-width:365px){
.calc-body{padding:0 12px}.calc-summary{padding:10px}
#calcResult td{font-size:14px}#calcQuick button{padding:0 4px}
.commission-sheet .calc-body #calcAmount{width:57px!important}
}
`;
function updateVisibleHeight(){const viewport=window.visualViewport;const height=viewport?viewport.height:window.innerHeight;sheet.style.setProperty('--calc-visible-height',Math.max(120,height-12)+'px');if(viewport){sheet.style.bottom=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px'}}
window.addEventListener('resize',updateVisibleHeight);if(window.visualViewport){window.visualViewport.addEventListener('resize',updateVisibleHeight);window.visualViewport.addEventListener('scroll',updateVisibleHeight)}updateVisibleHeight();
document.head.append(style)})();
