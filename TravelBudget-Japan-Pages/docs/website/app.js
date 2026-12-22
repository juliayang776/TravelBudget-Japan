(function(){
  'use strict';
  const M=window.TravelBudget, $=id=>document.getElementById(id);
  const {yen,pct,twd,num,icon,metric,compare,riskChart,distribution,allocation,table,donut,annual,studyBars,histogram}
    =typeof module==='object'?require('./charts.js'):window.TravelCharts;
  const rateValue=()=> $('rate').value===''?null:Number($('rate').value);
  let current=null;

  function previewRate(){
    const rate=rateValue();
    $('rate-preview').textContent=rate===null?'目前只顯示日圓。':rate>=.0001&&rate<=10?
      '¥100 = NT$'+(rate*100).toLocaleString('en-US',{maximumFractionDigits:5}):'請修正手動匯率。';
  }
  function fields(){
    $('editor').innerHTML=M.categories.map((r,i)=>{
      const input=(key,desc,v,min,max,disabled=false)=>`<input id="${key}-${i}" type="number" value="${v}" min="${min}" max="${max}" step="1" inputmode="numeric" required aria-label="${r.name}${desc}" ${disabled?'disabled':''}>`;
      return `<div class="editrow"><b>${icon(['bed','food','train','bag','camera','more'][i])}${r.name}</b>
        <label><span class="narrow">預期日圓</span>${input('base','預期日圓',r.base,0,1000000)}</label>
        <label><span class="narrow">最低保留</span><span class="suffix">${input('min','最低保留百分比',r.min,0,100,i===0)}<span>%</span></span></label>
        <div class="weight"><span class="narrow">重要度</span><div>${i?`<input aria-label="${r.name}重要度滑桿" id="slide-${i}" type="range" min="1" max="5" value="${r.weight}">`:'<small>固定</small>'}${input('weight','重要度',r.weight,1,5,i===0)}</div></div></div>`;
    }).join('');
  }
  function gather(){
    const required=['budget',...M.categories.flatMap((_,i)=>['base-'+i,'min-'+i,'weight-'+i])];
    if(required.some(id=>$(id).value.trim()===''))throw new Error('請填妥預算和六類消費設定，無支出的項目請填 0。');
    const rate=rateValue();
    if($('rate').validity?.badInput || (rate!==null&&(!Number.isFinite(rate)||rate<.0001||rate>10)))throw new Error('匯率請輸入 0.0001 至 10 之間的台幣金額，或清空只用日圓。');

    const rows=M.categories.map((r,i)=>({...r,base:Number($('base-'+i).value),min:Number($('min-'+i).value),weight:Number($('weight-'+i).value)}));
    for(const x of rows) {
      for(const [v,name,low,high] of [[x.base,'預期支出',0,1000000],[x.min,'最低保留比例',0,100],[x.weight,'重要度',1,5]]) {
        if(!Number.isInteger(v)||v<low||v>high)throw new Error(`${x.name}的${name}須為 ${low} 到 ${num(high)} 的整數。`);
      }
    }
    return {budget:Number($('budget').value),cv:Number(document.querySelector('[name=cv]:checked').value),rate,rows};
  }

  function report(r,input){
    const {budget,rate}=input;
    $('result-body').innerHTML=`<div class="metrics paper">
      ${metric('原始預期支出',yen(r.total),twd(r.total,rate))}
      ${metric('調整後支出目標',yen(r.target),twd(r.target,rate))}
      ${metric('預留緩衝',yen(r.reserve),twd(r.reserve,rate))}
      ${metric('調整後理論超支機率',pct(r.adjusted),'原始 '+pct(r.original))}</div>
      <div class="duo"><div class="paper">${compare('調整前後支出',r.total,r.target,yen,Math.max(budget,r.total),`預算 ${yen(budget)} 扣除支出目標，還有 ${yen(r.reserve)} 緩衝。`)}</div>
      <div class="paper">${riskChart(r)}</div></div>`;
    $('suggestion-body').innerHTML=allocation(r);
    $('compare-body').innerHTML=`<div class="duo"><div class="paper"><h2>個人化支出結構</h2>${distribution(r)}</div>
      <div class="paper"><h2>哪種分配更符合偏好？</h2>
      <p>方案 A 按比例削減。方案 B 依重要度調整各類支出，後續換匯採用這份分配。</p>
      ${compare('偏好損失分數',r.la,r.lp,n=>n.toFixed(4),Math.max(r.la,r.lp),
        r.la>0?`分數越低越符合設定。方案 B 的偏好損失降低 ${r.improvement.toFixed(1)}%。`:'兩方案都不必削減。','B 個人化','A 同比例')}</div></div>
      <details class="paper block"><summary>查看兩方案逐項金額（日圓）</summary>
      ${table(['類別','原始','最低','A 同比例','B 個人化'],r.rows.map((x,i)=>[x.name,num(x.base),num(x.minimum),num(r.a[i]),num(r.p[i])]),['合計',num(r.total),num(r.minimum),num(r.target),num(r.target)])}</details>`;
  }
  function clear(msg) {
    current=null;
    $('scenario').textContent='請先確認預算設定。';
    $('base-sum').textContent='—';
    $('result-body').innerHTML=`<div class="alert">${msg} <a href="#planner">返回調整預算</a></div>`;
    $('suggestion-body').textContent='請修正預算或最低保留比例後再試。';
    $('compare-body').textContent='';
    window.TravelCashUI?.invalidate();
  }
  function render(){
    $('form-error').hidden=true;
    $('update-banner').hidden=true;
    ['result-body','compare-body','suggestion-body'].forEach(id=>$(id).classList.remove('stale'));
    previewRate();
    let input,r;
    try{input=gather();r=M.solve(input);}
    catch(e) {
      $('status').textContent='輸入有誤';
      $('plan-note').textContent='請修正上方欄位。';
      $('form-error').textContent=e.message;
      $('form-error').hidden=false;
      clear(e.message);
      return null;
    }
    if(!r.ok){
      const msg=`最低支出合計 ${yen(r.minimum)}。若要把理論超支機率控制在 5% 以內，預算至少需要 ${yen(r.required)}。請增加預算或調低保留比例。`;
      clear(msg);
      $('base-sum').textContent=yen(r.total);
      $('status').textContent='目前無可行方案';
      $('plan-note').textContent='尚無可供匯出的方案。';
      $('form-error').innerHTML=`${msg} <button type="button" class="link" id="adopt" data-budget="${r.required}">改用 ${yen(r.required)} 試算</button>`;
      $('form-error').hidden=false;
      return null;
    }
    current={input,plan:r};
    $('base-sum').textContent=yen(r.total);
    $('scenario').textContent=`總預算 ${yen(input.budget)}　·　波動度 ${Math.round(100*input.cv)}%　·　以 5% 為理論超支率上限，依設定即時計算，未重新抽樣。`;
    $('status').textContent='可行方案';
    $('plan-note').textContent=`支出目標 ${yen(r.target)}　預留 ${yen(r.reserve)}${input.rate?'（'+twd(r.reserve,input.rate)+'）':''}`;
    report(r,input);
    window.TravelCashUI?.setPlan(r,input);
    return current;
  }

  $('form').addEventListener('input',()=>{
    current=null;
    window.TravelCashUI?.invalidate();
    previewRate();
    $('status').textContent='待更新';
    $('plan-note').textContent='';
    $('update-banner').hidden=false;
    ['result-body','compare-body','suggestion-body'].forEach(id=>$(id).classList.add('stale'));
  });
  $('form').addEventListener('submit',e=>{e.preventDefault();render();});
  $('reset').addEventListener('click',()=>{
    $('form').reset();fields();window.TravelCashUI?.reset();render();
  });
  $('annual').innerHTML=annual();
  $('histogram').innerHTML=histogram();
  $('category-chart').innerHTML=donut(M.categories.map(x=>x.name),M.categories.map(x=>x.base),'逐類取整');
  $('risk-chart').innerHTML=studyBars(false);
  $('paired-chart').innerHTML=studyBars(true);
  fields();
  window.TravelPlan={render,get current(){return current;}};
  render();
})();

