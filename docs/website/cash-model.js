/* V8: payment allocation on the existing personalized plan; no live FX or bank data. */
(function(root){
  'use strict';
  const M=typeof module==='object'&&module.exports?require('./model.js'):root.TravelBudget;
  const profiles={
    balanced:{'Accommodation':0,'Food and drink':50,'Transportation':30,'Shopping':10,'Entertainment service':20,'Others':100},
    cash:{'Accommodation':50,'Food and drink':80,'Transportation':70,'Shopping':60,'Entertainment service':70,'Others':100},
    card:{'Accommodation':0,'Food and drink':20,'Transportation':10,'Shopping':5,'Entertainment service':10,'Others':50}
  };
  const coverage={80:.8416212335729143,90:1.2815515655446004,95:1.6448536269514722};
  function expectedLeft(f,v,h,cv){
    if(v===0||cv===0)return Math.max(0,h-f-v);
    if(h<=f)return 0;
    const s2=Math.log1p(cv*cv),s=Math.sqrt(s2),t=h-f;
    // E[(H-F-VZ)+] = (H-F)*P(VZ <= H-F) - V*Phi(d-s).
    const p=1-M.risk(0,v,t,cv);
    const pm=1-M.risk(0,v*Math.exp(s2),t,cv);
    return Math.max(0,Math.min(h,t*p-v*pm));
  }
  function calculate({plan,ratios,owned,cv,budget}){
    if(!plan||!plan.ok||!Array.isArray(plan.rows)||!Array.isArray(plan.p)||plan.rows.length!==6||plan.p.length!==6)throw new Error('請先取得可行的個人化預算方案。');
    if(!Number.isInteger(owned)||owned<0||owned>2000000)throw new Error('已有日幣必須是 0–2,000,000 的整數。');
    if(!Number.isInteger(budget)||budget<0||![.1,.2,.3].includes(cv))throw new Error('請確認預算與 CV。');
    const rows=plan.rows.map((r,i)=>{
      const ratio=ratios[r.key],amount=plan.p[i];
      if(!Number.isInteger(ratio)||ratio<0||ratio>100||!Number.isInteger(amount)||amount<0)throw new Error('現金比例須為 0–100 的整數。');
      const cash=Math.round(amount*ratio/100);
      return {key:r.key,name:r.name,amount,ratio,cash,card:amount-cash};
    });
    const cash=rows.reduce((s,r)=>s+r.cash,0),card=rows.reduce((s,r)=>s+r.card,0);
    if(cash+card!==plan.target||plan.target>budget)throw new Error('分配合計不一致。');
    const fixed=rows.find(r=>r.key==='Accommodation').cash,variable=cash-fixed;
    const s=Math.sqrt(Math.log1p(cv*cv));
    const strategies=Object.entries(coverage).map(([level,z])=>{
      const minimum=Math.ceil(fixed+variable*Math.exp(-s*s/2+s*z));
      const exchange=Math.ceil(Math.max(0,minimum-owned)/1000)*1000;
      // Carry required amount using existing notes first; any already-held excess can stay home.
      const useOwned=Math.min(owned,minimum),carry=useOwned+exchange;
      return {level:+level,minimum,exchange,useOwned,carry,leftHome:owned-useOwned,
        shortage:M.risk(fixed,variable,carry,cv),expectedLeft:expectedLeft(fixed,variable,carry,cv),
        cashBuffer:carry-cash,otherFunds:budget-carry,
        cardBuffer:budget-carry-card,feasible:carry+card<=budget};
    });
    return {rows,cash,card,fixed,variable,strategies,budget,target:plan.target};
  }
  const api={profiles,calculate,expectedLeft};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.TravelCash=api;
})(typeof globalThis!=='undefined'?globalThis:this);
