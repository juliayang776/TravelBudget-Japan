/* TravelBudget Japan V6: offline JS port of the V4 Python convex allocator. */
(function (root) {
  'use strict';
  const categories = [
    {key:'Accommodation',name:'住宿',base:57563,min:100,weight:5},
    {key:'Food and drink',name:'餐飲',base:38902,min:70,weight:5},
    {key:'Transportation',name:'交通',base:17811,min:80,weight:5},
    {key:'Shopping',name:'購物',base:59870,min:0,weight:1},
    {key:'Entertainment service',name:'娛樂體驗',base:7452,min:40,weight:2},
    {key:'Others',name:'其他',base:170,min:100,weight:3}
  ];
  const sum = a => a.reduce((x,y)=>x+y,0);
  // Numerical Recipes approximation to erfc; absolute error around 1e-7.
  function erfc(x) {
    const z=Math.abs(x), t=1/(1+.5*z);
    const a=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
    return x>=0?a:2-a;
  }
  function risk(f,v,b,c) {
    if (![f,v,b,c].every(x=>Number.isFinite(x)&&x>=0)) throw new Error('參數需為非負有限數字。');
    if(v===0||c===0)return Number(f+v>b);
    if(b<=f)return 1;
    const s=Math.sqrt(Math.log1p(c*c));
    return Math.max(0,Math.min(1,.5*erfc((Math.log((b-f)/v)+s*s/2)/(s*Math.SQRT2))));
  }
  function allocate(rows,target,personal) {
    const cut=rows.map(()=>0), coeff=rows.map(r=>r.base===0?0:(personal?r.weight/(r.base*r.base):1/r.base));
    const total=sum(rows.map(r=>r.base));
    for(let j=0;j<total-target;j++){
      let best=-1, score=Infinity;
      for(let i=0;i<rows.length;i++){
        const r=rows[i];
        if(cut[i]>=r.base-r.minimum)continue;
        const s=coeff[i]*(2*cut[i]+1);
        if(s<score || (s===score && (best<0 || r.key<rows[best].key))){best=i;score=s;}
      }
      if(best<0)throw new Error('無可行預算方案。');
      cut[best]++;
    }
    return rows.map((r,i)=>r.base-cut[i]);
  }
  function loss(rows,plan) { return sum(rows.map((r,i)=>r.base?r.weight*((r.base-plan[i])/r.base)**2:0)); }
  function solve({budget,cv,rows}) {
    if(!Number.isInteger(budget)||budget<0||budget>2000000||![.1,.2,.3].includes(cv))throw new Error('總預算須為 0–2,000,000 的整數日圓，並選擇波動情境。');
    if(rows.length!==6||new Set(rows.map(r=>r.key)).size!==6||!categories.every(c=>rows.some(r=>r.key===c.key)))throw new Error('消費類別不完整。');
    const rs=rows.map(r=>{
      if(!Number.isInteger(r.base)||r.base<0||r.base>1000000||!Number.isInteger(r.min)||r.min<0||r.min>100||!Number.isInteger(r.weight)||r.weight<1||r.weight>5)throw new Error('各項支出、保留比例及權重須為有效整數。');
      return {...r,minimum:r.key==='Accommodation'?r.base:Math.ceil(r.base*r.min/100)};
    });
    const total=sum(rs.map(r=>r.base)), minimum=sum(rs.map(r=>r.minimum)), f=rs.find(r=>r.key==='Accommodation').base;
    if(total>1000000)throw new Error('六項預期支出合計不得超過 1,000,000 日圓。');
    const original=risk(f,total-f,budget,cv);
    const s=Math.sqrt(Math.log1p(cv*cv)),mult=Math.exp(-s*s/2+1.6448536269514722*s);
    const required=Math.ceil(f+(minimum-f)*mult);
    const target=budget<f ? -1 : Math.min(total,f+Math.floor((budget-f)/mult));
    if(target<minimum)return {ok:false,minimum,required,original,total,rows:rs};
    const a=allocate(rs,target,false),p=allocate(rs,target,true);
    const la=loss(rs,a),lp=loss(rs,p);
    return {ok:true,total,minimum,required,target,reserve:budget-target,original,
      adjusted:risk(f,target-f,budget,cv),a,p,la,lp,improvement:la>0?100*(la-lp)/la:0,rows:rs};
  }
  const api={categories,solve,risk,allocate,loss};
  if(typeof module==='object'&&module.exports)module.exports=api; else root.TravelBudget=api;
})(typeof globalThis!=='undefined'?globalThis:this);
