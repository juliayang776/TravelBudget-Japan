/* Personal export. No user-supplied text or HTML is used in these templates. */
(function(root){
  'use strict';
  const {yen,pct,twd,num,table}=typeof module==='object'?require('./charts.js'):root.TravelCharts;
  const profiles={cash:'現金型',card:'信用卡型',balanced:'均衡型',custom:'自訂型'};
  function rows(data){
    if(!data?.plan?.ok || !data.selected?.feasible) throw new Error('請先取得可行的預算及換匯方案。');
    const {input,plan:p,owned,cash:c,selected:s,profile}=data;
    const summary=[
      ['總預算',input.budget],['原始預期支出',p.total],['支出目標',p.target],['預留緩衝',p.reserve],
      ['預計現金支出',c.cash],['預計刷卡金額',c.card],['已有日圓',owned],['使用已有日圓',s.useOwned],
      ['留在家中',s.leftHome],['建議額外換匯',s.exchange],['建議攜帶現金',s.carry],
      ['預期旅後剩餘',Math.round(s.expectedLeft)],['現金緩衝',s.cashBuffer],['非現金緩衝',s.cardBuffer]
    ];
    const settings=[['波動度',pct(input.cv)],['原始理論超支機率',pct(p.original)],['調整後理論超支機率',pct(p.adjusted)],
      ['付款偏好',profiles[profile]],['現金充足目標',s.level+'%'],['現金不足機率',pct(s.shortage)],
      ['手動匯率（台幣／日圓）',input.rate??'未設定']];
    const lines=p.rows.map((x,i)=>[x.name,x.base,x.min+'%',x.minimum,x.weight,p.a[i],p.p[i],x.base-p.p[i],c.rows[i].ratio+'%',c.rows[i].cash,c.rows[i].card]);
    return {summary,settings,lines};
  }
  function csv(data){
    const {summary,settings,lines}=rows(data), {input}=data;
    const output=[
      ['旅算手帖','日本境內個人旅費計畫'],['項目','日圓','約合台幣'],
      ...summary.map(([name,v])=>[name,v,input.rate?Math.round(v*input.rate):'']),
      [],...settings,[],['各類支出（日圓）','原始','最低比例','最低金額','重要度','A 同比例','B 個人化','建議削減','現金比例','現金','刷卡'],
      ...lines,[],['現金充足目標','額外換匯','攜帶現金','不足機率','預期剩餘','資金檢查'],
      ...data.cash.strategies.map(s=>[s.level+'%',s.exchange,s.carry,pct(s.shortage),Math.round(s.expectedLeft),s.feasible?'可行':'超額']),
      [],['情境理論試算，採方案 B，不含國際機票及手續費。JNTO 國別與目的篩選及再利用授權範圍未明。']
    ];
    return '\uFEFF'+output.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
  }

  function sheet(data){
    if(!data?.selected.feasible) return '<h1>尚無可列印的計畫</h1><p>請先確認旅費預算與換匯策略。</p>';
    const {lines}=rows(data);
    const {plan:p,input,owned,selected:s,cash:c,profile}=data;
    return `<h1>旅算手帖　／　日本旅費計畫</h1>
      <p>境內總預算 ${yen(input.budget)}　·　波動度 ${pct(input.cv)}　·　${input.rate?'手動匯率　¥1 = NT$'+input.rate:'未設定台幣匯率'}</p>
      <h2>支出目標 ${yen(p.target)}　預留 ${yen(p.reserve)}</h2>
      <p>原始預期支出 ${yen(p.total)}　·　理論超支機率 ${pct(p.original)} → ${pct(p.adjusted)}</p>
      ${table(['日圓','原始','最低','重要度','A 同比例','B 個人化','削減','現金','刷卡'],
         lines.map(([name,v,,min,w,a,b,cut,,cash,card])=>[name,...[v,min,w,a,b,cut,cash,card].map(num)]),
         ['合計',num(p.total),num(p.minimum),'',num(p.target),num(p.target),num(p.total-p.target),num(c.cash),num(c.card)])}
      <h2>建議額外換匯 ${yen(s.exchange)} ${input.rate?'（'+twd(s.exchange,input.rate)+'）':''}</h2>
      <p>${profiles[profile]}　·　現金充足目標 ${s.level}%　·　以方案 B 分配</p>
      <p>已有 ${yen(owned)}，使用 ${yen(s.useOwned)}，留在家中 ${yen(s.leftHome)}。建議攜帶 ${yen(s.carry)}。<br>
      預計現金支出 ${yen(c.cash)}，預計刷卡 ${yen(c.card)}。不足機率 ${pct(s.shortage)}，預期剩餘 ${yen(s.expectedLeft)}。</p>
      ${table(['充足目標','換匯','攜帶','不足機率','預期剩餘','資金檢查'],c.strategies.map(x=>[x.level+'%'+(x===s?'（採用）':''),yen(x.exchange),yen(x.carry),pct(x.shortage),yen(x.expectedLeft),x.feasible?'可行':'超額']),[])}
      <p>試算僅供行前規劃。住宿固定，其他支出使用對數常態模型。未含國際機票、匯差及手續費，請確認店家付款方式。金額以日圓取整，機率為理論值。JNTO 匯出表缺少國別與旅行目的欄位，再利用授權範圍未明。</p>`;
  }
  if(typeof module==='object')module.exports={csv,sheet,rows};else root.TravelExport={csv,sheet,rows};
})(globalThis);

