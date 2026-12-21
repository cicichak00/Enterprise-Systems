const swimlanes=[
{title:'需求一 · 进阶管理：从进入到生效',steps:[
['01 进入员工配置','运营中心→员工设置→进阶管理，携带员工ID','①未登录返回401；②当前账号不是该企业主或无员工管理权限，返回403；③employee_id不属于当前企业，返回404。任一失败不返回员工配置。','按enterprise_id＋employee_id查询员工配置；按employee_id查询当前组长/组员关系；如配置有application_id，读取当次模板名称、版本及应用快照。此步骤无写入。'],
['02 初始化页面','未设置时默认选中普通员工。已有关联组员的组长禁选普通员工，解绑提交成功后解锁。','返回role、leader_id、member_ids、leader_rate A、member_pool_rate B、三项权限；config_version表示员工配置版本，team_version表示团队分成及归属版本。未设置role/A/B返回null。','读取现有组长比例及组员占池比例，不迁移为新算法；数据库NULL原样返回，数值0返回0。不得把缺配置员工初始化为0%或自动建立角色关系。'],
['03 选择身份','小组长：显示模板、分成、成员、权限；组员：只显示继承配置','选组员：仅返回同企业、在职、普通身份、无所属组长且不是当前员工的人；选组长：仅返回同企业、在职、身份为小组长且不是当前员工的人。','切换选项不写库。保存时若原身份为组长且仍存在有效member关系，返回LEADER_HAS_MEMBERS，提示先解除全部组员并保存，禁止直接改为组员或普通员工。'],
['03A 组员切换身份','切换到普通员工或小组长。已有订单才询问「是否取消当前身份？」取消保留原身份，确定或无订单则继续。','查询本企业该员工是否有订单。提交时复核，出现首单且未确认则要求确认。','选择只改草稿。转普通员工跳过团队字段校验，提交进入 07。转小组长继续配置。'],
['04 关联或填配置','组员先选组长→映射A/B只读；小组长手动配置或用模板填草稿','选组长：读取其当前A/B及team_version；组长离职或已非组长返回LEADER_INVALID。选模板：读取template_id指定版本；deleted_at非空返回TEMPLATE_DELETED，版本已更新返回TEMPLATE_VERSION_CHANGED。','仅在浏览器草稿填入A/B和权限；不更新员工配置、不建立template_application。组员页面的A/B取所选组长团队，不允许自行编辑。'],
['05 前端判断','A/B非空、0—100%的整数；身份及归属完整；权限依赖有效？否→字段提示并停留','此步仅前端检查，不调用保存接口。A/B为null或空字符串拦截，数值0允许。禁止用if(!rate)判缺值。后端收到请求后仍须重复验证。','表单输入和校验失败只改变页面草稿；员工配置表、成员关系表、模板应用记录均不写入。'],
['06 二次确认','身份退出不重复询问。涉及新增权限或关联人员另行确认，取消保留草稿。','保存请求携带employee_id、role、关联ID、A/B、权限、expected_config_version、expected_team_version、request_id；应用模板时另带template_id及template_version。','收到请求先按企业＋操作者＋request_id检查幂等记录：已成功则返回上次config_version，不重复写入；新请求继续校验，尚不生成配置或应用记录。'],
['07 后端授权及校验','展示服务端具体错误；409保留草稿并要求刷新核对','重新检查操作者权限与目标员工在职；普通员工免验团队字段，组长A/B必须为0～100整数；组员必须指定有效组长；成员不得已归属他组；查看链接=true时查看数据必须=true。返回具体错误字段或冲突员工ID，整批失败。','expected_config_version或expected_team_version与库中当前值不同→409 CONFIG_CONFLICT；模板删除或版本变化→拒绝应用。组员提交A/B与团队当前值不同→TEAM_CONFIG_CHANGED，要求重新读取；不接受客户端自定比例。'],
['08 原子保存事务','等待成功结果，不先显示生效','事务内锁定目标配置、组长及相关成员关系，重复检查版本和单组员唯一归属；任一成员被他人抢先关联，返回MEMBER_ALREADY_ASSIGNED并列出ID，所有成员及配置均不保存。','同事务：①新增配置历史并更新当前配置/版本；②结束旧关系，仅有新归属时建立关系；③有模板则写application_id、template_id/version、模板快照、实际保存值；④写操作人、时间、前后值及request_id。任一失败全部回滚。'],
['09 保存成功','刷新当前配置及入口身份，清草稿；展示保存成功','提交成功后返回config_version、team_version、effective_at、operator_id、application_id及模板来源；前端据此刷新，不以本地草稿假定成功。','当前配置可更新指针，但旧配置版本、旧关系起止记录保留。新订单快照读取生效团队版本；已有订单仍使用原快照，禁止按新比例回算。']
]},
{title:'需求二 · 团队模板：创建、编辑、置顶及应用',steps:[
['01 进入列表','我的→团队模板设置；或进阶管理→前往设置，记住来源','授权校验，仅查询本企业deleted_at为空的模板','读模板、当前版本、置顶、历史使用次数/当前使用人数'],
['02 新增或编辑','新增名称及A/B为空、权限关；编辑载入已有版本','详情检查企业归属、未删除状态；失败→不允许编辑','读不可变版本，不从历史员工配置反推模板'],
['03 可选计算器','仅模板配置可用：独立试算，关抽屉不改表单；点击填入才改草稿','无正式保存请求，不记录应用成功','试算不写数据库；仅沿用收益池计算'],
['04 前端校验及提交','名称必填、A/B非空合法、权限依赖；不通过→字段提示','校验授权、比例及精度、版本、幂等；不通过→4xx并保留草稿','提交只含模板字段，不改变员工身份与关系'],
['05 模板事务保存','成功返回列表；失败可重试','编辑检查expected_version，一致才追加；冲突409重新核对','新增模板主体和版本；编辑追加不可变版本并更新指针；记录操作者、时间及前后差异'],
['06 置顶或取消','卡片右上角操作，成功刷新；超5个提示','按企业加锁校验未删、数量≤5；失败不改状态','写pinned_at/取消值及审计；列表稳定排序'],
['07 返回并快捷应用','回来源页；小组长才展示团队模板。空列表显示创建引导','仅返回本企业有效团队模板及版本','应用不保存；企业主核对员工配置后，转需求一保存事务建立使用记录'],
['08 后续编辑模板','提示仅修改复用模板，不更新已配置员工','禁止批量传播到历史应用对象','保留原版本、应用快照及员工实际配置不变']
]},
{title:'需求二 · 删除模板：判断、软删除与记录保留',steps:[
['01 发起删除','选择模板→请求删除预检，不凭前端缓存判断使用状态','校验归属权限，查询当前引用及历史应用记录','返回使用情况、模板版本、影响说明；不删除'],
['02 用户确认','曾使用：提示正在使用是否删除；说明现有配置/订单保留；取消→终止','确认请求携带模板ID、预检版本及幂等键','取消不修改任何记录'],
['03 后端重新校验','失败显示具体原因，不提前移除卡片','检查权限、版本及删除状态；与应用/编辑并发时锁定同一模板','版本变化→409重新预检；重复同幂等请求返回已完成结果'],
['04 执行软删除事务','等待删除成功','先删除则拒绝后续应用；先应用则保留有效应用记录；失败回滚','只写deleted_at、deleted_by，清pinned_at；写操作日志及请求ID，不物理删除'],
['05 删除成功','从列表与快捷区移除，保留其他员工草稿','普通查询过滤已删除；历史查询按企业权限仍可访问','不得级联删除模板版本、应用记录、配置历史、关系历史或订单快照'],
['06 历史追溯','原配置仍显示原模板名称/版本，可标模板已删除','按应用快照查询原始模板与实际保存配置','保留原配置金额和权限；禁止因模板消失回退到默认比例']
]},
{title:'需求一 · 新订单、历史订单与数据来源',steps:[
['01 新订单产生','配置界面提示仅新订单生效；不由客户端决定结算版本','按服务端订单生成分成快照的时点读取有效团队与配置版本','若缺配置或归属冲突→业务失败/待处理，不默认0分成'],
['02 判断出单身份','展示服务端返回金额，不自行替代正式结算','组长本人：组长R×A，企业剩余；组员：池R×A，组员池×B，组长池内剩余','R为可分配收益；按分计算，先池取整，再组员取整，企业取池外余额'],
['03 落订单快照','查看三方金额、收益池说明和来源','校验受益人、总金额守恒、版本有效；错误→不完成结算','事务写收益基数、A/B、三方ID及金额、算法版本、配置/关系版本、应用ID和模板版本'],
['04 配置变更或模板删除','历史页面继续显示原金额','禁止重读当前配置回算历史；退款使用原实分金额冲正','保留原快照；退款追加冲正记录，累计不得超原实分'],
['05 完整来源追溯','订单→配置历史→模板应用明细','授权校验后关联不可变记录；手动配置标manual','保留谁、何时、对谁、来源模板版本、原模板快照、实际保存值、后续编辑/删除人及时间']
]}
];
const pathRoot=document.getElementById('path');pathRoot.replaceChildren();const intro=document.createElement('p');intro.className='swim-intro';intro.textContent='按步骤自上而下阅读，每行从前端到后端及存储；校验失败在当前步骤终止，不进入下一成功步骤。';pathRoot.append(intro);
swimlanes.forEach(flow=>{let section=document.createElement('section');section.className='swim-section';let title=document.createElement('h2');title.textContent=flow.title;section.append(title);let viewport=document.createElement('div');viewport.className='swim-scroll';let grid=document.createElement('div');grid.className='swim-grid';['业务步骤 ↓','前端操作与判断','后端判断与数据校验','数据存储与记录'].forEach(t=>{let d=document.createElement('div');d.className='swim-head';d.textContent=t;grid.append(d)});flow.steps.forEach((row,i)=>{row.forEach((text,col)=>{let d=document.createElement('div');d.className='swim-cell lane-'+col;let n=document.createElement('div');n.className='swim-node';n.textContent=text;d.append(n);if(col===0&&i<flow.steps.length-1){let arrow=document.createElement('span');arrow.className='swim-down';arrow.textContent='↓';d.append(arrow)}grid.append(d)})});viewport.append(grid);section.append(viewport);pathRoot.append(section)});
let style=document.createElement('style');style.textContent=`#path{max-width:1500px}.swim-intro{font-size:12px;margin:0 0 14px}.swim-section{border:1px solid #e4e7f0;border-radius:11px;background:white;margin-bottom:20px;overflow:hidden}.swim-section>h2{padding:16px 18px;margin:0;border-bottom:1px solid #e5e8f0}.swim-scroll{overflow:auto}.swim-grid{display:grid;grid-template-columns:minmax(155px,.7fr) minmax(235px,1fr) minmax(280px,1.2fr) minmax(280px,1.2fr);min-width:1000px}.swim-head{padding:13px;background:#f1f2f8;font-size:12px;font-weight:600;border-right:1px solid #e3e6ef}.swim-cell{padding:14px 12px;position:relative;border-bottom:1px dashed #e3e6f0;border-right:1px solid #e6e9f1;display:flex;align-items:center}.swim-node{padding:10px 11px;background:white;border:1px solid #e0e4ee;border-radius:7px;font-size:12px;line-height:1.8;color:#667087;width:100%}.lane-0{background:#f5f3fc}.lane-0 .swim-node{font-weight:600;color:#655793}.lane-1{background:#f8faff}.lane-2{background:#f6faf9}.lane-3{background:#fcfbf7}.swim-down{position:absolute;bottom:-10px;left:50%;z-index:1;background:white;color:#998ac5;font-size:17px;border-radius:20px}`;document.head.append(style);
