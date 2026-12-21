const $=q=>document.querySelector(q), main=$('main'), hud=$('#hud'), act=$('[data-drive=action]')
let previous=0,acc=0,statusText='Підготовка офлайн…', pending
const stars=n=>[0,1,2].map(i=>data.stars.includes(n+':'+i)?'★':'☆').join('')
const btn=(id,title,cls='',disabled=false)=>'<button data-id="'+id+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
const back=()=>btn('home','⌂ Меню','back')
const sound=()=>btn('sound',data.sound?'🔊 Звук':'🔇 Без звуку')
function show(next){
  mode=next;clearInput();previous=acc=0
  $('section').hidden=mode!=='ride'
  if(audio){
    motorTone()
    if(mode==='pause'||!data.sound)audio.suspend()
    else if(!document.hidden)audio.resume()
  }
  let html=''
  if(mode==='home'){
    html='<h1 class="top">МОНСТР-ТРАК<br><b>Велика пригода</b></h1><a class="back" href="../index.html">‹ Каталог</a>'+btn('settings','⚙️','corner')+
    '<div class="bottom stack"><div class="row">'+btn('garage','🛠 Гараж')+btn('map','▶ Грати','primary')+
    (data.trip?btn('resume','🚩 Продовжити'):'')+'</div><button id="offline" data-id="offline">'+statusText+'</button></div>'
  }
  if(mode==='map'){
    html=back()+'<h2>Обери трасу</h2><div class="grid">'+tracks.slice(1).map(([name,pic,badge],i)=>{
      const locked=i>data.completed,n=i+1
      return btn('track'+n,'<span>'+pic+(n===3?' ⬆':'')+'</span>'+n+'. '+name+'<strong>'+(locked?'🔒':stars(n)+(data.completed>=n?' 🏅'+badge:''))+'</strong>','',locked)
    }).join('')+'</div>'
  }
  if(mode==='garage'){
    html=back()+'<div class="top stack"><h2>Мій гараж</h2><div class="row">'+colors.map((color,i)=>'<button aria-label="Колір '+(i+1)+'" class="swatch '+(data.color===i?'chosen':'')+'" data-id="color'+i+'" style="background:'+color+'"></button>').join('')+'</div></div>'+
    '<div class="bottom row">'+btn('normal','🛞 Великі',data.spring?'':'chosen')+btn('spring',data.completed<2?'🔒 Після траси 2':'⬆ Пружини',data.spring?'chosen':'',data.completed<2)+btn('map','▶ Грати','primary')+'</div>'
  }
  if(mode==='settings')html=back()+'<div class="panel">Налаштування'+sound()+btn('reset','Скинути прогрес')+'</div>'
  if(mode==='pause')html='<div class="panel">Пауза'+btn('ride','▶ Продовжити','primary')+btn('return','🚩 Повернути на дорогу')+'<div class="row">'+btn('map','🗺 Карта')+sound()+'</div></div>'
  if(mode==='win'){
    const n=s.n
    html='<div class="top"><h2>🏅 '+tracks[n][2]+' '+stars(n)+'</h2><h2>'+(n===2&&s.reward?'⬆ Нові пружинні колеса!':n===6?'Усі траси пройдено!':'Поїхали далі!')+'</h2></div><div class="bottom row">'+btn('garage','🛠 Гараж')+btn('track'+n,'↻ Ще раз')+btn(n<6?'track'+(n+1):'map',n<6?'Далі ▶ '+tracks[n+1][1]:'🗺 Карта','primary')+'</div>'
  }
  main.innerHTML=html
}
main.onclick=e=>{
  const id=e.target.closest('button')?.dataset.id
  if(!id)return
  unlock()
  if(id==='track3'&&!data.spring&&data.completed>=3){
    main.innerHTML='<div class="panel">⬆ Стрибучий каньйон'+btn('fit','🛞 Встановити пружини','primary')+btn('bypass','Їхати нижньою дорогою')+'</div>'
    return
  }
  if(id==='fit'){data.spring=true;return start(3)}
  if(id==='bypass')return start(3)
  if(id.startsWith('track'))return start(Number(id.slice(5)))
  if(id==='resume')return start(data.trip.n,data.trip)
  if(id==='return'){restore(s);return show('ride')}
  if(id==='offline')return pending?applyUpdate():prepare()
  if(id==='sound'){data.sound=!data.sound;if(data.sound)unlock()}
  else if(id==='reset'){if(confirm('Видалити всі зірки та відкриті траси?'))data=fresh()}
  else if(id.startsWith('color'))data.color=Number(id.slice(5))
  else if(id==='spring'||id==='normal')data.spring=id==='spring'
  else return show(id)
  save();show(mode)
}
$('#pause').onclick=()=>show('pause')
function updateHUD(){
  const icon=action(), prompt=icon==='🪝'||icon==='🔧'
  act.hidden=!icon
  if(act.textContent!==icon)act.textContent=icon
  act.style.setProperty('--ready',(prompt?100:100-s.cool*100/3)+'%')
  act.classList.toggle('pulse',prompt||s.n===3&&s.x%4700>2270&&s.x%4700<2690&&!s.cool)
  $('[data-drive=right]').classList.toggle('pulse',s.n===1&&s.x<450)
  $('[data-drive=left]').classList.toggle('pulse',s.n===1&&s.x>900&&s.x<1550)
  const text=tracks[s.n][2]+(s.mission==='done'?'✓':'')+' <progress max="288" value="'+Math.floor(s.x/100)+'"></progress> '+stars(s.n)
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
  if(document.querySelector('script[src]'))return statusMessage('Офлайн доступний у збірці Pages')
  if(!navigator.serviceWorker||location.protocol==='file:')return statusMessage('Для офлайн-підготовки відкрийте через HTTPS або localhost')
  try{
    const reg=await navigator.serviceWorker.register('./sw.js')
    if(reg.active&&!reg.waiting&&!reg.installing)await reg.update().catch(()=>{})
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
      port.port1.onmessage=e=>statusMessage(e.data?'Готово до гри без інтернету':'Кеш неповний · Повторити')
      active.postMessage('verify',[port.port2])
    }
    reg.onupdatefound=check
    await check()
  }catch{statusMessage('Не вдалося зберегти гру · Повторити')}
}
function applyUpdate(){
  navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
  pending.postMessage('activate')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio?.suspend()})
document.oncontextmenu=e=>e.preventDefault()
show('home');prepare();requestAnimationFrame(frame)
