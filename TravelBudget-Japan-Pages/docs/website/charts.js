/* Chart markup is shared by the live pages, the fixed study and the Node UI tests. */
(function(root) {
  'use strict';
  const D = typeof module === 'object' ? require('./research.js') : studyData;
  const num = n => Math.round(n).toLocaleString('en-US');
  const yen = n => '¥' + num(n);
  const pct = n => (100*n).toFixed(2)+'%';
  const twd = (n,rate) => rate ? '約 NT$'+num(n*rate) : '日圓';
  const palette = ['#365B54','#B77F64','#9CAFB4','#81998A','#C3AF8F','#998C99'];
  const icon = name => `<i data-icon="${name}"></i>`;
  const dot = color => `<i class="dot" style="--c:${color}"></i>`;
  const tip = text => `tabindex="0" data-tip="${text}" aria-label="${text}"`;
  const fill = (ratio,color='var(--ink)') => `<i class="meter"><i style="width:${ratio*100}%;background:${color}"></i></i>`;
  const metric = (name,value,note) => `<div class="metric"><span>${name}</span><b>${value}</b><small>${note}</small></div>`;

  function donut(names, values, label, colors=palette) {
    const total = values.reduce((a,b)=>a+b,0);
    let start=0;
    const arcs=[], list=[];
    values.forEach((v,i)=>{
      const share=total ? v/total : 0;
      const percent=(100*share).toFixed(1)+'%';
      const text=`${names[i]}　${yen(v)}・${percent}`;
      if(v>0) {
        arcs.push(`<circle r="43" cx="54" cy="54" fill="none" stroke="${colors[i]}" stroke-width="9" pathLength="100" stroke-dasharray="${share*100} 100" stroke-dashoffset="${-start}" data-slice="${i}" data-tip="${text}"/>`);
      }
      start+=share*100;
      list.push(`<button type="button" class="legend-item" data-slice="${i}" data-tip="${text}" aria-label="${text}"><span>${dot(colors[i])}${names[i]}</span><b>${yen(v)}</b><em>${percent}</em></button>`);
    });
    return `<div class="ringbox"><div class="ring"><svg viewBox="0 0 108 108" aria-hidden="true">
      <circle r="43" cx="54" cy="54" fill="none" stroke="#E7EBE7" stroke-width="9"/>${arcs.join('')}</svg>
      <div><small>${label}</small><b>${yen(total)}</b></div></div><div class="legend">${list.join('')}</div></div>`;
  }

  function axis(max,format,cls=''){
    return `<div aria-hidden="true" class="scale ${cls}"><div><span>${format(0)}</span><span>${format(max/2)}</span><span>${format(max)}</span></div></div>`;
  }
  function compare(title, a, b, format, max, detail, label='個人化',baseLabel='原始計畫') {
    return `<div class="comparison"><h2>${title}</h2>${axis(max,format===pct?n=>num(n*100)+'%':format)}${[a,b].map((value,i)=>{
      const name=i?label:baseLabel;
      return `<div class="compareline" ${tip(name+'・'+format(value)+'　'+detail)}><span>${name}</span>${fill(value/(max||1),i?'var(--accent)':'var(--ink)')}<b>${format(value)}</b></div>`;
    }).join('')}<p class="hint">${detail}</p></div>`;
  }
  function riskChart(r) {
    const diff=(r.original-r.adjusted)*100;
    return compare('理論超支機率',r.original,r.adjusted,pct,1,
      diff>0 ? `調整後降低 ${diff.toFixed(2)} 個百分點，兩種方案的超支機率相同。` : '原始計畫已符合 5% 的理論風險上限。');
  }
  const distribution = r => donut(r.rows.map(x=>x.name),r.p,'支出目標');

  function allocation(r) {
    const cut=r.total-r.target;
    const largest=r.rows.map((x,i)=>[x.name,x.base-r.p[i]]).sort((a,b)=>b[1]-a[1])[0];
    const max=Math.max(...r.rows.map(x=>x.base),1);
    return `<div class="paper block"><div class="spread"><h2>個人化分配與削減建議</h2><span class="tag">方案 B</span></div>
      <p>${cut ? `建議合計削減 <b>${yen(cut)}</b>，可先檢視${largest[0]}的 ${yen(largest[1])}。` : '無需削減，保留目前的支出計畫。'}</p>
      <div class="key">${dot('var(--ink)')}調整後支出　${dot('var(--accent)')}建議削減</div>${axis(max,yen,'split-scale')}
      ${r.rows.map((x,i)=>{
        const left=r.p[i], less=x.base-left;
        return `<div class="splitrow" ${tip(`${x.name}　原始 ${yen(x.base)} → ${yen(left)}，至少保留 ${yen(x.minimum)}`)}>
          <span>${x.name}</span><i class="meter"><i style="width:${left/max*100}%"></i><i style="width:${less/max*100}%;background:var(--accent)"></i></i>
          <b>${yen(left)}</b><em>${less?'−'+yen(less):'維持'}</em></div>`;
      }).join('')}</div>`;
  }

  function table(head,rows,foot) {
    const tr=(arr,tag='td')=>'<tr>'+arr.map(v=>`<${tag}>${v}</${tag}>`).join('')+'</tr>';
    return `<div class="table-scroll"><table><thead>${tr(head,'th')}</thead><tbody>${rows.map(r=>tr(r)).join('')}</tbody><tfoot>${tr(foot)}</tfoot></table></div>`;
  }

  function studyBars(paired) {
    const names=paired?['調整前','調整後']:['理論','模擬'];
    const data=paired?D.paired:D.risks;
    return `<div class="key">${dot('var(--accent)')}${names[0]}　${dot('var(--ink)')}${names[1]}<small style="float:right">滿格 30%</small></div>${axis(30,n=>n+'%','pair-scale')}`+data.map(s=>{
      const [a,b]=paired?[s.original_risk,s.personalized_risk]:[s.theoretical_risk,s.simulated_risk];
      const name=`波動 ${Math.round(s.cv*100)}%`;
      const extra=paired ? `降低 ${(s.risk_reduction*100).toFixed(2)} 個百分點` : `模擬 95% 信賴區間 ${pct(s.ci_low)}–${pct(s.ci_high)}`;
      return `<div class="pair" ${tip(`${name}　${names[0]} ${pct(a)}，${names[1]} ${pct(b)}。${extra}`)}>
      <span>${name}</span><div>${fill(a/.3,'var(--accent)')}${fill(b/.3)}</div><b>${pct(a)}<br>${pct(b)}</b></div>`;
    }).join('');
  }

  function annual() {
    const pts=D.annual.map(([year,v],i)=>[98+i*140,170-(v-180000)/5000*145,year,v]);
    const points=pts.map(([x,y])=>x+','+y).join(' ');
    const [[prevYear,prev],[year,latest]]=D.annual.slice(-2);
    const change=n=>(n>=0?'增加 ':'減少 ')+yen(Math.abs(n));
    return `<svg class="trend" viewBox="0 0 448 212" role="group" aria-label="2023 至 2025 每趟消費，日圓">
      ${[180000,182500,185000].map((v,i)=>`<path d="M62 ${170-72.5*i}h369" stroke="#D7DDD8" stroke-dasharray="4 4"/><text x="0" y="${174-72.5*i}">${num(v)}</text>`).join('')}
      <path d="M66 24V170H431" stroke="#A2AEA8" stroke-width="1" fill="none"/><polygon points="98,170 ${points} 378,170" fill="var(--soft)"/><polyline points="${points}" fill="none" stroke="var(--forest)" stroke-width="2"/>
      ${pts.map(([x,y,year,v],i)=>`<g ${tip(`${year} 年・${yen(v)}${i?'　年增率 '+((v/pts[i-1][3]-1)*100).toFixed(2)+'%':''}`)}>
        <circle cx="${x}" cy="${y}" r="7" fill="var(--forest)" stroke="white" stroke-width="2"/>
        <text x="${x}" y="${y-(i===1?16:28)}" text-anchor="middle" class="amount-label">${yen(v)}</text>
        <text x="${x}" y="200" text-anchor="middle">${year}</text></g>`).join('')}</svg>
      <p class="insight">${year} 年每趟平均消費比 ${prevYear} 年<b>${change(latest-prev)}（${pct(Math.abs(latest/prev-1))}）</b>。其中購物${change(D.changes.Shopping)}，住宿${change(D.changes.Accommodation)}。</p>`;
  }

  function histogram() {
    const s=D.risks[1], B=s.budget_jpy, peak=Math.ceil(Math.max(...D.hist.map(x=>x[1]))/500)*500;
    const bars=D.hist.map(([end,n],i)=>{
      const low=end-D.width, over=low>=B;
      const label=`超過 ${yen(low)} 至 ${yen(end)}　${num(n)} 次（${pct(n/s.n)}）`;
      return `<button class="bin" style="--h:${n/peak*100}%;--c:${over?'var(--accent)':'var(--ink)'}" data-tip="${label}" aria-label="${label}">
        <i></i>${i===0||low%50000===0?`<span>${low/10000}萬</span>`:''}</button>`;
    }).join('');
    return `<div class="key">${dot('var(--ink)')}預算內　${dot('var(--accent)')}超支 ${num(s.simulated_risk*s.n)} 次（${pct(s.simulated_risk)}）</div>
      <div class="bars"><div class="y-axis"><span>${num(peak)} 次</span><span>${num(peak/2)}</span><span>0</span></div>${bars}<span class="last-tick">${D.hist.at(-1)[0]/10000}萬</span></div>
      <div class="spread axis-label"><small>每格 1 萬日圓，含上限、不含下限</small><small>境內總支出（日圓）</small></div>
      <div class="footnote">有 95% 的模擬支出不超過 ${yen(s.simulation_q95_jpy)}，理論第 95 百分位為 ${yen(s.theoretical_q95_jpy)}。</div>`;
  }
  const api={num,yen,pct,twd,icon,metric,fill,donut,compare,riskChart,distribution,allocation,table,studyBars,annual,histogram};
  if(typeof module==='object') module.exports=api; else root.TravelCharts=api;
})(globalThis);
