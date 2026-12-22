(function(){
  'use strict';
  const $=id=>document.getElementById(id), C=window.TravelCash, M=window.TravelBudget;
  const {yen,pct,twd,metric,fill,donut,table}=typeof module==='object'?require('./charts.js'):window.TravelCharts;
  let active=null, current=null, ratios={...C.profiles.balanced};

  function renderInputs(){
    $('cash-ratios').innerHTML=M.categories.map((r,i)=>`<div class="ratio">
      <label for="cash-ratio-${i}">${r.name}</label>
      <input id="cash-ratio-${i}" type="range" min="0" max="100" step="1" value="${ratios[r.key]}" aria-label="${r.name}現金比例">
      <span class="suffix"><input id="cash-pct-${i}" type="number" inputmode="numeric" step="1" min="0" max="100" value="${ratios[r.key]}" aria-label="${r.name}現金百分比"><span>%</span></span></div>`).join('');
    M.categories.forEach((r,i)=>{
      const slide=$('cash-ratio-'+i), field=$('cash-pct-'+i);
      for(const control of [slide,field]){
        control.addEventListener('input',()=>{
          const n=control.value===''?NaN:Number(control.value);
          if(control===slide)field.value=slide.value;
          else if(Number.isFinite(n))slide.value=n;
          ratios[r.key]=n;
          $('cash-profile').value='custom';
          render();
        });
      }
    });
  }
  function clear(message){
    current=null;
    $('cash-peek').textContent='查看付款設定';
    $('cash-context').textContent=message;
    $('cash-results').textContent=active?'請修正付款設定以取得有效換匯建議。':'請先取得有效的個人化預算方案。';
    $('payment-chart').textContent='尚無有效結果。';
    $('cash-strategies').textContent='尚無有效結果。';
    $('cash-detail').textContent='';
  }
  function invalidate(){active=null;$('cash-error').hidden=true;clear('預算設定已變更，請重新計算。');}

  function exchangePanel(r,s,rate){
    const status=s.feasible?(s.exchange?'建議額外換匯':'無需額外換匯'):'暫不建議換匯';
    const flag=s.feasible?`<p>${s.useOwned||s.leftHome?'使用已有日圓 '+yen(s.useOwned)+'，可留在家中 '+yen(s.leftHome)+'。':'目前沒有可用日圓，攜帶金額全數來自本次換匯。'}</p>`:
      `<div class="alert" role="alert">此策略需另換 ${yen(s.exchange)}，攜帶現金加上預計刷卡金額將超出總預算 ${yen(-s.cardBuffer)}。請降低現金比例或充足目標。</div>`;
    return `<div class="exchange paper"><div class="feature">
      <span>${status}　·　${s.level}% 充足</span><strong>${s.feasible?yen(s.exchange):'資金超額'}</strong>
      <small>${s.feasible?(rate?twd(s.exchange,rate)+'，不含手續費':'依千日圓進位'):'請先調整付款設定'}</small></div>
      <div class="carry"><div class="metrics">
        ${metric(s.feasible?'建議攜帶現金':'策略所需現金',yen(s.carry),'含已有日圓')}
        ${metric('預計刷卡金額',yen(r.card),'依個人化分配')}
        ${metric('現金不足機率',pct(s.shortage),'理論值')}
        ${metric('預期旅後剩餘',yen(s.expectedLeft),'現金平均餘額')}
      </div>${flag}</div></div>
      <p class="cash-note">預計現金支出 ${yen(r.cash)}，現金緩衝 ${yen(s.cashBuffer)}。${s.feasible?'扣除攜帶現金與預計刷卡後，還有 '+yen(s.cardBuffer)+' 緩衝。':''}</p>`;
  }
  function strategyNote(r,s){
    if(!s.feasible)return '目前攜帶金額與刷卡支出合計超出預算，請改選可行策略。';
    if(r.variable===0)return '現金需求沒有浮動，三種策略的換匯金額相同。';
    const other=r.strategies.find(x=>x.feasible && x.exchange!==s.exchange);
    if(!other)return '在現有日圓與千日圓進位規則下，可行策略無須變更換匯金額。';
    const delta=other.exchange-s.exchange;
    const diff=(s.shortage-other.shortage)*100;
    const left=other.expectedLeft-s.expectedLeft;
    return `改選 ${other.level}% 可${delta>0?'多':'少'}換 <b>${yen(Math.abs(delta))}</b>，不足機率${diff>0?'降低':'增加'} ${Math.abs(diff).toFixed(2)} 個百分點，預期剩餘現金${left>0?'增加':'減少'} ${yen(Math.abs(left))}。`;
  }
  function strategies(r,s){
    const max=Math.max(1,...r.strategies.map(x=>x.exchange));
    return `<div class="strategies"><div class="strategy titles"><span>充足率</span><span>額外換匯</span><span>不足機率</span><span>預期剩餘</span></div>
      ${r.strategies.map(x=>`<button type="button" class="strategy" aria-pressed="${x.level===s.level}" data-level="${x.level}"
        data-tip="${x.level}% 充足　攜帶 ${yen(x.carry)}，${x.feasible?'資金足夠':'超出預算 '+yen(-x.cardBuffer)}">
        <b>${x.level}%${x.feasible?'':'<small>超額</small>'}</b>
        <span>${yen(x.exchange)}${fill(x.exchange/max)}</span>
        <span>${pct(x.shortage)}${fill(x.shortage,'var(--accent)')}</span>
        <span>${yen(x.expectedLeft)}${fill(x.expectedLeft/Math.max(1,...r.strategies.map(st=>st.expectedLeft)),'#9D9280')}</span>
      </button>`).join('')}</div><p class="insight">${strategyNote(r,s)}</p><small>金額以各欄最高值為滿格，不足機率以 100% 為滿格。</small>`;
  }
  function render(){
    $('cash-error').hidden=true;
    if(!active){clear('等待有效預算方案');return;}
    try{
      if($('cash-owned').value.trim()==='')throw new Error('請輸入已有日圓，沒有請填 0。');
      const owned=Number($('cash-owned').value);
      const {input,plan}=active;
      const r=C.calculate({plan,ratios,owned,cv:input.cv,budget:input.budget});
      const selected=r.strategies.find(s=>s.level===Number($('cash-coverage').value));
      if(!selected)throw new Error('請選擇現金充足機率。');
      current={...active,owned,cash:r,selected,profile:$('cash-profile').value};
      $('cash-context').textContent=`依方案 B 分配 ${yen(r.target)}　·　總預算 ${yen(input.budget)}　·　波動度 ${Math.round(100*input.cv)}%`;
      $('cash-results').innerHTML=exchangePanel(r,selected,input.rate);
      $('cash-peek').textContent=selected.feasible?'另換 '+yen(selected.exchange)+'　攜帶 '+yen(selected.carry)+'　↑':'資金超額，查看明細 ↑';
      $('payment-chart').innerHTML=donut(['現金','信用卡'],[r.cash,r.card],'預計支出',['var(--accent)','#B9C6BC']);
      $('cash-strategies').innerHTML=strategies(r,selected);
      $('cash-detail').innerHTML=`<details class="paper block"><summary>逐項付款明細（日圓）</summary>
        ${table(['消費','現金比例','現金','信用卡'],r.rows.map(x=>[x.name,x.ratio+'%',yen(x.cash),yen(x.card)]),['合計','',yen(r.cash),yen(r.card)])}</details>`;
    }catch(e){
      $('cash-error').hidden=false;$('cash-error').textContent=e.message;clear('現金規劃輸入有誤');
    }
  }

  $('cash-profile').addEventListener('change',e=>{
    if(C.profiles[e.target.value]){ratios={...C.profiles[e.target.value]};renderInputs();}
    render();
  });
  $('cash-owned').addEventListener('input',render);
  $('cash-coverage').addEventListener('change',render);
  $('cash-strategies').addEventListener('click',e=>{
    const button=e.target.closest('[data-level]');
    if(!button)return;
    $('cash-coverage').value=button.dataset.level;
    render();
    $('cash-strategies').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  function reset(){
    ratios={...C.profiles.balanced};
    $('cash-profile').value='balanced';$('cash-owned').value='0';$('cash-coverage').value='95';
    renderInputs();render();
  }
  $('reset-cash').addEventListener('click',reset);
  renderInputs();
  window.TravelCashUI={setPlan(plan,input){active=plan.ok?{plan,input}:null;render();},invalidate,reset,get current(){return current;}};
})();
