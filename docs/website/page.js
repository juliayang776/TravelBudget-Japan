/* Six chapters share a live plan. The expense ledger is saved separately. No network on startup. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)];
  const {yen,twd,icon,riskChart,distribution}=TravelCharts;
  const paths={
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4M16 3v4',
    book:'M5 3h14q2 0 2 2v14q0 2-2 2H5zM3 7h4M3 12h4m-4 5h4M10 3v18M13 8h5m-5 4h3',
    left:'M20 12H4m6-6-6 6 6 6',
    trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    card:'M3 5h18v14H3zM3 10h18m-14 5h3',
    plus:'M12 4v16M4 12h16',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    download:'M12 3v11m-4-4 4 4 4-4M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    printer:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6zM17 12h1',
    close:'M5 5l14 14M19 5 5 19',
    wallet:'M19 8V4Q19 3 17 3L5 5Q3 5 3 8v10q0 2 2 2h15V8H5q-2 0-2-1M21 12h-5a2 2 0 0 0 0 4h5z',
    pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    photo:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM3 17l5-5 4 4 3-3 6 6M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    edit:'m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M5 15l4 4M14 21h7',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.4',
    reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    tune:'M3 7h4m4 0h10M3 17h11m4 0h3M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m7 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    bed:'M3 5v15m0-4h18v4M3 12h8V8h7q3 0 3 3v5M8 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    food:'M4 3v5q0 3 3 3t3-3V3M7 3v18M19 21V3q-5 2-5 10h5',
    train:'M5 6q0-3 4-3h6q4 0 4 3v9q0 2-3 2H8q-3 0-3-2zM5 11h14M12 3v8M8 14h1m6 0h1M8 17l-3 4m11-4 3 4M7 19h10',
    bag:'M5 7h14l2 14H3zM9 10V6a3 3 0 0 1 6 0v4',
    camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    more:'M3 12h2m6 0h2m6 0h2',
    pie:'M10 3a9 9 0 1 0 11 11H10ZM14 3v7h7q-1-6-7-7Z',
    shield:'M12 2q4 3 8 3v6q0 7-8 11-8-4-8-11V5q4 0 8-3ZM9 12l2 2 4-5',
    yen:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M8 7l4 5 4-5M12 12v5m-3-5h6m-6 3h6'
  };
  function icons(){
    all('i[data-icon]:empty').forEach(el=>{
      el.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[el.dataset.icon]}"/></svg>`;
    });
  }
  window.bookIcons=icons;
  let changed=false;
  function home(){
    const entry=TravelPlan.current, cash=TravelCashUI.current, s=cash?.selected;
    $('example').textContent=changed?'個人試算':'範例試算';
    if(!entry){
      $('ticket').innerHTML='<div class="alert">目前沒有可行的預算方案，請先 <a href="#planner">修正預算設定</a>。</div>';
      $('home-charts').textContent='';
      return;
    }
    const {plan:r,input}=entry;
    const line=(url,name,glyph,amount,sub,feature=false)=>`<a href="#${url}" class="stat ${feature?'feature':''}">
      <span>${icon(glyph)}${name}</span><strong>${amount}</strong><small>${sub}</small>${feature?icon('arrow'):''}</a>`;
    $('ticket').innerHTML=`<div class="ticket">
      ${line('planner','旅遊總預算','wallet',yen(input.budget),input.rate?twd(input.budget,input.rate):'日本境內支出')}
      ${line('risk','支出目標','pie',yen(r.target),'依個人偏好調整')}
      ${line('risk','預留緩衝','shield',yen(r.reserve),input.budget?'占總預算 '+(r.reserve/input.budget*100).toFixed(1)+'%':'目前無預算')}
      ${line('cash','建議額外換匯','yen',s?.feasible?yen(s.exchange):'請調整',s?.feasible?'現金充足目標 '+s.level+'%':'查看付款設定',true)}</div>`;
    $('home-charts').innerHTML=`<div class="paper"><div class="spread"><h2>旅費分配</h2><a class="link" href="#risk">查看明細${icon('arrow')}</a></div>${distribution(r)}</div>
      <div class="paper">${riskChart(r)}<a class="link" href="#risk">查看削減建議${icon('arrow')}</a></div>`;
  }
  const sections=all('.page'), nav=all('nav a');
  function route(){
    const id=sections.find(p=>p.id===location.hash.slice(1))?.id||'home';
    sections.forEach(p=>p.hidden=p.id!==id);
    nav.forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    document.title=(id==='home'?'日本旅費規劃':$(id).querySelector('h1').textContent)+'｜旅算手帖';
    document.body.dataset.chapter=id;
    if(id==='home')home();
    if(id==='journal')JournalUI.open();
    icons();
    $('tooltip').hidden=true;
    $('content').focus({preventScroll:true});
    window.scrollTo(0,0);
    updatePeek();
  }
  window.addEventListener('hashchange',route);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a?.classList.contains('skip')){
      e.preventDefault();$('content').focus({preventScroll:true});return;
    }
    if(a?.getAttribute('href')?.startsWith('#') && a.hash===location.hash){
      e.preventDefault();route();
    }
  });

  function paintRanges(){
    all('input[type=range]').forEach(el=>{
      el.style.setProperty('--value',100*(+el.value-el.min)/(el.max-el.min)+'%');
    });
  }
  function sync(target){
    const rate=Number($('rate').value), valid=rate>=.0001&&rate<=10;
    const jpy=$('budget'), tw=$('twd'), slide=$('budget-slide');
    tw.disabled=!valid;
    if(target===slide)jpy.value=slide.value;
    if(target===tw && valid){
      jpy.value=tw.value==='' || +tw.value<0 ? '' : Math.round(+tw.value/rate);
    }else if(!target || [jpy,slide,$('rate')].includes(target)){
      tw.value=valid&&jpy.value!==''?Number((+jpy.value*rate).toFixed(6)):'';
    }
    slide.value=jpy.value||0;
    if(target?.id.startsWith('slide-'))$(target.id.replace('slide-','weight-')).value=target.value;
    if(target?.id.startsWith('weight-'))$(target.id.replace('weight-','slide-')).value=target.value;
    const cv=Number(document.querySelector('[name=cv]:checked').value);
    $('cv-copy').textContent=({
      0.1:'多數行程已訂好，臨時花費較少。',
      0.2:'餐飲和購物留有彈性，偶爾增加行程。',
      0.3:'常臨時購物或安排體驗，花費較難預估。'
    })[cv];
    paintRanges();
  }
  $('form').addEventListener('input',e=>{
    changed=true;sync(e.target);TravelPlan.render();
  });
  $('form').addEventListener('submit',()=>{
    if(TravelPlan.current) location.hash='risk';
    else $('form-error').scrollIntoView({block:'center'});
  });
  $('form-error').addEventListener('click',e=>{
    if(!e.target.dataset.budget)return;
    $('budget').value=e.target.dataset.budget;
    $('budget').dispatchEvent(new Event('input',{bubbles:true}));
  });
  $('reset').addEventListener('click',()=>{
    changed=false;sync();icons();
    $('budget').focus({preventScroll:true});
  });
  for(const evt of ['input','change']){
    $('cash').addEventListener(evt,()=>{changed=true;paintRanges();});
  }
  $('cash-strategies').addEventListener('click',()=>changed=true);
  $('reset-cash').addEventListener('click',paintRanges);

  // A shared tooltip works with mouse, touch, and keyboard, including inline SVG marks.
  const tooltip=$('tooltip');
  let anchor=null;
  function hide(){
    anchor=null;
    tooltip.hidden=true;
    all('.emphasis').forEach(el=>el.classList.remove('emphasis'));
  }
  function show(e){
    const item=e.target.closest('[data-tip]');
    hide();
    if(!item)return;
    tooltip.textContent=item.dataset.tip;
    tooltip.hidden=false;
    const box=item.getBoundingClientRect(), w=tooltip.offsetWidth, h=tooltip.offsetHeight;
    anchor={item,y:box.top};
    const x=e.clientX || box.x+box.width/2;
    tooltip.style.left=Math.max(8,Math.min(x-w/2,innerWidth-w-8))+'px';
    tooltip.style.top=Math.max(5,box.top>h+12?box.top-h-8:Math.min(innerHeight-h-6,box.bottom+6))+'px';
    if(item.dataset.slice){
      item.closest('.ringbox').querySelectorAll(`[data-slice="${item.dataset.slice}"]`).forEach(el=>el.classList.add('emphasis'));
    }
  }
  document.addEventListener('pointerover',show);
  document.addEventListener('pointerdown',show);
  document.addEventListener('focusin',show);
  document.addEventListener('focusout',hide);
  document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse')hide();});
  window.addEventListener('scroll',()=>{
    if(anchor && Math.abs(anchor.item.getBoundingClientRect().top-anchor.y)>1)hide();
  },{passive:true});
  window.addEventListener('resize',hide);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});

  const out=$('out-dialog');
  function exportDialog(){
    const data=TravelCashUI.current;
    const ok=data?.selected.feasible;
    $('export-buttons').hidden=!ok;
    $('export-note').innerHTML=ok?`<p>支出目標 ${yen(data.plan.target)}，建議另換 ${yen(data.selected.exchange)}。包含六類支出與三種現金策略。</p>`:
      (TravelPlan.current?'<p>目前付款設定無效或超額。<a href="#cash">調整現金規劃</a></p>':'<p>尚無可行的支出計畫。<a href="#planner">修正預算設定</a></p>');
    out.showModal();
  }
  $('export').addEventListener('click',exportDialog);
  $('export-cash').addEventListener('click',exportDialog);
  all('dialog').forEach(d=>d.addEventListener('click',e=>{
    if(e.target.closest('.close,a') || e.target===d)d.close();
  }));
  $('csv').addEventListener('click',()=>{
    const blob=new Blob([TravelExport.csv(TravelCashUI.current)],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='日本旅費計畫.csv';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  });
  const printSheet=()=>{$('print-sheet').innerHTML=TravelExport.sheet(TravelCashUI.current);};
  window.addEventListener('beforeprint',printSheet);
  $('print').addEventListener('click',()=>{out.close();printSheet();window.print();});

  $('view-photo').addEventListener('click',()=>{
    $('photo-state').textContent=navigator.onLine?'':'離線模式下可直接瀏覽本機插圖。';
    $('photo-dialog').showModal();
  });
  // Keep the recommendation visible below the fold on small screens.
  const peek=$('cash-peek');
  function updatePeek(){
    peek.hidden=$('cash').hidden || $('cash-results').getBoundingClientRect().bottom>document.querySelector('.mast').getBoundingClientRect().bottom ||
      $('cash').querySelector('.bottom').getBoundingClientRect().top<innerHeight-10;
  }
  peek.addEventListener('click',()=>window.scrollTo(0,0));
  window.addEventListener('scroll',updatePeek,{passive:true});
  window.addEventListener('resize',updatePeek);
  {
    const link=$('project-return');
    link.href='../index.html';
    link.hidden=false;
  }
  sync();route();
})();
