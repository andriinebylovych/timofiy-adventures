// IDs, not menu positions, are persisted. Each step is committed at most once.
// A missing icon means driving to the target completes the step.
const episodes=[]
function episode(key,title,picture,badge,award,paint,finish,goals,steps){
  const n=tracks.length
  const id='friends_'+key
  const route=steps.map(([key,x,icon,tip,actor='truck'])=>({key,x,icon,tip,actor}))
  const stops=[0]
  for(const {x} of route){
    while(x-stops.at(-1)>5500)stops.push(stops.at(-1)+4300)
    if(stops.at(-1)!==x)stops.push(x)
  }
  const jumps=[]
  for(let x=1300;x<finish-650;x+=1900+(x%7)*142){
    if(!route.some(point=>Math.abs(point.x-x)<730))jumps.push(x)
  }
  episodes.push({n,id,key,title,picture,badge,award,goals,route})
  tracks.push([title,picture,badge,...paint,[]])
  ends.push(finish);flags.push(stops);ramps.push(jumps)
}
episode('train','Потяг із сюрпризом','🚂','🎫','Почесні пасажири',['#ffce68','#85513c'],53900,
  [[9600,'⭐'],[24700,'🔔'],[42000,'⭐']],[
    ['board',2800,null,'🚂 Заїжджай на вагон'],
    ['detached',10500,null,'🛤️ Вагон відчепився!'],
    ['freight',21100,null,'🚃 Перестрибни проміжок'],
    ['park',30400,null,'🚕 Час для друга'],
    ['switch',32300,'🔀','Переведи стрілку','friend'],
    ['return',41200,null,'🚃 Назад на вагон'],
    ['couple',53600,null,'🚂 Підкоти вагон до потяга']
  ])
episode('carwash','Автомийка переборщила','🫧','🧼','Майстри піни',['#67e8df','#377799'],51500,
  [[13700,'🟣'],[25500,'🟠'],[35300,'🟢']],[
    ['start',2200,'🚿','Увімкни мийку'],
    ['clean',8200,null,'🌀 Під щітки!'],
    ['valve',13200,null,'🫧 Забагато піни!'],
    ['tunnel',24800,null,'🫧 Під бульбашками'],
    ['free',37200,null,'👀 Знайди друга'],
    ['plate',49000,null,'🚕 Друг на кнопці'],
    ['drain',51200,null,'⬇ Заїдь на другу кнопку']
  ])
episode('crane','Маленький друг — великий кран','🏗️','🌉','Будівельники мостів',['#ffb642','#884f41'],51400,
  [[11800,'⭐'],[27900,'⭐'],[44450,'🚩']],[
    ['survey',2300,null,'🌉 Потрібні три секції'],
    ['supply',16700,null,'🚧 Знайди майданчик'],
    ['yard',30900,null,'🏗️ До крана'],
    ['load1',39200,null,'➜ Штовхай секцію'],
    ['cabin',41200,'⚙️','Увімкни кран','friend'],
    ['span1',41200,'⬇','Постав секцію','crane'],
    ['load2',42700,null,'➜ Друга секція'],
    ['span2',42700,'⬇','Опусти на мітку','crane'],
    ['load3',44200,null,'➜ Остання секція'],
    ['span3',44200,'⬇','Заверши міст','crane'],
    ['cross',45000,null,'🌉 Перевір міст'],
    ['arrived',51100,null,'🏁 До друзів!']
  ])
episode('balloons','Літаючий причіп','🎈','🎁','Ловці кульок',['#ffabce','#864f82'],53000,
  [[7200,'⭕'],[22600,'⭕'],[40800,'⭕']],[
    ['flight',1900,null,'🎈 Лови причіп!'],
    ['loop1',10100,'🪝','Зачепи першу петлю'],
    ['loop2',21500,'🪝','Ще одна стрічка'],
    ['loop3',32200,'🪝','Стрибок до кульок'],
    ['loop4',42800,'🪝','Остання петля'],
    ['hitch',44100,null,'🔗 Причепи подарунки'],
    ['party',52700,null,'🎁 На свято!']
  ])
episode('dinosaur','Хтось хропе в печері','🦕','🦖','Друзі динозавра',['#b5de69','#48665e'],53700,
  [[6100,'💎'],[26000,'💎'],[39800,'💎']],[
    ['snore',2300,null,'💤 Хтось хропе…'],
    ['arch',12300,null,'🪨 Під аркою'],
    ['stone',22500,null,'➜ Відсунь валун'],
    ['bell',25200,null,'🔔 Знайди дзвіночок','friend'],
    ['roots',26400,null,'🚕 Виїжджай з печери','friend'],
    ['awake',46500,'🔔','Розбуди динозавра'],
    ['tail',47900,null,'🦕 Їдемо хвостом!'],
    ['across',53400,null,'👋 До побачення!']
  ])
episode('snowball','Друг став сніговою кулею','❄️','☃️','Снігові рятувальники',['#eaffff','#73afd1'],52400,
  [[6600,'🥕'],[23900,'🥕'],[43300,'🥕']],[
    ['ball',2100,null,'❄️ Друг у сніжці!'],
    ['turn1',10500,'🔀','Спрямуй сніжку вниз'],
    ['gate1',18400,null,'❄️ Розштовхай замети'],
    ['gate2',20500,null,'❄️ Ще один замет'],
    ['turn2',31000,'🔀','До будиночка!'],
    ['heat',39900,'☀️','Увімкни тепло'],
    ['base',45300,null,'⛄ Коти велику кулю'],
    ['body',48900,null,'⛄ Ще одну!'],
    ['snowman',52100,null,'🥕 Зберімо сніговика']
  ])
episode('ferry','Пором на мілині','⛴️','⚓','Морські помічники',['#f6c876','#3475a4'],54100,
  [[22700,'🔔'],[32000,'🔔'],[40700,'🔔']],[
    ['board',2600,null,'⚓ Пором на мілині'],
    ['cargo',11700,null,'📦 Штовхай до мітки'],
    ['pump',14300,'💧','Увімкни помпу','friend'],
    ['sail',16700,null,'⛴️ Відпливаємо'],
    ['wake',27100,null,'🐟 Поклич рибок'],
    ['harbor',38600,null,'🔔 Шукай дзвони'],
    ['arrive',48500,null,'⚓ Причал!'],
    ['shore',53800,null,'🏝️ На берег']
  ])
episode('star','Нічна доставка зірочки','🌠','✨','Друзі зірочки',['#9ae2be','#244466'],53700,
  [[9300,'🌼'],[28900,'🌼'],[44100,'🌼']],[
    ['load',1800,null,'⭐ Підбери зірочку'],
    ['glade',12300,null,'🌸 До галявини'],
    ['fireflies',14100,'🔔','Поклич світлячків','friend'],
    ['lamp1',21800,null,'🏮 Перший ліхтар'],
    ['lamp2',30900,null,'🏮 Ще один ліхтар'],
    ['lamp3',40900,null,'🏮 Запали підйом'],
    ['ramp',47700,null,'🚕 Опусти місток'],
    ['sky',53400,'⭐','Поверни зірочку']
  ])

// Keep automatic jumps away from deck seams, controls and the crane yard.
for(const e of episodes){
  ramps[e.n]=ramps[e.n].filter(x=>!(e.key==='crane'&&x>37600&&x<45300||
    e.key==='train'&&Math.abs(x-18550)<1100||e.key==='dinosaur'&&x>45500&&x<48300))
}
const packById=id=>episodes.find(e=>e.id===id)
function unlocked(e){
  if(e.series==='expedition'){
    const i=expeditions.indexOf(e)
    return i===0||data.badges.includes(expeditions[i-1].id)
  }
  return data.completed>=3&&(e.n===7||data.badges.includes(episodes[e.n-8].id))
}
const goalId=(e,i)=>e.id+':'+i
function readPack(a){
  const badges=Array.isArray(a.badges)?a.badges:[]
  a.badges=episodes.filter(e=>badges.includes(e.id)).map(e=>e.id)
  if(a.badges.some(id=>friendsEpisodes.some(e=>e.id===id)))a.completed=Math.max(3,a.completed)
  const t=a.trip
  if(!t?.id)return
  const e=packById(t.id)
  if(!e){a.trip=null;return}
  const done=Array.isArray(t.done)?t.done:[]
  const index=e.route.findIndex(step=>!done.includes(step.key))
  const count=index<0?e.route.length:index
  const low=e.route[count-1]?.x??0, high=e.route[count]?.x??ends[e.n]
  const flag=checkpoints(e.n).includes(t.flag)&&t.flag>=low&&t.flag<high?t.flag:low
  a.trip={id:e.id,n:e.n,flag,done:e.route.slice(0,count).map(step=>step.key),
    actor:e.route[count]?.actor??'truck',events:Array.isArray(t.events)?t.events:[]}
}
function packSave(){
  data.trip={id:s.pack.id,n:s.n,flag:s.flag,done:[...s.done],actor:s.actor,events:[...s.events]}
  save()
}
function nextPoint(){return s.pack.route[s.done.size]}
function setActor(){
  const before=s.actor
  s.actor=nextPoint()?.actor??'truck'
  if(before!==s.actor){
    s.v=0;s.vy=0;s.ground=true;s.y=floorAt(s,s.x)
    s.handover=.85
    if(s.actor==='friend')tell('🚕 Тепер їде друг!')
    if(s.actor==='crane'){s.hook=0;s.lower=0;s.miss=0}
  }
}
function beginPack(e,t){
  s={pack:e,n:e.n,done:new Set(t?.done),events:new Set(t?.events),flag:t?.flag??0,
    soft:data.spring,roll:0,scroll:0,time:0,cool:0,notice:0,splash:-10,land:-10,
    cheer:-10,objects:packObjects(e),last:-10,ending:0,actor:'truck',handover:0,hook:0}
  restore(s)
  setActor()
  show('ride')
  packSave()
  tell(e.picture+' '+e.title)
  if(!t)say('hero_hello')
}
function packObjects(e){
  const list=[]
  for(let x=620,i=0;x<ends[e.n]-600;x+=1100+(i++%4)*184){
    if(e.route.some(p=>Math.abs(p.x-x)<420)||ramps[e.n].some(p=>Math.abs(p-x)<290))continue
    const type=e.key==='carwash'?'foam':i%5===2?'tower':i%3?'box':'toy'
    list.push({x,type})
    if(type==='box')list.push({x:x+70,type})
  }
  return list
}
function has(key){return s.done.has(key)}
function markPoint(){
  const p=nextPoint()
  if(!p)return
  s.done.add(p.key);s.last=s.time;s.flag=p.x

  if(p.icon||!nextPoint()){s.ground=true;s.vy=0;s.y=floorAt(s,p.x)}
  if(p.key==='free'||p.key==='heat')say('friend_rescue')
  if(p.key==='bell'||p.key==='switch')say('friend_follow')
  if(p.key==='pump'||p.key==='drain')effect('water')
  if(p.key==='start'||p.key==='flight'||p.key==='snore')effect('horn')
  if(p.key==='awake'||p.key==='fireflies')effect('bridge')
  if(p.key==='detached')say('hero_help')
  if(p.key==='board')say('hero_carrier')
  if(p.key==='couple')effect('bridge')
  if(p.key==='awake'||p.key==='pump'||p.key==='ramp'||p.key==='loop4'||p.key==='heat')s.handover=1.25
  if(p.key==='valve')say('hero_splash')
  effect(p.icon?'horn':'flag')
  setActor()
  if(s.pack.series==='expedition'){
    if(p.key==='launch'){s.handover=2;s.launchAt=s.time}
    if(['bridge1','bridge2','gate','red','blue','yellow','sort','charge1','charge2','power','water','unload','hitchhay'].includes(p.key)){
      effect(p.key==='water'?'water':p.key.startsWith('bridge')?'bridge':'flag')
      s.handover=Math.max(s.handover,.55)
    }
    s.armed=null
  }
  packSave()
  if(!nextPoint()){
    s.ending=2.3;s.v=0
    effect('horn')
  }
}
function goal(i){
  const id=goalId(s.pack,i)
  if(data.stars.includes(id))return
  collect(data,id);effect('star');s.bonus=s.time;say('hero_star');packSave()
}
function finishPack(){
  const id=s.pack.id
  s.reward=!data.badges.includes(id)
  if(s.reward)data.badges.push(id)
  data.trip=null;save();show('win');effect('win');say('hero_finish')
}
function packAction(){
  const p=nextPoint()
  if(!p||s.handover>0)return ''
  if(p.icon&&s.x>=p.x-180)return p.icon
  if(s.pack.key==='ferry'&&s.pack.goals.some(([x],i)=>Math.abs(s.x-x)<280&&!data.stars.includes(goalId(s.pack,i))))return '🔔'
  return s.actor==='friend'?'⬆':data.spring?'⏫':'⬆'
}
function usePackAction(){
  const p=nextPoint(),icon=packAction()
  if(!icon)return true
  if(s.actor==='crane'){dropSection();return true}
  if(icon===p.icon){
    // Commit under the actual wheels, never jump the vehicle to a target.
    if(s.x<p.x){s.armed=p.key;effect('flag')}
    else markPoint()
    return true
  }
  if(icon==='🔔'){
    const i=s.pack.goals.findIndex(([x])=>Math.abs(s.x-x)<280)
    if(i>=0){goal(i);s.fish=i;effect('bridge')}
    return true
  }
  return false
}
function packTerrain(state,x){
  const {pack:e,done}=state
  const wave=34*Math.sin(x/254)+12*Math.sin(x/108)
  let h=wave
  if(e.key==='train'){
    if(x>2100&&x<54000){
      h=90*clamp((x-2100)/550,0,1)
      if(x>11900&&x<28800)h+=profile([[11900,0],[12600,78],[17700,78],[18400,145],[18540,145],[18541,null],[18650,null],[18651,120],[27600,120],[28800,0]],x)
      if(x>28800&&x<41000)h*=clamp(Math.max(30100-x,x-39800)/800,0,1)
    }
  }
  if(e.key==='crane'&&x>44400&&x<44850){
    if(!done.has('span3'))return -420
    return bridgeSurface(x,44400,450,9)
  }
  if(e.key==='dinosaur'&&x>46600&&x<47800){
    if(!done.has('awake'))return -400
    return bridgeSurface(x,46600,1200,115)
  }
  if(e.key==='ferry'&&x>1920&&x<50000){
    const lift=done.has('pump')?35:0
    h=(90+lift+(done.has('cargo')?0:25*Math.sin(x/700)))*clamp(Math.min(x-1920,50000-x)/600,0,1)
  }
  if(e.key==='balloons')for(const [i,target] of [10100,21500,32200,42800].entries()){
    h+=Math.max(0,1-Math.abs(x-target+150)/520)*[85,146,76,30][i]
  }
  if(e.key==='snowball'&&done.has('gate1')&&x>18400&&x<30800)h-=65*clamp(Math.min(x-18400,30800-x)/400,0,1)
  if(e.key==='star'){
    h+=clamp((x-43000)/1800,0,1)*150+clamp((x-48200)/1700,0,1)*160
    if(x>47750&&x<48200&&!done.has('ramp'))return -350
  }
  if(e.key==='carwash'&&done.has('valve')&&!done.has('drain'))h+=42+42*Math.cos(x/170)
  if(e.series==='expedition')h=expeditionHeight(state,x,h)
  for(const lip of ramps[e.n])if(Math.abs(x-lip)<260)h+=profile([[-260,0],[-20,76],[0,76],[190,0]],x-lip)
  return h
}
function movingRide(){
  // As on the carrier, x and v stay deck-relative; scenery alone uses scroll.
  if(s.pack.key==='train'&&has('board'))s.scroll+=dt*(has('couple')?210:has('detached')&&!has('switch')?48:128)
  if(s.pack.key==='ferry'&&has('pump')&&!has('arrive'))s.scroll+=dt*115
}
function packStep(k){
  const e=s.pack,p=nextPoint()
  s.handover=Math.max(0,s.handover-dt)
  movingRide()
  if(!p){
    s.ending-=dt
    if(s.ending<=0)finishPack()
    return
  }
  if(s.actor==='crane'){craneStep(k);return}
  if(s.handover>0){s.v=0;s.cam+=(s.x-s.cam)*dt*6;s.cy+=(s.y-s.cy)*dt*6;return}
  s.limit=p.x
  const old=s.x
  drive(s,s.handover>0?{}:k,impact)
  if(s.x<old-100){say('hero_retry');return}
  const x=s.x
  if(e.series==='expedition')expeditionStep(old)
  if(s.ground&&ramps[e.n].some(lip=>old<lip&&x>=lip)){
    s.ground=false;s.vy=e.key==='moon'?310:350;effect('jump');if(!s.events.has('firstJump'))cue('hero_jump_a')
  }
  if(e.key==='balloons'&&[9830,31930].some(pos=>old<pos&&x>=pos)&&s.ground){
    s.ground=false;s.vy=x>30000?470:330;effect('jump')
  }
  if(e.key==='train'&&old<18480&&x>=18480&&s.ground){
    s.v=Math.max(s.v,260);s.ground=false;s.vy=355
  }
  for(const flag of checkpoints(s.n))if(x>=flag&&flag>s.flag&&flag<p.x){s.flag=flag;packSave()}
  for(const o of s.objects)if(!o.hit&&Math.abs(x-o.x)<95&&s.y<height(s,o.x)+(o.type==='tower'?190:92)){
    o.hit=s.time;s.squish=11;s.cheer=s.time
    effect(o.type==='foam'?'water':'crush')
  }
  e.goals.forEach(([g,icon],i)=>{
    if(e.key==='ferry'||icon==='🚩')return
    if(Math.abs(x-g)<95&&Math.abs(s.y+66-goalHeight(g,i))<88)goal(i)
  })
  if(x>=p.x&&(!p.icon||s.armed===p.key))markPoint()
}
function goalHeight(x,i){
  return height(s,x)+(['⭐','💎','🌼','⭕'].includes(s.pack.goals[i][1])?174:84)
}

function bridgeSurface(x,start,width,rise){
  const wave=v=>34*Math.sin(v/254)+12*Math.sin(v/108)
  const u=(x-start)/width
  return wave(start)*(1-u)+wave(start+width)*u+rise*Math.sin(Math.PI*u)
}
function craneTarget(){
  return 210+150*(Number(nextPoint().key.at(-1))-1)
}
function dropSection(){
  if(s.lower||s.miss||s.handover)return
  if(s.hook< -55&&!data.stars.includes(goalId(s.pack,2))){
    goal(2);effect('flag');return
  }
  if(Math.abs(s.hook-craneTarget())<=83){
    s.lower=.85;s.hook=craneTarget()
  }else{
    s.miss=.65;say('hero_retry')
  }
}
function craneStep(k){
  const target=craneTarget()
  s.cam+=(44500-s.cam)*dt*5
  s.cy+=(0-s.cy)*dt*5
  if(s.lower){
    s.lower=Math.max(0,s.lower-dt)
    if(!s.lower){effect('bridge');markPoint()}
  }else{
    s.miss=Math.max(0,s.miss-dt)
    if(!s.handover)s.hook=clamp(s.hook+dt*170*(k.left?-1:k.right?1:0),-110,target)
  }
}
