(()=>{
"use strict";
const d=window.CLUB_DATA, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], storeKey='umn-preview-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(storeKey)||'{}')}catch{return {}}};
let saved=read(); let state={leads:Array.isArray(saved.leads)?saved.leads:[],prices:saved.prices||{},events:Array.isArray(saved.events)?saved.events:d.events.map(e=>({...e}))};
function save(){try{localStorage.setItem(storeKey,JSON.stringify(state));return true}catch{return false}}
const safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const programName=id=>d.progs.find(p=>p.id===id)?.title||'Подобрать программу';
const actualPrice=r=>state.prices[r.id]||r.price;
function priceLabels(){
 for(let el of $$('[data-price]')){const r=d.rows.find(x=>x.id===el.dataset.price);if(r)el.textContent=actualPrice(r)}
 for(let el of $$('[data-program-price]')){
  let pid=el.dataset.programPrice;if(!d.rows.some(r=>r.pid===pid&&state.prices[r.id]))continue;
  const rs=d.rows.filter(r=>r.pid===pid),vals=rs.map(r=>parseInt(actualPrice(r).replace(/[^0-9]/g,''),10)).filter(v=>Number.isFinite(v));
  if(vals.length){let n=Math.min(...vals);el.textContent=(new Set(vals).size>1?'от ':'')+n.toLocaleString('ru-RU')+' ₽'+(pid==='prodlenka'?' / месяц':['skorochtenie','calligraphy','school-help','logoped'].includes(pid)?' / занятие':'')}
 }
}
priceLabels();
const burger=$('.burger'),nav=$('.nav');burger?.addEventListener('click',()=>{let open=nav.classList.toggle('open');burger.setAttribute('aria-expanded',open?'true':'false');burger.textContent=open?'×':'☰'});
let filter='all';
function filterCards(){let age=$('#ageFilter')?.value||'all',count=0;for(let card of $$('.program-card')){let show=(filter==='all'||card.dataset.cat===filter)&&(age==='all'||(+age>=+card.dataset.ageMin&&+age<=+card.dataset.ageMax));card.hidden=!show;count+=+show}const empty=$('#emptyPrograms');if(empty)empty.hidden=!!count}
for(let b of $$('[data-filter]')) b.addEventListener('click',()=>{filter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.classList.toggle('selected',x===b));filterCards()});
$('#ageFilter')?.addEventListener('change',filterCards);
$('#priceFilter')?.addEventListener('change',e=>{for(let r of $$('tr[data-pid]'))r.hidden=e.target.value!=='all'&&r.dataset.pid!==e.target.value});
const hero=$('.hero-cover');for(let b of $$('[data-hero]'))b.addEventListener('click',()=>{if(hero){hero.style.backgroundImage='url(/assets/club-'+b.dataset.hero.padStart(2,'0')+'.webp)';$$('[data-hero]').forEach(x=>x.classList.toggle('on',x===b))}});
const dialog=$('#bookDialog'),form=$('#bookForm'),status=$('.formstatus');
function openBook(pid){form.reset();status.textContent='';form.elements.program.value=d.progs.some(p=>p.id===pid)?pid:'';dialog.showModal()}
document.addEventListener('click',e=>{let b=e.target.closest('[data-book]');if(b){e.preventDefault();openBook(b.dataset.book)}});
for(let el of $$('dialog .close'))el.addEventListener('click',()=>el.closest('dialog').close());
for(let el of $$('dialog'))el.addEventListener('click',e=>{if(e.target===el)el.close()});
form?.addEventListener('submit',e=>{e.preventDefault();let f=new FormData(form);const lead={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:String(f.get('name')).trim(),phone:String(f.get('phone')).trim(),age:f.get('age'),program:f.get('program'),created:new Date().toISOString(),status:'Новая'};if(!lead.name||lead.phone.replace(/\D/g,'').length<7){status.textContent='Укажите тестовое имя и корректный номер.';return}state.leads.unshift(lead);if(save()){status.textContent='Тестовая заявка сохранена. Посмотреть её можно в демо-CRM.';form.reset()}else{state.leads.shift();status.textContent='Не удалось сохранить данные в браузере.'}});
for(let b of $$('[data-photo]'))b.addEventListener('click',()=>{let dlg=$('#lightbox');$('img',dlg).src=b.dataset.photo;dlg.showModal()});
function eventHtml(e){return '<article class="event"><div class="event-photo"><img src="/assets/club-'+String(e.pic).padStart(2,'0')+'.webp" alt="Фото занятий" loading="lazy"><span>'+safe(e.tag)+'</span></div><div><small>'+safe(e.date)+'</small><h3>'+safe(e.title)+'</h3><p>'+safe(e.description)+'</p><button class="btn outline" data-book="">Узнать подробнее</button></div></article>'}
const eventGrid=$('#eventGrid');if(eventGrid&&Array.isArray(saved.events)){eventGrid.innerHTML=state.events.map(eventHtml).join('')||'<p class="empty">Скоро здесь появятся новые события.</p>'}
const admin=$('#adminContent');if(!admin)return;
let panel='leads';const statuses=['Новая','Связались','Записан','Закрыта'];function showNotice(t){const n=$('.admin-message',admin);if(n)n.textContent=t}
function leadRow(l){return '<tr><td><strong>'+safe(l.name)+'</strong><small>'+safe(l.phone)+'</small></td><td>'+safe(l.age)+'</td><td>'+safe(programName(l.program))+'</td><td>'+new Date(l.created).toLocaleDateString('ru-RU')+'</td><td><select class="editable" data-status="'+safe(l.id)+'">'+statuses.map(s=>'<option '+(s===l.status?'selected':'')+'>'+s+'</option>').join('')+'</select></td><td><button class="tiny-btn" data-delete-lead="'+safe(l.id)+'">Удалить</button></td></tr>'}
function renderLeads(){
 let total=state.leads.length,newcount=state.leads.filter(l=>l.status==='Новая').length,booked=state.leads.filter(l=>l.status==='Записан').length;
 admin.innerHTML='<div class="admin-summary"><div class="admin-stat"><strong>'+total+'</strong>Все заявки</div><div class="admin-stat"><strong>'+newcount+'</strong>Новые</div><div class="admin-stat"><strong>'+booked+'</strong>Записаны</div></div><div class="admin-actions"><button class="btn primary" data-book="">Добавить тестовую заявку</button><button class="btn outline" id="csvExport">Экспорт CSV</button><button class="btn outline" id="clearLeads">Очистить тестовые заявки</button></div><p class="admin-message" role="status"></p>'+(total?'<div class="table-scroll"><table><thead><tr><th>Имя и телефон</th><th>Возраст</th><th>Занятие</th><th>Дата</th><th>Статус</th><th></th></tr></thead><tbody>'+state.leads.map(leadRow).join('')+'</tbody></table></div>':'<div class="empty">Пока нет тестовых заявок. Создайте одну через форму записи.</div>');
}
function renderPrices(){admin.innerHTML='<p>Редактирование стоимости в демонстрационной версии. Сохраните изменения, чтобы увидеть их в таблицах сайта на этом устройстве.</p><form id="priceAdmin" class="admin-form"><div class="table-scroll"><table><thead><tr><th>Программа</th><th>Группа</th><th>Стоимость</th></tr></thead><tbody>'+d.rows.map(r=>'<tr><td>'+safe(r.program)+'</td><td>'+safe(r.group)+'</td><td><input class="editable" name="'+r.id+'" value="'+safe(actualPrice(r))+'" required maxlength="45" aria-label="'+safe(r.program+' '+r.group)+'"></td></tr>').join('')+'</tbody></table></div><button class="btn primary" type="submit">Сохранить цены</button><button class="btn outline" id="resetPrices" type="button">Вернуть исходный прайс</button><p class="admin-message" role="status"></p></form>'}
function renderEvents(){
 admin.innerHTML='<p>Меняйте тексты, добавляйте и удаляйте карточки. Изменения видны на главной странице и в афише этого браузера.</p><button class="btn primary" id="addEvent">Добавить событие</button><p class="admin-message" role="status"></p>'+state.events.map(e=>'<form class="admin-form admin-event" data-event-id="'+safe(e.id)+'"><label>Название<input name="title" value="'+safe(e.title)+'" required maxlength="80"></label><label>Категория<input name="tag" value="'+safe(e.tag)+'" required maxlength="45"></label><label>Дата или период<input name="date" value="'+safe(e.date)+'" required maxlength="60"></label><label>Изображение<select name="pic">'+[3,6,22,37,41,44,46].map(i=>'<option value="'+i+'" '+(i===Number(e.pic)?'selected':'')+'>Фото '+i+'</option>').join('')+'</select></label><label class="wide">Описание<textarea name="description" required maxlength="300">'+safe(e.description)+'</textarea></label><button class="btn primary" type="submit">Сохранить</button><button class="btn outline" type="button" data-delete-event="'+safe(e.id)+'">Удалить</button></form>').join('');
}
function render(){if(panel==='leads')renderLeads();else if(panel==='prices')renderPrices();else renderEvents()}
for(let b of $$('[data-admin]'))b.addEventListener('click',()=>{panel=b.dataset.admin;$$('[data-admin]').forEach(x=>x.classList.toggle('selected',x===b));render()});
admin.addEventListener('change',e=>{if(e.target.matches('[data-status]')){let lead=state.leads.find(l=>l.id===e.target.dataset.status);if(lead){lead.status=e.target.value;save();renderLeads();showNotice('Статус сохранён.')}}});
admin.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.deleteLead){state.leads=state.leads.filter(l=>l.id!==b.dataset.deleteLead);save();renderLeads()}
 if(b.id==='clearLeads'&&confirm('Удалить все тестовые заявки из этого браузера?')){state.leads=[];save();renderLeads();showNotice('Тестовые заявки удалены.')}
 if(b.id==='csvExport'){const csv=(v)=>'"'+String(v??'').replaceAll('"','""').replace(/^[=+@-]/,"'$&")+'"';let lines=[['Имя','Телефон','Возраст','Программа','Дата','Статус'],...state.leads.map(l=>[l.name,l.phone,l.age,programName(l.program),l.created,l.status])].map(r=>r.map(csv).join(';')).join('\n');let url=URL.createObjectURL(new Blob(['\ufeff'+lines],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='test-zayavki.csv';a.click();URL.revokeObjectURL(url)}
 if(b.id==='resetPrices'){state.prices={};save();renderPrices();showNotice('Исходные цены восстановлены.')}
 if(b.id==='addEvent'){state.events.unshift({id:'e'+Date.now(),title:'Новое событие',tag:'Афиша',date:'Уточняется',description:'Добавьте описание события.',pic:44});save();renderEvents()}
 if(b.dataset.deleteEvent){state.events=state.events.filter(x=>x.id!==b.dataset.deleteEvent);save();renderEvents();showNotice('Карточка удалена.')}
});
admin.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='priceAdmin'){let f=new FormData(e.target);for(let r of d.rows){let value=String(f.get(r.id)||'').trim();if(value&&value!==r.price)state.prices[r.id]=value;else delete state.prices[r.id]}save();renderPrices();showNotice('Цены сохранены.');return}if(e.target.dataset.eventId){let ev=state.events.find(x=>x.id===e.target.dataset.eventId);if(ev){let f=new FormData(e.target);for(let field of ['title','tag','date','description'])ev[field]=String(f.get(field)).trim();ev.pic=+f.get('pic');save();renderEvents();showNotice('Событие сохранено.')}}});
document.addEventListener('click',e=>{if(e.target.closest('[data-book]'))return;});
dialog?.addEventListener('close',()=>{if(panel==='leads')renderLeads()});render();
})();
