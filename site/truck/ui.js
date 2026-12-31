const $=q=>document.querySelector(q), main=$('main'), hud=$('#hud'), act=$('[data-drive=action]')
let previous=0,acc=0,statusText='Підготовка офлайн…', pending
const stars=n=>[0,1,2].map(i=>data.stars.includes(n>6?goalId(episodes[n-7],i):n+':'+i)?'★':'☆').join('')
const groupStars=n=>[0,1,2].map(i=>stars(firstStage(n)+i)).join(' ')
const btn=(id,title,cls='',disabled=false)=>'<button data-id="'+id+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
const back=()=>btn('home','⌂ Меню','back')
const sound=()=>'<div class="channels">'+[['voice','Голос'],['sound','Ефекти'],['music','Музика']].map(([key,name])=>btn(key,(data[key]?'🔊 ':'🔇 ')+name)).join('')+'</div>'
function show(next){
  mode=next;clearInput();previous=acc=0
  document.body.dataset.screen=mode
  $('section').hidden=mode!=='ride'
  syncAudio()
  let html=''
  if(mode==='home'){
    html='<h1 class="top">МОНСТР-ТРАК<br><b>Велика пригода</b></h1><a class="back" href="../index.html">‹ Каталог</a>'+btn('settings','⚙️','corner')+
    '<div class="bottom stack"><div class="row">'+btn('garage','🛠 Гараж')+btn('map','▶ Грати','primary')+
    (data.trip?btn('resume','🚩 Продовжити'):'')+'</div><button id="offline" data-id="offline">'+statusText+'</button></div>'
  }
  if(mode==='map'){
    html=back()+'<h2>Обери пригоду</h2><div class="grid">'+adventures.map(({title,first})=>{
      const locked=data.completed<first-1
      const pictures=tracks.slice(first,first+3).map(t=>t[1]).join(' ')
      const award=data.completed>=first+2?' 🏅':''
      return btn('track'+first,'<span>'+pictures+'</span>'+title+'<strong>'+(locked?'🔒':groupStars(first)+award)+'</strong>','',locked)
    }).join('')+'</div><div class="row map-actions">'+btn('friends','🚕 Пригоди друзів')+btn('expeditions','🧭 Нові експедиції','primary')+'</div>'
  }
  if(mode==='friends'||mode==='expeditions'){
    const isNew=mode==='expeditions'
    html=btn('map','‹ Карта','back')+'<h2>'+(isNew?'Нові експедиції':'Пригоди друзів')+'</h2><div class="album'+(isNew?' expedition-album':'')+'">'+(isNew?expeditions:friendsEpisodes).map(e=>{
      const locked=!unlocked(e),won=data.badges.includes(e.id)
      return btn('track'+e.n,'<b>'+e.picture+'</b>'+e.title+'<strong>'+(locked?'🔒':stars(e.n)+(won?' '+e.badge:''))+'</strong>',won?'earned':'',locked)
    }).join('')+'</div>'+(mode==='friends'&&data.completed<3?'<div class="hint">Спершу поверни колесо другові 🛞</div>':'')
  }
  if(mode==='garage'){
    html=back()+'<div class="top stack"><h2>Мій гараж</h2><div class="row">'+colors.map((color,i)=>'<button aria-label="Колір '+(i+1)+'" class="swatch '+(data.color===i?'chosen':'')+'" data-id="color'+i+'" style="background:'+color+'"></button>').join('')+'</div></div>'+
    '<div class="bottom row">'+btn('normal','🛞 Великі',data.spring?'':'chosen')+btn('spring',data.completed<2?'🔒 Після звалища':'⬆ Пружини',data.spring?'chosen':'',data.completed<2)+btn('map','▶ Грати','primary')+'</div>'
  }
  if(mode==='settings')html=back()+'<div class="panel">Налаштування'+sound()+btn('reset','Скинути прогрес')+'</div>'
  if(mode==='pause')html='<div class="panel">Пауза'+btn('ride','▶ Продовжити','primary')+btn('return','🚩 Повернути на дорогу')+'<div class="row">'+btn(s.pack?expeditionMenu(s.pack):'map','🗺 Карта')+sound()+'</div></div>'
  if(mode==='win'&&!s.pack){
    const n=s.n
    html='<div class="top"><h2>🏅 '+tracks[n][2]+' '+groupStars(n)+'</h2><h2>'+(n===6?'Базові траси пройдено!':'Поїхали далі!')+'</h2></div><div class="bottom row">'+btn('garage','🛠 Гараж')+btn('track'+firstStage(n),'↻ Ще раз')+btn(n<6?'track'+(n+1):'map',n<6?'Далі ▶ '+tracks[n+1][1]:'🗺 Карта','primary')+'</div>'
  }
  if(mode==='win'&&s.pack){
    const e=s.pack, series=e.series==='expedition'?expeditions:friendsEpisodes, next=series[series.indexOf(e)+1]
    html='<div class="top"><h2>'+e.badge+' '+e.award+'</h2><h2>'+stars(e.n)+'</h2></div><div class="bottom row">'+btn(expeditionMenu(e),'🏅 Альбом')+btn('track'+e.n,'↻ Ще раз')+(next?btn('track'+next.n,'Далі '+next.picture,'primary'):'')+'</div>'
  }
  main.innerHTML=html
}
main.onclick=e=>{
  const id=e.target.closest('button')?.dataset.id
  if(!id)return
  unlock()
  if(id==='map'&&mode==='home'){show('map');say('hero_hello');return}
  if(id.startsWith('track')){
    const n=Number(id.slice(5)), e=episodes[n-7]
    if(e&&!unlocked(e)&&!data.preview)return
    return start(n)
  }
  if(id==='resume')return start(data.trip.n,data.trip)
  if(id==='return'){if(s.pack)return start(s.n,data.trip);restore(s);return show('ride')}
  if(id==='offline')return pending?applyUpdate():prepare()
  if(['voice','sound','music'].includes(id))data[id]=!data[id]
  else if(id==='reset'){if(confirm('Видалити всі зірки та відкриті траси?'))data=fresh()}
  else if(id.startsWith('color'))data.color=Number(id.slice(5))
  else if(id==='spring'||id==='normal')data.spring=id==='spring'
  else return show(id)
  save();show(mode)
}
$('#pause').onclick=()=>show('pause')
const speedometer=$('#speed')
function updateHUD(){
  const speed=Math.round(Math.abs(s.v)/5)
  const reading=speed+' км/год'
  if(speedometer.textContent!==reading){
    speedometer.textContent=reading
    speedometer.classList.toggle('fast',speed>=80)
  }
  const crane=s.actor==='crane'
  const left=$('[data-drive=left]'),right=$('[data-drive=right]')
  if(left.dataset.crane!==String(crane)){
    left.dataset.crane=String(crane)
    left.textContent=right.textContent=crane?'⇥':'➜'
    left.setAttribute('aria-label',crane?'Кран вліво':'Гальмо')
    right.setAttribute('aria-label',crane?'Кран вправо':'Газ')
  }
  const icon=action(), prompt=s.pack?!['','⬆','⏫'].includes(icon):icon==='🪝'||icon==='🔧'||icon==='🌉'
  act.hidden=!icon
  if(act.textContent!==icon)act.textContent=icon
  act.style.setProperty('--ready',(prompt?100:100-s.cool*100/jumpDelay())+'%')
  act.classList.toggle('pulse',prompt||s.n===1&&s.x<600||s.n===3&&s.x%4700>2270&&s.x%4700<2690&&!s.cool)
  $('[data-drive=right]').classList.toggle('pulse',s.n===1&&s.x<450)
  $('[data-drive=left]').classList.toggle('pulse',s.n===1&&s.x>900&&s.x<1550)
  const point=s.pack&&nextPoint()
  const tip=$('#mission-tip')
  tip.hidden=s.pack?.series!=='expedition'
  if(!tip.hidden)tip.textContent=point?.tip||'🎉 Чудово! Місію виконано!'
  const text=s.pack?(crane?'🏗️':s.actor==='friend'?'🚕':'🛻')+' '+(point?.icon||s.pack.picture)+' <progress max="100" value="'+(point?Math.floor(100*s.x/ends[s.n]):100)+'"></progress> '+stars(s.n):(1+(s.n-1)%3)+'/3 '+tracks[s.n][2]+(s.mission==='done'?'✓':'')+' <progress max="100" value="'+progress(s.n,s.x)+'"></progress> '+stars(s.n)
  if(hud.dataset.value!==text){hud.innerHTML=text;hud.dataset.value=text}
}
function frame(now){
  if(mode==='ride'){
    if(previous)acc+=Math.min(.1,(now-previous)/1000)
    previous=now
    while(acc>=dt&&mode==='ride'){acc-=dt;step()}
    updateHUD();motorTone()
  }
  draw(now/1000)
  requestAnimationFrame(frame)
}
function statusMessage(msg){
  statusText=msg
  if($('#offline'))$('#offline').textContent=msg
}
async function prepare(){
  if(!await bankReady){
    bankReady=decodeBank()
    return statusMessage('Голос недоступний · Повторити')
  }
  if(!document.querySelector('link[rel=manifest]'))return statusMessage('Локальна версія · можна грати без інтернету')
  if(document.querySelector('script[src]'))return statusMessage('Офлайн доступний у збірці Pages')
  if(!navigator.serviceWorker||location.protocol==='file:')return statusMessage('Для офлайн-підготовки відкрийте через HTTPS або localhost')
  try{
    const current=await navigator.serviceWorker.getRegistration('./')
    const reg=current?.scope===new URL('./',location.href).href
      ? current : await navigator.serviceWorker.register('./sw.js')
    const check=async()=>{
      if(reg.waiting&&reg.active){
        pending=reg.waiting;return statusMessage('Оновити гру ↻')
      }
      const worker=reg.installing
      if(worker){
        worker.onstatechange=()=>{
          if(worker.state==='redundant')statusMessage('Не вдалося зберегти гру · Повторити')
          else if(worker.state==='installed'||worker.state==='activated')setTimeout(check,50)
        }
        return
      }
      const active=(await navigator.serviceWorker.ready).active
      const port=new MessageChannel()
      port.port1.onmessage=e=>!pending&&statusMessage(e.data?'Готово до гри без інтернету · з голосом':'Кеш неповний · Повторити')
      active.postMessage('verify',[port.port2])
    }
    reg.onupdatefound=check
    if(reg.active&&navigator.onLine&&!reg.waiting&&!reg.installing)reg.update().catch(()=>{})
    await check()
  }catch{statusMessage('Не вдалося зберегти гру · Повторити')}
}
function applyUpdate(){
  navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
  pending.postMessage('activate')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)syncAudio()})
document.oncontextmenu=e=>e.preventDefault()
show('home');prepare();
// Local preview bypasses locks without awarding progress to the normal profile.
const preview=packById(new URLSearchParams(location.search).get('preview'))
if(preview&&['localhost','127.0.0.1',''].includes(location.hostname)){
  data=fresh();data.preview=true;start(preview.n)
}
requestAnimationFrame(frame)
