// Five original, shorter adventures. Append only: existing route and save IDs stay stable.
// The first expedition is available immediately, independent of the friends' album.
function expedition(key,title,picture,badge,award,paint,finish,goals,steps,jumps){
  episode(key,title,picture,badge,award,paint,finish,goals,steps)
  const e=episodes.at(-1)
  e.series='expedition'
  ramps[e.n]=jumps
}
expedition('forest','Лісова переправа','🦫','🌉','Помічник бобра',['#9cda61','#526c43'],14200,
  [[2000,'🍄'],[7400,'🍄'],[12400,'🍄']],[
    ['meet',900,null,'🦫 Бобру потрібна допомога'],
    ['bridge1',3750,'🌉','Опусти дерев’яний міст'],
    ['cross1',5700,null,'Проїдь через річку'],
    ['bridge2',9350,'🌉','Опусти другий міст'],
    ['cross2',11100,null,'Тримай газ!'],
    ['home',13800,null,'🏡 Достав бобра додому']
  ],[1600,6100,11900])
expedition('wind','Вітряна долина','🌬️','⚡','Володар вітру',['#ffd17a','#b4774a'],15800,
  [[2400,'🌀'],[7600,'🌀'],[13500,'🌀']],[
    ['fan1',3450,'⚡','Увімкни перший вітряк'],
    ['flight1',5600,null,'➜ Розженися на трампліні'],
    ['fan2',8750,'⚡','Увімкни другий вітряк'],
    ['flight2',11300,null,'➜ Стрибай із вітром'],
    ['power',14500,'⚡','Подай світло до будиночка'],
    ['finish',15400,null,'🏁 Доїдь до фінішу']
  ],[1300,6400,12600])
expedition('farm','Сіно для друзів','🐴','🌾','Фермер-помічник',['#c7e46b','#99704d'],14400,
  [[1600,'🍎'],[6900,'🍎'],[11700,'🍎']],[
    ['hitchhay',2700,'🔗','Причепи візок із сіном'],
    ['gate',5800,'🚪','Відкрий ворота'],
    ['hayride',8200,null,'➜ Вези сіно через пагорби'],
    ['unload',10100,'🌾','Залиш сіно для коня'],
    ['water',12700,'💧','Наповни поїлку'],
    ['finish',14000,null,'🐴 Коні дякують тобі!']
  ],[1050,11000,13500])
expedition('factory','Іграшкова фабрика','🧸','📦','Майстер іграшок',['#8fd9e7','#5b6e95'],15100,
  [[1700,'🧸'],[6900,'🧸'],[12800,'🧸']],[
    ['red',2900,'🔴','Завантаж червону іграшку'],
    ['belt1',5100,null,'➜ Проїдь по конвеєру'],
    ['blue',6700,'🔵','Завантаж синю іграшку'],
    ['yellow',10000,'🟡','Завантаж жовту іграшку'],
    ['sort',13200,'📦','Розклади іграшки у коробки'],
    ['finish',14700,null,'🎉 Замовлення готове!']
  ],[1100,8100,11500])
expedition('moon','Місячна станція','🌕','🚀','Місячний дослідник',['#ccd9fa','#60668b'],16400,
  [[3100,'💎'],[6100,'💎'],[12000,'💎']],[
    ['landed',1500,null,'🌕 Ти на Місяці!'],
    ['charge1',3900,'🔋','Заряди місячну станцію'],
    ['crater1',6900,null,'➜ Стрибай над кратерами'],
    ['charge2',9850,'🔋','Заряди ракету'],
    ['crater2',12700,null,'➜ Останній місячний стрибок'],
    ['launch',15300,'🚀','Запусти ракету'],
    ['finish',16000,null,'🌍 До нових пригод!']
  ],[2900,5700,8500,11500,13800])

const expeditions=episodes.filter(e=>e.series==='expedition')
const friendsEpisodes=episodes.filter(e=>e.series!=='expedition')
const expeditionMenu=e=>e?.series==='expedition'?'expeditions':'friends'
const forestCrossings=[[4200,4850,'bridge1'],[9800,10600,'bridge2']]
const windPads=[[4600,'fan1'],[10000,'fan2']]
const factoryBelts=[[3300,4900,'red'],[7200,9100,'blue'],[10400,11900,'yellow']]
const onFactoryBelt=(state,x)=>state.pack?.key==='factory'&&factoryBelts.some(([a,b,key])=>x>=a&&x<=b&&state.done.has(key))
const towingHay=state=>state.pack?.key==='farm'&&state.done.has('hitchhay')&&!state.done.has('unload')
const moonGravity=state=>state.pack?.key==='moon'?510:880
function expeditionHeight(state,x,h){
  const key=state.pack.key, done=state.done
  if(key==='forest'){
    for(const [a,b,id] of forestCrossings){
      if(x>a&&x<b)return done.has(id)?bridgeSurface(x,a,b-a,28)+36*((1-(x-a)/(b-a))*Math.sin(a/520)+(x-a)/(b-a)*Math.sin(b/520)):-285
    }
    h+=36*Math.sin(x/520)
  }
  if(key==='wind'){
    h+=58*Math.sin(x/460)
    for(const [p,id] of windPads){
      // A gradual approach, then a wide, forgiving landing zone.
      h+=profile([[p-520,0],[p,110],[p+150,110],[p+800,0]],x)
      if(done.has(id))h+=20*Math.max(0,1-Math.abs(x-p)/520)
    }
  }
  if(key==='farm')h+=52*Math.sin(x/560)
  if(key==='factory'){
    for(const [a,b] of factoryBelts)if(x>a&&x<b){
      const blend=clamp(Math.min(x-a,b-x)/240,0,1)
      h=h*(1-blend)+30*blend
    }
  }
  if(key==='moon'){
    for(const p of [4800,6800,10800,13000]){
      if(Math.abs(x-p)<370)h-=65*(1+Math.cos((x-p)*Math.PI/370))/2
    }
  }
  return h
}
function expeditionStep(old){
  if(s.pack.key==='wind'&&s.ground){
    for(const [p,id] of windPads)if(old<p&&s.x>=p&&has(id)){
      s.v=Math.max(s.v,485);s.ground=false;s.vy=420;effect('jump')
      tell('🌬️ Вітер підхопив монстр-трак!')
    }
  }
}
