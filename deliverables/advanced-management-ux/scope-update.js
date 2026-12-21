/* 当前需求仅沿用收益池规则，独立分成退出本次范围。 */
(()=>{
const page=location.pathname.split('/').pop();
if(page==='index.html'){
 const prior=render;render=function(){state.ruleType='pool';prior();document.getElementById('ruleSelector').hidden=true;document.getElementById('ruleSelector').style.display='none';document.getElementById('bonusRow').hidden=true;document.getElementById('inheritedRule').textContent=state.role==='member'?'分成比例跟随所属小组长，无法单独修改。':'';};
 Object.keys(templates).forEach(k=>{if(templates[k].ruleType!=='pool')delete templates[k]});renderTemplates();render();
}
if(page==='team-templates.html'){
 const oldFields=fields;fields=function(t){return oldFields({...t,ruleType:'pool',poolMemberRate:t.ruleType==='pool'?t.poolMemberRate:''})};
 const form=templateForm;templateForm=function(i){form(i);let type=document.getElementById('templateRule');type.value='pool';type.closest('.card').style.display='none';document.getElementById('templateBonusRow').hidden=true;document.getElementById('memberLabel').textContent='组员分成比例';document.getElementById('member').value=i<0?'':templates[i]?.poolMemberRate??'';bindCalc();};
 const summary=ruleSummary;ruleSummary=function(t){if(t.ruleType!=='pool')return '<p class="muted">旧版独立分成演示模板，不适用于本次需求，请重新创建收益池模板。</p>';return summary(t)};
 templates=templates.filter(t=>t.ruleType==='pool');render();
}
})();
