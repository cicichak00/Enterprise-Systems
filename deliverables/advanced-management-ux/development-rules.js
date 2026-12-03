/* 本需求开发约定；表名为逻辑名称，落地时按现有库规范映射。 */
const ruleDocs = {
fe: `
<h3>1. 范围与角色</h3>
<p>操作者为企业主。入口：运营中心→员工管理→员工设置→进阶管理；我的→团队模板设置；进阶管理→前往设置。返回模板列表的来源页，保留员工ID和未保存草稿。前往模板设置属于子流程，不提交员工配置。</p>
<table><tr><th>员工状态</th><th>显示与限制</th></tr><tr><td>未设置</td><td>身份不选中，比例为空，权限关闭。显示身份选择；未选择不能提交。空值不能当作0%。</td></tr><tr><td>小组长</td><td>显示置顶模板、分成方式、对应比例、权限、关联组员。无组员也可保存。已有组员的组长禁止直接转组员，须先解除关联并保存。</td></tr><tr><td>组员</td><td>先选择所属组长，展示团队分成方式、映射比例与三方金额，只读。隐藏模板、管理权限和组长配置。更换组长重新请求配置；未选、请求失败或组长失效不能保存。</td></tr></table>
<h3>2. 分成字段与明确示例</h3>
<p>所有金额示例基数为订单“可分配收益”100元，不是订单成交金额。企业主比例由系统计算，不可输入。统一允许0—100%，仅限整数；拒绝负数、超过100、非数字和超过整数，不静默截断。</p>
<table><tr><th>方式</th><th>前端字段</th><th>计算与示例</th></tr><tr><td>收益池 pool</td><td>A：组长分成比例；B：组员占收益池比例。隐藏独立分成的组长奖励字段。</td><td>组长出单：组长100×A，企业100×(1−A)。组员出单：池100×A，组员池×B，组长池×(1−B)，企业100−池。A=60%、B=50%：组长出单60/40元；组员出单组员30、组长30、企业40元。</td></tr><tr><td>独立 independent</td><td>A：组长本人出单比例；C：组员出单时组员比例；D：组员出单时组长比例。限制C+D≤100%。</td><td>组长出单：组长100×A、企业剩余。组员出单：组员100×C、组长100×D、企业100×(1−C−D)。A=80%、C=50%、D=10%：组长出单80/20元；组员出单50/10/40元。</td></tr></table>
<table><tr><th>边界</th><th>必须得到的结果（100元）</th></tr><tr><td>池A=0%、B任意</td><td>组长与组员均0，企业100。B仍须明确填写，不能默认为0。</td></tr><tr><td>池A=60%、B=100%</td><td>组员出单：组员60、组长0、企业40。</td></tr><tr><td>池A=60%、B=0%</td><td>组员出单：组员0、组长60、企业40。</td></tr><tr><td>独立C=0%、D=0%</td><td>组员出单：企业100；不影响A决定的组长本人订单。</td></tr><tr><td>独立C=80%、D=20% / D=21%</td><td>前者企业0，可保存；后者合计101%，标红并阻止提交。</td></tr></table>
<h3>3. 类型切换与模板应用</h3>
<p>手动切换方式：若比例已有填写，确认“切换将清空分成比例”；取消保持原配置，确认清空类型专属比例，身份、关联和权限不变。不可将池内B直接解释成订单比例C。</p>
<p>模板卡片标明类型、两种出单金额及权限。点击同类型模板，填入比例和权限草稿；跨类型模板先确认覆盖方式、比例及权限。取消不改变任何字段。两种操作均不改变身份、组员名单或所属组长，不立即生效。手工改比例或权限后去掉“已选”高亮，但保留来源信息，并标记“基于模板调整”。</p>
<p>仅显示本企业、未删除、已置顶模板，最多5个。空列表或均未置顶显示：在「设置模板」中置顶团队模板，即可在此快捷使用。模板编辑、取消置顶或删除不更新已保存的员工配置。</p>
<h3>4. 权限和归属</h3>
<p>查看链接依赖查看组员数据。关闭数据权限时同时关闭链接权限，并在保存摘要列为关闭权限。邀请权限单独控制。只针对当前组长名下组员授权；隐藏按钮不是后端授权依据。</p>
<p>候选成员仅同企业、在职、未归属其他团队的普通员工；候选组长仅同企业在职有效组长。禁止自关联、重复选择、组长作为另一组组员。名单多时显示人数和前3名，完整名单在滚动弹窗查看。解除组员时需明确“恢复普通员工，恢复解除前的普通员工配置”；无可恢复配置则阻止解除并要求先补齐普通员工分成，不自动填0。</p>
<h3>5. 保存与风险弹窗</h3>
<p>未变化提示无需保存；字段不完整或不合法定位到字段；提交时禁用按钮防重复。摘要显示员工、变更身份、归属人数/组长、分成方式、两种订单实际分配、新增/关闭权限，逐项前后值折叠。方式改变或归属改变时提示影响对象和“仅新订单使用新规则”。确认后调用保存，成功才清草稿并更新员工入口身份；失败保留草稿。</p>
<p>删除未用模板也需确认。已用模板提示“该模板正在使用中，是否删除？”并显示使用人数/历史使用次数；明确已保存配置、应用记录及历史订单均保留。取消无变化；成功移出列表和快捷区。不要在前端仅凭当前列表判断是否已用。</p>
<h3>6. 并发、失败与路径</h3>
<p>保存带config_version、team_version、template_id/version。409配置冲突：保留本地草稿，提示刷新后核对，禁止静默覆盖；模板被删/版本变更：提示重新选择或明确改为手动配置后重新核对；组长失效/成员已归属：标出具体人员并要求重新选择。403无权限：禁止提交；网络失败显示重试，不伪报成功。</p>
<p>普通返回有未保存变更时确认放弃；确认放弃清除当前员工草稿。编辑/新增模板返回模板列表；列表返回实际来源。切换员工不可复用另一员工草稿。模拟数据重置仅作用于本需求，必须先确认。</p>
<h3>7. 来源展示与验收</h3>
<p>已保存配置展示来源：手动 / 模板名称、模板版本、应用时间、操作者；手动调整后标识“基于模板调整”。模板删除后名称及版本仍从应用快照展示，标记“模板已删除”，不能展示为空或跳转失败。配置历史可查看每次前后值及关联版本；历史订单展示实际使用的配置版本和分配金额。</p>
<p class="hint">以上为实现及验收约定。当前原型覆盖主操作，不代表并发异常、服务端授权、历史明细与真实订单结算已实现。</p>`,
be: `
<h3>1. 类型、字段及兼容</h3>
<p>统一枚举rule_type=pool/independent。旧进阶管理缺省pool；旧模板若原字段是订单直接比例则标记independent，不能按名称默认为pool。迁移前核对原算法并生成迁移记录，遇到缺失/不合法数据进入待处理清单，不推算为0。</p>
<table><tr><th>类型</th><th>有效字段</th><th>校验</th></tr><tr><td>pool</td><td>leader_rate A、member_pool_rate B</td><td>A/B必填，各0—100，仅限整数。C/D为空。</td></tr><tr><td>independent</td><td>leader_rate A、member_order_rate C、leader_override_rate D</td><td>A/C/D必填，各0—100整数，C+D≤100。B为空。</td></tr></table>
<p>使用整数保存百分比（整数百分比0—100），不使用二进制浮点做账。同一个字段不可同时存池内比例和订单比例。客户端提交与类型不匹配字段应拒绝，不让残留字段参与计算。</p>
<h3>2. 数据表职责与软删除</h3>
<table><tr><th>逻辑表</th><th>必须保留的数据</th></tr><tr><td>team_template（新增）</td><td>id、enterprise_id、name、current_version、pinned_at、deleted_at/by、created_at/by、updated_at/by。删除仅写deleted_at，不物理删除；置顶上限按企业事务校验。</td></tr><tr><td>team_template_version（新增或复用版本机制）</td><td>template_id、version唯一；rule_type、A/B/C/D、权限JSON、内容hash、created_by/at。不可变快照，编辑追加版本。</td></tr><tr><td>employee_advanced_config及版本</td><td>企业、员工、身份、leader_id、rule_type、有效比例、权限、config_version、team_version、effective_at、operator。现有表可扩列；历史用不可变版本或已有配置审计机制保存。</td></tr><tr><td>template_application（新增或复用审计机制）</td><td>application_id、template_id/version、模板名称及内容快照、目标团队/员工、实际保存config_version、actual_config_snapshot、是否手动调整、操作者、时间、request_id。模板快照与实际配置分别保存，禁止只存模板ID。</td></tr><tr><td>team_membership_history</td><td>组长、组员、企业、关系版本、有效起止、变更前普通员工配置版本。归属变化保留旧记录，支持恢复与追溯。</td></tr><tr><td>order_commission_snapshot</td><td>订单、收益基数/币种、订单生效时身份与关系版本、规则类型、比例、三方受益人ID、金额、config_version、application_id、template_id/version（如有）、计算版本及时间。</td></tr></table>
<p>应用记录、模板版本、配置历史、订单快照禁止随模板级联删除。来源链：订单→配置版本→应用记录→模板版本；手动配置来源为manual，不伪造模板。模板被删仍可按企业授权查历史快照。</p>
<h3>3. 统一计算示例与金额精度</h3>
<p>设订单可分配收益R。pool：组长本人订单L=R×A，E=R−L；组员订单池P=R×A，M=P×B，L=P−M，E=R−P。R=100、A=60%、B=50%得M30/L30/E40。</p>
<p>independent：组长本人订单L=R×A、E=R−L；组员订单M=R×C、L=R×D、E=R−M−L。R=100、A=80%、C=50%、D=10%得组长订单80/20，组员订单50/10/40。</p>
<p>金额以最小货币单位处理，约定非负金额向下取整：pool先对P取整，再计算M，L=P−M、E=R−P；independent分别对M/L取整，E取余。R=1分、A=50%、B=50%时pool的P=0，企业1分；始终保证三方之和等于R。零收益可正常落快照；负收益不进入新分成，按退款冲正处理。</p>
<h3>4. 保存事务、授权与归属限制</h3>
<p>服务端校验操作者为本企业主/授权管理员。员工、候选组长、关联组员均同企业在职；单组员只能一名组长；禁止自关联、环、跨企业、组长再挂组长。组长有组员时不可直接转组员。组员提交分成必须匹配当前团队类型/比例，服务端读取团队配置而不是信任前端。</p>
<p>组长保存分成影响其本人及名下组员的新订单。必须生成team_version，成员订单按生效团队版本取值，不能读取成员旧复制比例。解绑恢复原普通配置；无恢复配置时业务校验失败，不能让员工无规则出单。</p>
<p>保存事务包含：锁定/校验配置与归属版本→校验模板版本及未删除状态→写配置新版本→更新成员关系及有效期→写应用记录与审计→提交。任一步失败全部回滚。请求幂等键按企业＋操作者＋request_id唯一，重试不重复生成版本及应用记录。</p>
<h3>5. 模板接口与删除竞态</h3>
<p>列表默认只返回本企业未删除模板，置顶排序稳定。详情返回类型、版本、完整比例、权限、历史使用次数、当前引用员工/团队数。应用只在员工最终保存成功时记录，不在点击模板时记录。</p>
<p>删除预检返回是否使用、使用次数、影响说明及version；确认删除带版本与幂等键。曾经使用也按“已使用”提示，即使当前配置已改。事务内软删除并取消置顶，不撤销员工配置。与应用并发：先删除则拒绝新应用；先应用则提交有效记录，后续删除仍保留。</p>
<p>编辑模板生成新版本，不批量更新团队。客户端旧版本提交返回TEMPLATE_VERSION_CHANGED，并允许用户重新核对；已删除返回TEMPLATE_DELETED。不得暗中将新版本代替原选择。</p>
<h3>6. 新旧订单边界</h3>
<p>以服务端订单创建并生成分成快照时为规则归属点，事务读取有效配置版本。配置生效前订单保留原规则，即使之后审核、结算、补单也不读取当前比例。改身份、归属、模板、分成方式均不能回写历史快照。</p>
<p>退款按原订单实际分配金额冲正，累计冲正不得超过原实分金额；不按新团队或新模板重新算。订单金额修正需形成修订/差额记录，保留原快照和操作原因。历史订单缺快照时需专项迁移，禁止直接用当前配置补算。</p>
<h3>7. 错误码与可核对证据</h3>
<table><tr><th>错误</th><th>返回及处理</th></tr><tr><td>CONFIG_CONFLICT / TEAM_VERSION_CHANGED（409）</td><td>返回当前版本与冲突范围，用户刷新核对后再提交。</td></tr><tr><td>MEMBER_ALREADY_ASSIGNED / LEADER_INVALID</td><td>返回具体人员ID及原因；禁止部分成功。</td></tr><tr><td>RATE_INVALID / RULE_FIELDS_MISMATCH</td><td>返回字段和错误规则，0与空值区别处理。</td></tr><tr><td>FORBIDDEN（403）</td><td>不执行写入，不泄露其他企业模板或员工数据。</td></tr></table>
<p>验收需能从一笔订单反查：谁在何时，用哪个模板版本，为哪个员工/团队保存了哪种规则和实际比例；模板后来被谁编辑或删除；订单最终按哪个配置/关系版本分配给谁多少。手动覆盖也必须保留原模板快照与实际保存值的差异。日志不替代业务快照。</p>
<p class="hint">表名为逻辑职责，已有版本表、审计表可复用；不能因复用而省略来源、不可变快照或软删除。以上接口、迁移与订单行为为正式实现要求。</p>`
};
docs=function(t){docContent.innerHTML=ruleDocs[t];feTab.classList.toggle('active',t==='fe');beTab.classList.toggle('active',t==='be')};
const developmentHighlights={fe:{must:['身份决定配置：组长可配置；组员继承所属团队规则，只读展示。','收益池比例与订单比例不能混用；切换方式、跨类型应用模板必须确认。','模板仅填草稿；最终确认成功后才生效并记录使用来源。'],risk:['0%有效，空值未设置；独立方式组员＋组长不得超过100%。','模板删除不撤销已保存配置；返回、失败及冲突时保护员工草稿。']},be:{must:['旧进阶配置默认pool；独立规则显式标记independent，字段口径不可混用。','模板软删除；模板版本、应用快照、实际配置与订单快照不可级联删除。','配置、成员关系、模板应用与审计同事务保存，并校验版本及幂等。'],risk:['历史订单始终使用原快照，改配置、换组、删除模板均不得回写。','订单必须可反查配置版本、模板版本、操作者及三方实际金额。']}};
docs=function(t){
 const source=document.createElement('div');source.innerHTML=ruleDocs[t];
 const target=document.createElement('div');target.className='structured-docs';
 const intro=document.createElement('div');intro.className='docs-intro';intro.textContent=t==='fe'?'前端 · 页面行为与交互验收':'后端 · 计算、存储与来源追溯';target.append(intro);
 function highlight(title,items,kind){let box=document.createElement('section');box.className='docs-highlight '+kind;let heading=document.createElement('h3');heading.textContent=title;box.append(heading);let list=document.createElement('ul');items.forEach(text=>{let li=document.createElement('li');li.textContent=text;list.append(li)});box.append(list);target.append(box)}
 highlight('必须落实',developmentHighlights[t].must,'must');highlight('风险红线',developmentHighlights[t].risk,'risk');
 const toolbar=document.createElement('div');toolbar.className='docs-toolbar';const caption=document.createElement('b');caption.textContent='详细规则与示例';const toggle=document.createElement('button');toggle.textContent='全部展开';toggle.onclick=()=>{let open=toggle.textContent==='全部展开';target.querySelectorAll('details').forEach(d=>d.open=open);toggle.textContent=open?'全部收起':'全部展开'};toolbar.append(caption,toggle);target.append(toolbar);
 let current=null;Array.from(source.children).forEach(node=>{if(node.tagName==='H3'){current=document.createElement('details');current.className='docs-topic';let summary=document.createElement('summary');summary.textContent=node.textContent;current.append(summary);let content=document.createElement('div');content.className='docs-topic-content';current.append(content);target.append(current)}else if(current){current.lastChild.append(node)}});
 docContent.replaceChildren(target);feTab.classList.toggle('active',t==='fe');beTab.classList.toggle('active',t==='be');
};
const developmentStyle=document.createElement('style');developmentStyle.textContent=`
#drawer{padding:22px 24px;background:#fafbfe}#drawer>div:first-child{position:sticky;top:-22px;background:#fafbfe;z-index:2;padding:10px 0}#drawer>nav{position:sticky;top:34px;background:#fafbfe;z-index:2}.docs-intro{font-size:12px;color:#8c93a5;margin:4px 0 12px}.docs-highlight{padding:13px 15px;border-radius:10px;margin-bottom:10px;background:white;border:1px solid #e5e7f0}.docs-highlight.must{border-left:3px solid #7a70cf;background:#f1efff}.docs-highlight.risk{border-left:3px solid #d49a43;background:#fff8ec}.docs-highlight h3{margin:0 0 7px;font-size:13px}.docs-highlight ul{margin:0;padding-left:17px}.docs-highlight li{font-size:12px;line-height:1.8;margin:4px 0;color:#525a72}.docs-highlight.risk li{color:#886735}.docs-toolbar{display:flex;align-items:center;justify-content:space-between;margin:22px 0 10px;font-size:13px}.docs-toolbar button{font-size:11px;padding:5px 9px}.docs-topic{border:1px solid #e5e8f1;border-radius:9px;background:white;margin-bottom:8px;overflow:hidden}.docs-topic>summary{padding:13px 14px;font-size:13px;font-weight:600;cursor:pointer;color:#424b63}.docs-topic[open]>summary{border-bottom:1px solid #edf0f6;background:#f6f7fc}.docs-topic-content{padding:10px 14px}.docs-topic-content p{font-size:12px;line-height:1.9;margin:8px 0;color:#707a90}.docs-topic-content table{margin:8px 0;font-size:11px;display:block;overflow:auto}.docs-topic-content th{color:#4a5470}.docs-topic-content td{color:#6b758b;min-width:92px}.docs-topic-content .hint{font-size:11px} `;document.head.append(developmentStyle);
ruleDocs.fe='<h3>新增：分成计算器</h3><p>进阶管理（小组长）及模板配置提供底部抽屉，约82%视口。打开复制当前配置，未配置默认收益池、100元；试算与草稿隔离。金额快捷选100/500/1000。关闭、遮罩和下拉拖动条收起不保存；重置恢复100元、组长池50%、组员占池5%。点击填入才回填模式与比例，不自动提交。独立模式输入企业主、组长、组员三方比例，合计不得超过100%，未分配部分明确归企业主。组长本人出单比例单独保留，不被组员订单试算覆盖。收益基数为可分配收益，不是成交金额。输入聚焦滚动避让，抽屉内容可滚动、操作固定底部。</p>'+ruleDocs.fe;
ruleDocs.be='<h3>新增：三方输入及计算器边界</h3><p>计算器为前端试算，不写应用记录、不创建配置版本。独立三方输入需保留企业主输入比例与未分配比例来源，未分配归企业主，最终有效企业比例=100−组员−组长；禁止静默丢失三方原始输入。最终保存仍校验精度、合计和权限。收益池例：R100、A50%、B5%，企业50、组员2.50、组长47.50。组长本人出单不使用组员订单三方比例。</p>'+ruleDocs.be;
// 最新收敛范围：两项需求分别验收，均沿用收益池。
const scopedDocs={
advanced:{fe:`<h3>需求一 · 进阶管理前端</h3><p>重点：身份与关系前置；收益池算法不变；不展示分成计算器。</p><p>未设置身份及比例为空，权限关闭。身份名称和选项同行。小组长优先关联组员，分成与权限折叠摘要；组员先选组长，比例从团队读取，只读展示。已有成员的组长需先解绑并保存后转组员。</p><p>仅两个比例：A组长分成、B组员占池。100元、A50%、B5%时，企业50、组员2.50、组长47.50；组长本人出单50/50。0有效、空值不可提交；每项0—100%，仅限整数。</p><p>保存摘要确认身份、归属、权限、金额；失败保留草稿。权限依赖：关查看数据同步关出单链接。候选仅同企业在职、无冲突人员。模板为可选快捷填入，不是保存前置条件。应用不改身份关系，不自动保存。</p>`,be:`<h3>需求一 · 进阶管理后端</h3><p>不新增结算算法、不新增独立类型。延用现有A/B字段，空值与0分开。收益池P=R×A，组员=P×B，组长=P−组员，企业=R−P。金额按分处理，池和组员向下取整，保证三方总和=R。</p><p>保存事务校验企业权限、在职状态、单组员单组长、禁止自关联及环、配置版本和关系版本；配置、关系与审计同事务。组员提交比例按有效团队配置校验。组长变更新订单读取新团队版本。</p><p>订单保留原配置、关系、受益人和金额快照，后续换组或改比例不回写；退款沿原订单冲正。版本冲突返回409，禁止静默覆盖。旧配置缺值不自动补0。</p>`},
templates:{fe:`<h3>需求二 · 团队模板前端</h3><p>模板只复用现有收益池比例及权限，不承载独立算法。新增名称和比例为空，权限关闭。列表右上角置顶，最多5个；空状态引导创建置顶。</p><p>分成计算器仅模板新增/编辑可用。复制草稿到独立试算，缺比例显示提示不伪造金额；100/500/1000快捷金额；关闭不改表单，填入才回填A/B。自适应高度与键盘避让。</p><p>卡片显示两种出单实际金额。编辑不更新已使用员工。删除须预检：已用提示正在使用、是否删除；说明保留员工配置和使用历史。模板返回来源页，保留员工草稿。</p>`,be:`<h3>需求二 · 团队模板后端</h3><p>新增模板表：id、企业、名称、A/B、权限、当前版本、置顶、创建/更新者时间、deleted_at/by。用户删除为软删除，保留源数据。已有版本审计机制可复用，否则增加版本及应用记录表。</p><p>编辑追加不可变版本；员工最终确认保存成功后写应用记录：模板id/version、名称、原模板快照、实际保存配置、目标员工/团队、config_version、操作者和时间。点击试算/模板时不记成功使用。</p><p>来源链：订单快照→配置版本→模板应用记录→模板版本→模板主体。手动调整分别保留原值与实际值。删除禁止级联清除，来源仍可追溯，已有配置不依赖当前模板取值。</p><p>置顶上限事务校验5个；模板删除/应用竞态校验版本与删除状态。先删除拒绝新应用，先应用保留生效记录。跨企业403；旧版本409。所有保存使用幂等键。</p>`}}
docs=function(t){const key=typeof selectedRequirement!=='undefined'?selectedRequirement:'advanced';const source=scopedDocs[key];docContent.innerHTML='<div class="docs-highlight must"><h3>本期范围</h3><p>沿用收益池规则；分成计算器仅出现在团队模板配置。独立分成不在本期范围。</p></div>'+source[t];feTab.classList.toggle('active',t==='fe');beTab.classList.toggle('active',t==='be')};
scopedDocs.advanced.fe += `
<h3>页面调整 · 字体与字号规范</h3>
<table><tr><th>层级</th><th>字号 / 字重</th><th>颜色与使用范围</th></tr><tr><td>页面标题</td><td>17px / 600</td><td>#242B3D；进阶管理标题，居中。</td></tr><tr><td>员工昵称</td><td>13px / 600</td><td>#394158；单行超长省略，ID不省略。</td></tr><tr><td>模块标题</td><td>13px / 600</td><td>#242B3D；身份、分成、成员、权限。</td></tr><tr><td>字段与身份选项</td><td>12px / 400—500</td><td>#505B72；选中身份仅改变底色、边框和文字颜色，不放大字号。</td></tr><tr><td>比例数值</td><td>16px / 600</td><td>#786BC7；等宽数字，百分号11px常规。</td></tr><tr><td>金额结果</td><td>13px / 600</td><td>关键金额突出；配套说明11px / 400。</td></tr><tr><td>辅助提示、ID、单位</td><td>10—11px / 400</td><td>#9299AA；不使用加粗。校验错误单独用警示色，不混为灰色提示。</td></tr></table>
<p>字体优先系统字体：-apple-system、BlinkMacSystemFont、PingFang SC、sans-serif。正文行高1.5—1.7；金额和比例采用tabular-nums。字号不随选中状态跳变。</p>
<h3>页面调整 · 布局与交互状态</h3>
<p>顺序固定：员工信息条→团队模板→员工身份→分成比例设置→成员设置→团队权限。模板仅小组长显示；空身份隐藏后三项及模板；组员隐藏模板和团队权限。成员模块可按身份命名为“所属小组长”。</p>
<p>员工信息条固定标题下方：当前员工＋昵称＋ID，约41px高，昵称可省略，ID完整；标题约54px。身份字段名称与“小组长 / 组员”选项同行，未设置不默认选中；不能仅靠颜色表达选中，使用边框和aria-pressed。</p>
<p>页面左右留白11—12px；模块内边距11—12px，模块间距8px，圆角10—11px；输入项与标签同行，输入高35px，比例输入宽约76px。小屏允许字段换行，不得横向溢出。分成和权限默认收起摘要，展开不跳转。</p>
<p>团队模板横滑，卡片露出下一张，底部滑动控件联动；无可用模板显示创建置顶引导，不要求先建模板。成员最多显示3个姓名和总人数，其余在可滚动弹窗查看。保存按钮固定底部并适配安全区，正文预留按钮高度，不能遮挡最后字段。</p>
<p>空值只保留输入占位和必要校验，不重复展示“未选择”“未设置”“已开启0项”或空金额说明。分成填完整后实时显示实际所得；0%与空值不同。进阶管理无计算器入口，计算器仅模板新增/编辑展示。</p>
<h3>员工身份 · 关联字段与提交范围</h3>
<table><tr><th>字段（逻辑名）</th><th>小组长</th><th>组员</th><th>规则</th></tr><tr><td>employee_id / enterprise_id</td><td>当前员工 / 企业</td><td>当前员工 / 企业</td><td>只读上下文，服务端校验，不能由模板覆盖。</td></tr><tr><td>role</td><td>leader</td><td>member</td><td>初始null；身份切换清理不适用草稿。有组员的组长先解绑保存才可转组员。</td></tr><tr><td>leader_id</td><td>不适用，提交空</td><td>所属小组长，必选</td><td>同企业、在职、有效组长，禁止自关联及循环。</td></tr><tr><td>member_ids</td><td>关联组员，可多选、可为空</td><td>不展示，不提交组长名单</td><td>仅普通在职、未归属其他团队员工；提交时复核冲突。</td></tr><tr><td>leader_rate A</td><td>组长分成比例，可编辑</td><td>读取所属团队，用作池大小，不可编辑</td><td>0—100%，仅限整数；组长出单与团队池共用A。</td></tr><tr><td>member_pool_rate B</td><td>组员占池比例，可编辑</td><td>所属团队自动映射，只读</td><td>0—100%，0有效；组员所得=订单收益×A×B。</td></tr><tr><td>can_view_members</td><td>查看组员数据</td><td>隐藏 / false</td><td>仅名下成员范围；默认关闭。</td></tr><tr><td>can_view_order_links</td><td>查看组员出单链接</td><td>隐藏 / false</td><td>依赖查看数据，关闭数据同步关闭链接。</td></tr><tr><td>can_invite_members</td><td>邀请员工加入团队</td><td>隐藏 / false</td><td>邀请成功关联当前组长；服务端验证邀请归属。</td></tr><tr><td>template_id / template_version</td><td>可选配置来源</td><td>继承团队来源，不独立套模板</td><td>应用仅填配置，不改身份关系；保存保留模板快照和实际配置差异。</td></tr><tr><td>config_version / team_version</td><td>读写冲突校验</td><td>读取关联团队版本</td><td>保存携带版本，冲突返回后重新核对，禁止覆盖。</td></tr></table>
<p>逻辑字段名可按现有API命名映射，不要求重复建同义字段。未选身份禁止保存；组员选择组长失败时清空映射比例并阻止提交。确认弹窗始终显示操作员工昵称与ID。</p>`;

scopedDocs.advanced.fe += '<h3>当前范围：移除模式选择</h3><p>进阶管理不展示分成模式字段，统一沿用现有收益池规则，仅配置组长比例A和组员占池比例B。两项均为0～100整数。</p>';
scopedDocs.templates.fe += '<h3>当前范围：移除模式选择</h3><p>团队模板新增、编辑及计算器均无分成模式选择。模板只保存现有收益池比例与权限；计算器直接展示A/B输入，不要求先选模式。</p>';
