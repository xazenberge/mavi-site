/* ===== Логика календаря МаВи. Связь с пультом: /api/site-busy (занятые даты) и /api/site-booking (заявка) ===== */
(function () {
  'use strict';
  var root = document.getElementById('mavi-calendar');
  if (!root) return;
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var PULT = (root.getAttribute('data-pult') || 'https://mavi-pult.tailc00853.ts.net').replace(/\/+$/, '');
  var TELEGRAM_BOT = 'https://t.me/MaViVaM_bot';
  var MAX_CHAT = 'https://max.ru/join/NVtofyQAPu3kRfwmH_9f9smuQFJgvzJGZ2PglZ9RyG0';
  var MONTHS_RU = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  var MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  var WEEKDAYS = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  function pad(n){ return String(n).padStart(2,'0'); }
  function keyOf(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function parseKey(k){ var p=k.split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); }
  function addDays(d,n){ var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()); x.setDate(x.getDate()+n); return x; }
  function sameDay(a,b){ return a&&b&&keyOf(a)===keyOf(b); }
  function fmtFull(d){ return d.getDate()+' '+MONTHS_GEN[d.getMonth()]+' '+d.getFullYear(); }
  function fmtMoney(n){ return Number(n).toLocaleString('ru-RU')+' ₽'; }
  function phoneDigits(raw){
    var d=String(raw||'').replace(/\D/g,'');
    if(d.length===10) d='7'+d;
    else if(d.length===11 && d.charAt(0)==='8') d='7'+d.slice(1);
    return d;
  }
  function formatRuPhone(raw){
    var d=String(raw||'').replace(/\D/g,'');
    if(!d) return '';
    if(d.length===11 && d.charAt(0)==='8') d='7'+d.slice(1);
    if(d.length===10) d='7'+d;
    if(d.charAt(0)!=='7') return '+'+d.slice(0,12);
    if(d.length>11) return '+'+d.slice(0,12);
    var r='+7';
    if(d.length>1) r+=' '+d.slice(1,4);
    if(d.length>4) r+=' '+d.slice(4,7);
    if(d.length>7) r+='-'+d.slice(7,9);
    if(d.length>9) r+='-'+d.slice(9,11);
    return r;
  }
  function validRuPhone(raw){
    var d=phoneDigits(raw);
    return (d.length===11 || d.length===12) && d.charAt(0)==='7';
  }

  var today = new Date(); today.setHours(0,0,0,0);
  var BUSY = [];
  var PRICE_OVERRIDES = new Map();
  function setRange(from,to,price){ for(var d=parseKey(from); d<=parseKey(to); d=addDays(d,1)) PRICE_OVERRIDES.set(keyOf(d),price); }
  setRange('2026-12-18','2026-12-23',10000);
  setRange('2026-12-24','2026-12-28',12000);
  setRange('2026-12-29','2027-01-03',15000);
  setRange('2027-01-04','2027-01-07',12000);
  setRange('2027-01-08','2027-01-10',9000);
  setRange('2027-02-23','2027-02-23',10000);
  setRange('2027-03-08','2027-03-08',10000);
  // 9 марта 2027 — выходной день: дом 8 000 ₽
  var WEEKEND_LIKE = {'2027-03-09': 1};
  function isSummer(d){ var m=d.getMonth(); return m>=4&&m<=8; }
  function isHoliday(d){ return PRICE_OVERRIDES.has(keyOf(d)); }
  function isNewYear(d){ var k=keyOf(d); return k>='2026-12-29'&&k<='2027-01-03'; }
  function nightPrice(d){
    var k=keyOf(d);
    if(PRICE_OVERRIDES.has(k)) return PRICE_OVERRIDES.get(k);
    if(WEEKEND_LIKE[k]) return 8000;
    var wd=d.getDay(), weekend=(wd===5||wd===6);
    if(isSummer(d)) return weekend?7000:4000;
    return weekend?8000:5000;
  }
  function stayCalc(a,b){
    var nights=Math.round((b-a)/86400000), total=0, discount=0, idx=0;
    for(var d=new Date(a); d<b; d=addDays(d,1)){
      var p=nightPrice(d); idx+=1;
      if(idx===2){
        if(isNewYear(d)){ discount=1000; p-=1000; }
        else if(isHoliday(d)){ discount=500; p-=500; }
      }
      total+=p;
    }
    return {nights:nights,total:total,discount:discount};
  }
  function isBusy(k){
    for(var i=0;i<BUSY.length;i++){ if(BUSY[i].from<=k && k<BUSY[i].to) return true; }
    return false;
  }
  function rangeValid(a,b){
    for(var d=new Date(a); d<b; d=addDays(d,1)){ if(isBusy(keyOf(d))) return false; }
    return true;
  }

  var view = new Date(today.getFullYear(), today.getMonth(), 1);
  var start=null, end=null, guests=2;
  var els = {
    months:$('#mvcalMonths'), prev:$('#mvcalPrev'), next:$('#mvcalNext'),
    startEl:$('#mvcalStart'), endEl:$('#mvcalEnd'),
    format:$('#mvcalFormat'), minus:$('#mvcalMinus'), plus:$('#mvcalPlus'), guestsEl:$('#mvcalGuests'),
    name:$('#mvcalName'), phone:$('#mvcalPhone'), contact:$('#mvcalContact'), submit:$('#mvcalSubmit'), hint:$('#mvcalHint'),
    busyNote:$('#mvcalBusyNote')
  };
  function renderMonth(base,node){
    var y=base.getFullYear(), m=base.getMonth();
    node.innerHTML='';
    var title=document.createElement('h4'); title.textContent=MONTHS_RU[m]+' '+y; node.appendChild(title);
    var week=document.createElement('div'); week.className='mvcal-week';
    WEEKDAYS.forEach(function(w){ var s=document.createElement('span'); s.textContent=w; week.appendChild(s); });
    node.appendChild(week);
    var days=document.createElement('div'); days.className='mvcal-days';
    var lead=(new Date(y,m,1).getDay()+6)%7;
    for(var i=0;i<lead;i++){ var e=document.createElement('div'); e.className='mvcal-day empty'; days.appendChild(e); }
    var totalDays=new Date(y,m+1,0).getDate();
    for(var day=1;day<=totalDays;day++){
      var date=new Date(y,m,day), k=keyOf(date);
      var btn=document.createElement('button'); btn.type='button'; btn.className='mvcal-day'; btn.dataset.date=k;
      var num=document.createElement('span'); num.className='d'; num.textContent=String(day); btn.appendChild(num);
      var price=document.createElement('span'); price.className='p';
      if(date<today){ btn.classList.add('disabled'); btn.disabled=true; }
      else if(isBusy(k)){ btn.classList.add('busy'); btn.disabled=true; price.textContent='занято'; }
      else { price.textContent=fmtMoney(nightPrice(date)); }
      if(sameDay(date,today)) btn.classList.add('today');
      if(sameDay(date,start)) btn.classList.add('start');
      if(sameDay(date,end)) btn.classList.add('end');
      if(start&&end&&date>start&&date<end) btn.classList.add('in-range');
      btn.appendChild(price);
      days.appendChild(btn);
    }
    node.appendChild(days);
  }
  function renderCalendar(){
    var month2=new Date(view.getFullYear(),view.getMonth()+1,1);
    var m1=$('.mvcal-month.first',els.months), m2=$('.mvcal-month.second',els.months);
    if(!m1){
      m1=document.createElement('div'); m1.className='mvcal-month first';
      m2=document.createElement('div'); m2.className='mvcal-month second';
      els.months.appendChild(m1); els.months.appendChild(m2);
    }
    renderMonth(view,m1); renderMonth(month2,m2);
  }
  function nightsCount(){ return (start&&end)?Math.round((end-start)/86400000):0; }
  function updateSummary(message){
    els.startEl.textContent=start?fmtFull(start):'выберите дату';
    els.endEl.textContent=end?fmtFull(end):'выберите дату';
    var nights=nightsCount(), fmt=els.format?els.format.value:'dome-night';
    if(nights>0 && fmt==='dome-night'){
      var calc=stayCalc(start,end);
      if(!message && calc.discount>0) message='Вторая ночь дешевле — скидка '+fmtMoney(calc.discount)+'.';
    }
    if(els.hint) els.hint.textContent=message||'';
  }
  function showBookingAccepted(contact){
    var box=document.getElementById('mvcalSuccess');
    var how=document.getElementById('mvcalSuccessHow');
    var via='Администратор МаВи свяжется с вами в ближайшее время.';
    if(contact==='telegram') via='Свяжемся с вами в Telegram.';
    else if(contact==='max') via='Свяжемся с вами в MAX.';
    else if(contact==='call') via='Перезвоним на указанный номер.';
    if(how) how.textContent=via;
    if(box){
      box.hidden=false;
      box.classList.add('is-on');
      box.scrollIntoView({behavior:'smooth',block:'center'});
    }
    updateSummary('');
  }
  function updGuests(){ els.guestsEl.textContent=guests+' '+(guests===1?'гость':(guests<5?'гостя':'гостей')); }

  if(els.phone){
    els.phone.setAttribute('placeholder','+7 900 000-00-00');
    els.phone.addEventListener('input',function(){
      var v=formatRuPhone(els.phone.value);
      if(els.phone.value!==v) els.phone.value=v;
    });
  }

  root.addEventListener('click',function(e){
    var cell=e.target.closest('.mvcal-day');
    if(!cell||cell.disabled||cell.classList.contains('empty')) return;
    var date=parseKey(cell.dataset.date);
    if(!start||(start&&end)){ start=date; end=null; }
    else if(date<=start){ start=date; end=null; }
    else {
      if(!rangeValid(start,date)){ start=date; end=null; renderCalendar(); updateSummary('В выбранный период есть занятые даты — выберите другие.'); return; }
      end=date;
    }
    renderCalendar(); updateSummary('');
  });
  els.prev.addEventListener('click',function(){
    var min=new Date(today.getFullYear(),today.getMonth(),1);
    var prev=new Date(view.getFullYear(),view.getMonth()-1,1);
    if(prev>=min) view=prev;
    renderCalendar();
  });
  els.next.addEventListener('click',function(){ view=new Date(view.getFullYear(),view.getMonth()+1,1); renderCalendar(); });
  els.minus.addEventListener('click',function(){ guests=Math.max(1,guests-1); updGuests(); });
  els.plus.addEventListener('click',function(){ guests=Math.min(6,guests+1); updGuests(); });
  els.format.addEventListener('change',function(){ updateSummary(''); });

  function loadBusy(){
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 6000) : null;
    fetch(PULT+'/api/site-busy',{cache:'no-store',signal:ctrl?ctrl.signal:undefined})
      .then(function(r){ return r.json(); })
      .then(function(data){
        if(timer) clearTimeout(timer);
        if(!data||!data.ok||!Array.isArray(data.busy)) throw new Error('bad');
        BUSY=data.busy.map(function(x){ return {from:String(x.from||x.start||''),to:String(x.to||x.end||'')}; }).filter(function(x){ return x.from&&x.to; });
        if(els.busyNote) els.busyNote.textContent = BUSY.length ? 'Занятые даты подтянуты из пульта броней. Если дата отмечена «занято» — она уже забронирована.' : 'Занятые даты подтянуты из пульта броней: сейчас все даты свободны.';
        if(start && end && !rangeValid(start,end)){ start=null; end=null; updateSummary('Часть выбранных дат уже занята — выберите другие.'); }
        renderCalendar();
      })
      .catch(function(){
        if(timer) clearTimeout(timer);
        if(els.busyNote) els.busyNote.textContent='Занятые даты сейчас не загрузились — свободные даты подтвердим вручную после заявки.';
        renderCalendar();
      });
  }
  function contactInfo(){
    var sel=els.contact;
    var value=sel?sel.value:'telegram';
    var label=(sel&&sel.options[sel.selectedIndex])?sel.options[sel.selectedIndex].text:'Telegram';
    return {value:value,label:label};
  }
  function buildMessage(){
    var opt=els.format.options[els.format.selectedIndex];
    var lines=['Здравствуйте! Хочу забронировать отдых в МаВи.',''];
    lines.push('Формат: '+(opt?opt.text:''));
    lines.push('Даты: '+(start?fmtFull(start):'не выбраны')+(end?' — '+fmtFull(end):''));
    if(start&&end) lines.push('Ночей: '+nightsCount());
    lines.push('Гостей: '+guests);
    if(start&&end&&els.format&&els.format.value==='dome-night') lines.push('Предварительная стоимость: '+fmtMoney(stayCalc(start,end).total));
    var name=els.name.value.trim(); if(name) lines.push('Меня зовут: '+name);
    var phone=els.phone.value.trim(); if(phone) lines.push('Телефон: '+phone);
    lines.push('Как удобно связаться: '+contactInfo().label);
    return lines.join('\n');
  }
  function postOnce(payload){
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 9000) : null;
    return fetch(PULT+'/api/site-booking',{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
      keepalive:true, signal: ctrl ? ctrl.signal : undefined
    }).then(function(r){
      if(timer) clearTimeout(timer);
      return r.json().then(function(j){
        if(!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('HTTP ' + r.status));
        return j;
      });
    }).catch(function(e){ if(timer) clearTimeout(timer); throw e; });
  }
  function postToPult(payload){
    return postOnce(payload).catch(function(){
      return new Promise(function(res){ setTimeout(res, 1200); }).then(function(){ return postOnce(payload); });
    });
  }
  function openTelegramFallback(msg){
    try { window.open(TELEGRAM_BOT+'?text='+encodeURIComponent(msg),'_blank','noopener'); } catch(e){}
  }
  els.submit.addEventListener('click',function(){
    if(!start||!end){
      updateSummary('Сначала выберите дату заезда и выезда в календаре.');
      root.scrollIntoView({behavior:'smooth',block:'center'});
      return;
    }
    var phone=els.phone.value.trim();
    var digits=phoneDigits(phone);
    if(!validRuPhone(phone)){
      updateSummary('Укажите телефон правильно: +7 900 000-00-00 (номер с 8 автоматически станет +7).');
      els.phone.focus();
      return;
    }
    phone='+'+digits;
    var opt=els.format.options[els.format.selectedIndex];
    var nights=nightsCount();
    var msg=buildMessage();
    var contact=contactInfo();
    var payload={
      kind:'booking',
      name:els.name.value.trim()||'Гость с сайта',
      phone:phone,
      contactMethod:contact.value,
      contactLabel:contact.label,
      format:els.format.value,
      formatLabel:opt?opt.text:'',
      dates:fmtFull(start)+' — '+fmtFull(end),
      nights:String(nights),
      guests:String(guests),
      total:(start&&end&&els.format.value==='dome-night')?fmtMoney(stayCalc(start,end).total):'',
      checkin:keyOf(start),
      checkout:keyOf(end),
      unit:'dome',
      page:location.href
    };
    if(els.submit.disabled) return;
    els.submit.disabled = true;
    updateSummary('Отправляем заявку…');
    postToPult(payload).then(function(){
      els.submit.disabled = false;
      showBookingAccepted(contact.value);
    }).catch(function(){
      els.submit.disabled = false;
      if(contact.value==='telegram'){
        openTelegramFallback(msg);
        updateSummary('Не удалось передать заявку автоматически — открыли Telegram, нажмите «Отправить» в чате.');
      } else if(contact.value==='max'){
        window.open(MAX_CHAT,'_blank','noopener');
        updateSummary('Не удалось передать заявку автоматически — открыли MAX, отправьте нам свой номер в чате «МаВи — гости».');
      } else {
        updateSummary('Не удалось передать заявку автоматически. Позвоните: +7 993 790-35-53 — примем заявку по телефону.');
      }
    });
  });

  updGuests();
  renderCalendar();
  updateSummary('');
  loadBusy();
  setInterval(loadBusy, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) loadBusy(); });
})();
