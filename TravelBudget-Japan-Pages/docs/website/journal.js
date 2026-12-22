(function(){
  'use strict';
  const L=TravelLedger, $=id=>document.getElementById(id), {yen,icon}=TravelCharts;
  const cats=TravelBudget.categories;
  const names=['bed','food','train','bag','camera','more'];
  const money=n=>n<0?'−'+yen(-n):yen(n);
  const el=(tag,cls,txt)=>{
    const item=document.createElement(tag);item.className=cls;
    if(txt!=null)item.textContent=txt;
    return item;
  };
  function suggested(){
    const budget=window.TravelPlan.current?.input.budget;
    const s=TravelCashUI.current?.selected;
    return {budget:budget??0,cash:s?.feasible?s.carry:0};
  }
  let initial=suggested(), book=L.fresh(initial.budget,initial.cash);
  let editing=null,removing=null,staged=null,raw=null,saved=false,readOnly=false,memory=false,hasChanges=false;
  function error(id,text){
    $(id).textContent=text;
    $(id).hidden=!text;
  }
  try{
    raw=localStorage.getItem(L.key);
    if(raw!==null){
      try{book=L.validate(JSON.parse(raw));saved=true;}
      catch(e){
        readOnly=true;
        error('storage-message','這台裝置上的帳本無法讀取，已停止寫入。請先下載原始 JSON 檔案檢查。');
      }
    }
  }catch(e){
    memory=true;
    error('storage-message','瀏覽器不允許本機儲存。目前可暫時記帳，關閉前請下載 JSON 備份。');
  }
  let day=Math.min(book.days,Math.max(1,L.dayOf(book.start,L.today())));
  const pretty=d=>d.slice(5).replace('-',' / ');
  function save(next){
    next=L.validate(next);
    if(readOnly)throw Error('為保護原始資料，已停止寫入。請先確認本機帳本。');
    if(!memory){
      const encoded=JSON.stringify(next);
      try{
        if(localStorage.getItem(L.key)!==raw){
          readOnly=true;
          throw Error('帳本已在其他視窗變更，請重新載入。');
        }
        localStorage.setItem(L.key,encoded);
        raw=encoded;saved=true;
      }catch(e){
        if(readOnly)throw e;
        memory=true;saved=false;
        error('storage-message','本機儲存失敗，變更暫存在此頁。關閉前請下載 JSON 備份。');
      }
    }
    book=next; hasChanges=true;
  }
  addEventListener('storage',e=>{
    if((e.key===L.key||e.key===null)&&!memory){
      readOnly=true;
      error('storage-message','其他分頁已變更帳本。為了避免覆蓋資料，請重新載入後再記帳。');
    }
  });

  $('cats').innerHTML=cats.map((r,i)=>`<label><input name="category" type="radio" value="${i}" ${i===1?'checked':''}>${icon(names[i])}<span>${r.name}</span></label>`).join('');
  function paintTrip(){
    $('cover-date').dateTime=book.start;
    $('cover-date').textContent=book.start.replaceAll('-','.');
    $('cover-days').textContent=L.pad(book.days);
    const strip=$('days');
    strip.innerHTML=Array.from({length:book.days},(_,i)=>{
      const date=L.dateAt(book.start,i+1);
      return `<button type="button" data-day="${i+1}" aria-label="第 ${i+1} 天，${date}" aria-pressed="${day===i+1}"><b>DAY ${L.pad(i+1)}</b><small>${pretty(date)}</small></button>`;
    }).join('');
    $('day-prev').disabled=day===1;$('day-next').disabled=day===book.days;
    const active=strip.querySelector('[aria-pressed=true]');
    strip.scrollLeft=active.offsetLeft-(strip.clientWidth-active.clientWidth)/2;
  }
  const stat=(title,n,cls='')=>`<div class="figure ${cls}"><span>${title}</span><b class="${n<0?'over':''}">${n===null?'行程結束':money(n)}</b></div>`;
  function paintStats(){
    const s=L.summary(book,day), date=L.dateAt(book.start,day);
    $('memo-day').textContent='DAY '+L.pad(day);
    const exceeded=s.remaining<0;
    const old=$('balance')?.textContent;
    const prev=s.cash<0?'現金已超出起始金額，請核對付款方式或調整現金。':s.total<0?'整趟旅費已超支，請留意後續開銷。':'';
    $('journal-stats').innerHTML=`<div class="spread">
      <h2>${exceeded?'今天已超出預算':'今天還能花多少？'}</h2><time class="datestamp" datetime="${date}">${date.replaceAll('-','.')}</time></div>
      <div class="balance-row"><strong class="${exceeded?'over':''}" id="balance">${money(s.remaining)}</strong></div>
      <div class="figures">${stat('當日預算',s.allowance)}${stat('今日已花',s.spent)}${stat('整趟剩餘預算',s.total)}
        ${stat('現金餘額',s.cash)}${stat('累計刷卡',s.card)}${stat('明日預估預算',s.tomorrow)}</div>
      ${prev?`<p class="alert">${prev}</p>`:''}`;
    $('balance').classList.toggle('long',money(s.remaining).length>7);
    $('balance').classList.toggle('very-long',money(s.remaining).length>11);
    $('balance').classList.toggle('large-debt',money(s.remaining).length>15);
    if(old!==$('balance').textContent)$('balance').classList.add('reveal');
  }
  function paintEntries(){
    const rows=book.entries.filter(row=>$('show-all').checked||row.day===day).sort((a,b)=>a.day-b.day||b.id-a.id);
    $('entry-count').textContent=L.pad(rows.length);
    $('expense-csv').disabled=book.entries.length===0;
    $('save-status').textContent=readOnly?'已停止寫入':memory?'暫存於此頁':saved?'已儲存於這台裝置':'輸入第一筆消費後自動儲存';
    const list=$('entries');
    list.replaceChildren();
    if(rows.length===0){
      list.append(el('p','empty',$('show-all').checked?'這趟旅程還沒有消費紀錄。':'這天還沒有消費紀錄。'));
      return;
    }
    const header=el('div','entry entry-head');
    for(const txt of ['日期','類別','付款方式','備註','金額（日圓）',''])header.append(el('span','',txt));
    list.append(header);
    const frag=document.createDocumentFragment();
    for(const row of rows){
      const item=el('div',row.note.length>12?'entry wide-note':'entry'), j=cats.findIndex(r=>r.key===row.category);
      const info=el('b','catlabel');
      info.innerHTML=icon(names[j])+cats[j].name;
      item.append(el('time','',L.dateAt(book.start,row.day).replaceAll('-','.')),info,
        el('span','pay',row.payment==='cash'?'現金':'刷卡'),el('span','note-text',row.note||'—'),el('b','cost-val',money(row.amount)));
      const actions=el('div','entry-buttons');
      for(const [act,title] of [['edit','編輯'],['trash','刪除']]){
        const b=el('button','entry-action');
        b.dataset.id=row.id;b.dataset.action=act;
        b.title=title;b.setAttribute('aria-label',title+cats[j].name+money(row.amount));
        b.innerHTML=icon(act); actions.append(b);
      }
      item.append(actions);frag.append(item);
    }
    list.append(frag);window.bookIcons?.();
  }
  function paint(){paintTrip();paintStats();paintEntries();}
  function cancel(){
    editing=null;$('spend-form').reset();$('cancel-edit').hidden=true;
    $('form-title').textContent='記一筆消費';$('add-entry').querySelector('span').textContent='新增消費';
    $('add-entry').querySelector('i').hidden=false;
    error('expense-error','');
  }
  let timer;
  function notice(txt){
    clearTimeout(timer);const tag=$('stamp');tag.textContent=txt;tag.hidden=false;
    timer=setTimeout(()=>tag.hidden=true,1550);
  }
  function flip(to,focus){
    if(to<1||to>book.days||to===day)return;
    if(editing!==null)cancel();
    day=to;paint();
    if(focus)$('days').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    const page=document.querySelector('.ledger');
    page.classList.remove('flipping');void page.offsetWidth;page.classList.add('flipping');
  }
  $('days').addEventListener('click',e=>{
    const target=e.target.closest('[data-day]');
    if(target)flip(Number(target.dataset.day),true);
  });
  $('days').addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();flip(day+(e.key==='ArrowRight'?1:-1),true);
    }
  });
  $('day-prev').onclick=()=>flip(day-1);
  $('day-next').onclick=()=>flip(day+1);
  $('show-all').onchange=paintEntries;
  $('cancel-edit').onclick=cancel;
  $('spend-form').onsubmit=e=>{
    e.preventDefault();
    try{
      const data=new FormData(e.currentTarget);
      save(L.upsert(book,{id:editing,day,category:cats[+data.get('category')].key,payment:data.get('payment'),amount:$('expense').value,note:$('memo').value.trim()}));
      notice(editing==null?'已記帳 ✓':'已更新 ✓');
      cancel(); paint();
    }catch(err){error('expense-error',err.message);}
  };
  $('entries').onclick=e=>{
    const action=e.target.closest('button[data-id]');
    if(!action)return;
    const row=book.entries.find(x=>x.id===Number(action.dataset.id));
    if(!row)return;
    if(action.dataset.action==='edit'){
      flip(row.day,false);
      editing=row.id;
      $('expense').value=row.amount;$('memo').value=row.note;
      document.querySelector(`[name="category"][value="${cats.findIndex(x=>x.key===row.category)}"]`).checked=true;
      document.querySelector(`[name="payment"][value="${row.payment}"]`).checked=true;
      $('form-title').textContent='編輯消費';$('add-entry').querySelector('span').textContent='儲存修改';
      $('add-entry').querySelector('i').hidden=true;
      $('cancel-edit').hidden=false;
      $('spend-form').scrollIntoView({block:'center'});$('expense').focus({preventScroll:true});
    }else{
      removing=row.id;
      $('delete-note').textContent=`${L.dateAt(book.start,row.day)}　${cats.find(x=>x.key===row.category).name}　${money(row.amount)}　${row.note}`;
      $('delete-dialog').showModal();
    }
  };
  $('keep-entry').onclick=()=>$('delete-dialog').close();
  $('confirm-delete').onclick=()=>{
    try{
      save({...book,entries:book.entries.filter(x=>x.id!==removing)});
      if(editing===removing)cancel();
      paint();notice('已刪除');
    }catch(e){error('storage-message',e.message);}
    $('delete-dialog').close();
  };
  $('trip-button').onclick=()=>{
    $('start').value=book.start;$('duration').value=book.days;
    $('trip-budget').value=book.budget;$('trip-cash').value=book.cash;
    $('use-plan').disabled=!TravelCashUI.current?.selected.feasible;
    error('trip-error','');$('trip-dialog').showModal();
  };
  $('use-plan').onclick=()=>{
    const {budget,cash}=suggested();$('trip-budget').value=budget;$('trip-cash').value=cash;
  };
  $('trip-form').onsubmit=e=>{
    e.preventDefault();
    try{
      save({...book,start:$('start').value,days:$('duration').value,budget:$('trip-budget').value,cash:$('trip-cash').value});
      day=Math.min(day,book.days);paint();$('trip-dialog').close();notice('行程已更新');
    }catch(err){error('trip-error',err.message);}
  };
  function download(text,type,name){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
    a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  $('expense-csv').onclick=()=>download(L.csv(book),'text/csv','消費明細-'+book.start+'.csv');
  $('backup').onclick=()=>download(readOnly&&raw!==null?raw:L.backup(book),'application/json','旅算帳本-'+book.start+'.json');
  $('backup-button').onclick=()=>{
    $('restore-file').value='';$('restore').hidden=true;staged=null;
    $('preview').textContent='檔案會先在本機檢查，確認前不會變更帳本。';
    $('backup-dialog').showModal();
  };
  $('restore-file').onchange=async()=>{
    const file=$('restore-file').files[0];staged=null;$('restore').hidden=true;
    if(!file)return;
    try{
      if(file.size>12000000)throw Error('檔案過大，請選擇 12 MB 以內的 JSON。');
      const text=await file.text();
      if(file!==$('restore-file').files[0])return;
      staged=L.restore(text);
      $('preview').textContent=`將還原 ${staged.start} 起 ${staged.days} 天的 ${staged.entries.length} 筆消費，總預算 ${yen(staged.budget)}。這會取代目前的 ${book.entries.length} 筆，請先下載備份。`;
      $('restore').hidden=false;
    }catch(err){$('preview').textContent=err.message;}
  };
  $('restore').onclick=()=>{
    if(!staged)return;
    try{
      save(staged);staged=null;day=1;cancel();paint();$('backup-dialog').close();notice('已還原 ✓');
    }catch(err){$('preview').textContent=err.message;}
  };
  function open(){
    if(!saved&&!hasChanges&&!readOnly){
      book={...book,...suggested()};
    }
    paint();
  }
  window.JournalUI={open};
  open();
})();
