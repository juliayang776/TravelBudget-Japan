/* Daily journal arithmetic only. All amounts are integer yen.
   One-based days keep entries attached to their travel day if the start date moves. */
(function(root){
  'use strict';
  const M=typeof module==='object'?require('./model.js'):root.TravelBudget;
  const key='travelbudget.japan.journal.v1', ms=86400000;
  const categories=M.categories.map(r=>r.key);
  const pad=n=>String(n).padStart(2,'0');
  function today(d=new Date()){
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  }
  function stamp(date){
    if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('日期必須為年、月、日。');
    const t=Date.parse(date+'T00:00:00Z');
    if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date)throw Error('無效的日期。');
    return t;
  }
  const dateAt=(start,day)=>new Date(stamp(start)+(day-1)*ms).toISOString().slice(0,10);
  const dayOf=(start,date)=>(stamp(date)-stamp(start))/ms+1;
  function integer(n,min,max,name){
    if(typeof n==='string' && /^\d+$/.test(n))n=Number(n);
    if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(`${name}請填 ${min} 到 ${max} 的整數。`);
    return n;
  }
  function validate(source){
    if(!source||typeof source!=='object'||source.version!==1||!Array.isArray(source.entries))throw Error('無法辨識這份帳本版本，請保留原檔。');
    const {start}=source;
    stamp(start);
    if(start<'1900-01-01'||start>'9998-12-31')throw Error('請確認行程日期。');
    const days=integer(source.days,1,365,'天數');
    const budget=integer(source.budget,0,99999999,'總預算');
    const cash=integer(source.cash,0,99999999,'起始現金');
    const used=new Set();
    if(source.entries.length>10000)throw Error('每本最多支援 10,000 筆消費。');
    const entries=source.entries.map(x=>{
      if(!x||typeof x!=='object')throw Error('消費紀錄格式錯誤。');
      const id=integer(x.id,1,999999999999,'紀錄編號');
      if(used.has(id))throw Error('紀錄編號重複。');
      used.add(id);
      const day=integer(x.day,1,days,'已有消費的天次超出行程範圍。天次');
      const amount=integer(x.amount,1,99999999,'消費金額');
      const {category,payment,note}=x;
      if(!categories.includes(category)||!['cash','card'].includes(payment))throw Error('無法辨識消費類別或付款方式。');
      if(typeof note!=='string'||note.length>160)throw Error('備註請使用 160 字以內的文字。');
      return {id,day,category,payment,amount,note};
    });
    return {version:1,start,days,budget,cash,entries};
  }
  function fresh(budget,cash,start=today()){
    return validate({version:1,start,days:5,budget,cash,entries:[]});
  }
  function summary(book,day){
    integer(day,1,book.days,'天次');
    let prior=0,spent=0,paidCash=0,paidCard=0;
    for(const row of book.entries){
      if(row.day<day)prior+=row.amount;
      if(row.day===day)spent+=row.amount;
      if(row.payment==='cash')paidCash+=row.amount;
      else paidCard+=row.amount;
    }
    const left=book.budget-prior;
    const allowance=Math.floor(Math.max(0,left)/(book.days-day+1));
    const tomorrow=day===book.days?null:Math.floor(Math.max(0,left-spent)/(book.days-day));
    return {allowance,spent,remaining:allowance-spent,total:book.budget-paidCash-paidCard,
      cash:book.cash-paidCash,card:paidCard,tomorrow};
  }
  function upsert(book,row){
    if(row.id!=null&&!book.entries.some(x=>x.id===row.id))throw Error('找不到這筆消費，請重新載入。');
    const id=row.id??book.entries.reduce((max,x)=>Math.max(max,x.id),0)+1;
    const entries=row.id==null?[...book.entries,{...row,id}]:book.entries.map(x=>x.id===id?{...row}:x);
    return validate({...book,entries});
  }
  function restore(text){
    let raw;
    try{raw=JSON.parse(text.replace(/^\uFEFF/,''));}catch(e){throw Error('請選擇有效的 JSON 帳本。');}
    if(!raw||typeof raw!=='object')throw Error('不是有效的帳本。');
    if(raw.format==='travelbudget-japan-journal'){
      if(raw.version!==1)throw Error('不支援這個備份版本。');
      return validate(raw.book);
    }
    if(raw.version===1&&Array.isArray(raw.entries)&&raw.start)return validate(raw);
    // Explicit file import only. No probing or overwriting other localStorage keys.
    const source=raw.trip??raw.settings??raw;
    const rows=raw.expenses??raw.records??raw.transactions??raw.entries;
    if(!Array.isArray(rows)||!source)throw Error('缺少消費紀錄，原帳本未變動。');
    const start=source.startDate??source.start;
    const entries=rows.map((x,i)=>{
      const r=M.categories.find(c=>c.name===x.category||c.key===x.category);
      const pay=x.payment??x.method??x.paymentMethod;
      const payment=['cash','現金'].includes(pay)?'cash':['信用卡','刷卡','card','credit'].includes(pay)?'card':null;
      const day=x.date?dayOf(start,x.date):x.day;
      if(x.date&&x.day!=null&&Number(x.day)!==day)throw Error('日期與行程天次不符。');
      return {id:i+1,day,category:r?.key,payment,amount:x.amount??x.amountJPY??x.amountJpy,note:x.note??x.memo??''};
    });
    return validate({version:1,start,days:source.days??source.tripDays,budget:source.budget??source.totalBudget??source.budgetJPY,
      cash:source.cash??source.initialCash??source.startingCash,entries});
  }
  function backup(book){
    return JSON.stringify({format:'travelbudget-japan-journal',version:1,book:validate(book)},null,2);
  }
  function csv(book){
    const rows=[['日期','天次','類別','付款方式','金額（日圓）','備註']];
    for(const e of [...book.entries].sort((a,b)=>a.day-b.day||a.id-b.id)){
      const safe=/^\s*[=+@\-]/.test(e.note)?"'"+e.note:e.note;
      rows.push([dateAt(book.start,e.day),e.day,M.categories.find(x=>x.key===e.category).name,e.payment==='cash'?'現金':'信用卡',e.amount,safe]);
    }
    return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
  }
  const api={key,pad,today,stamp,dateAt,dayOf,fresh,validate,summary,upsert,restore,backup,csv};
  if(typeof module==='object')module.exports=api;else root.TravelLedger=api;
})(globalThis);
