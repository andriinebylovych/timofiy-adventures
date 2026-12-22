const $=q=>document.querySelector(q), main=$('main'), hud=$('#hud'), act=$('[data-drive=action]')
let previous=0,acc=0,statusText='Підготовка офлайн…', pending
const stars=n=>[0,1,2].map(i=>data.stars.includes(n+':'+i)?'★':'☆').join('')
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
    }).join('')+'</div>'
  }
  if(mode==='garage'){
    html=back()+'<div class="top stack"><h2>Мій гараж</h2><div class="row">'+colors.map((color,i)=>'<button aria-label="Колір '+(i+1)+'" class="swatch '+(data.color===i?'chosen':'')+'" data-id="color'+i+'" style="background:'+color+'"></button>').join('')+'</div></div>'+
    '<div class="bottom row">'+btn('normal','🛞 Великі',data.spring?'':'chosen')+btn('spring',data.completed<2?'🔒 Після звалища':'⬆ Пружини',data.spring?'chosen':'',data.completed<2)+btn('map','▶ Грати','primary')+'</div>'
  }
  if(mode==='settings')html=back()+'<div class="panel">Налаштування'+sound()+btn('reset','Скинути прогрес')+'</div>'
  if(mode==='pause')html='<div class="panel">Пауза'+btn('ride','▶ Продовжити','primary')+btn('return','🚩 Повернути на дорогу')+'<div class="row">'+btn('map','🗺 Карта')+sound()+'</div></div>'
  if(mode==='win'){
    const n=s.n
    html='<div class="top"><h2>🏅 '+tracks[n][2]+' '+groupStars(n)+'</h2><h2>'+(n===6?'Усі траси пройдено!':'Поїхали далі!')+'</h2></div><div class="bottom row">'+btn('garage','🛠 Гараж')+btn('track'+firstStage(n),'↻ Ще раз')+btn(n<6?'track'+(n+1):'map',n<6?'Далі ▶ '+tracks[n+1][1]:'🗺 Карта','primary')+'</div>'
  }
  main.innerHTML=html
}
main.onclick=e=>{
  const id=e.target.closest('button')?.dataset.id
  if(!id)return
  unlock()
  if(id==='map'&&mode==='home'){show('map');say('hero_hello');return}
  if(id.startsWith('track'))return start(Number(id.slice(5)))
  if(id==='resume')return start(data.trip.n,data.trip)
  if(id==='return'){restore(s);return show('ride')}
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
  const icon=action(), prompt=icon==='🪝'||icon==='🔧'||icon==='🌉'
  act.hidden=!icon
  if(act.textContent!==icon)act.textContent=icon
  act.style.setProperty('--ready',(prompt?100:100-s.cool*100/jumpDelay())+'%')
  act.classList.toggle('pulse',prompt||s.n===1&&s.x<600||s.n===3&&s.x%4700>2270&&s.x%4700<2690&&!s.cool)
  $('[data-drive=right]').classList.toggle('pulse',s.n===1&&s.x<450)
  $('[data-drive=left]').classList.toggle('pulse',s.n===1&&s.x>900&&s.x<1550)
  const text=(1+(s.n-1)%3)+'/3 '+tracks[s.n][2]+(s.mission==='done'?'✓':'')+' <progress max="100" value="'+progress(s.n,s.x)+'"></progress> '+stars(s.n)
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
show('home');prepare();requestAnimationFrame(frame)
