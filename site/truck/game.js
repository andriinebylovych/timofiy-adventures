let data=loadGame(), s, mode='home'
function start(n,trip,chain=false){
  if(n>6)return beginPack(episodes[n-7],trip)
  if(n===3&&data.completed<3)data.spring=true
  const entrySpeed=chain?s.v:0
  const events=new Set(chain?s.events:trip?.events)
  s={n,events,soft:data.spring,flag:trip?.flag??checkpoints(n)[0],mission:trip?.mission??'start',objects:obstacles(n),
    roll:0,scroll:0,rear:0,front:0,time:0,cool:0,repair:0,notice:0,upper:trip?.upper??false,splash:-10,land:-10,cheer:-10}
  s.farthest=s.flag
  restore(s)
  if(n===3&&data.spring)tell('⬆ Пружини · підскок')
  if(n===2&&s.mission==='done')s.objects.find(o=>o.x===14300).hit=-1
  for(const o of s.objects)if(o.type==='tower'&&events.has('tower'))o.hit=-1
  checkpoint()
  if(chain){
    s.v=entrySpeed
    s.throttle=true
    tell(n===3&&data.spring?'⬆ Пружинні колеса!':tracks[n][1]+' '+tracks[n][0])
  }else show('ride')
  if(n===3&&s.soft&&s.mission==='start'){
    cue('hero_springs')
    s.ground=false;s.vy=325;effect('jump')
  }
  if(n===4&&s.mission==='start'&&s.x>=17200)cue('friend_mud')
  if(n===5&&s.x<9400)cue('carrier_hello')
  if(n===6&&s.mission!=='done')cue('dump_call','hero_help')
}
function checkpoint(){
  if(s.pack)return packSave()
  data.trip={n:s.n,flag:s.flag,mission:s.mission,events:[...s.events],upper:s.upper}
  save()
}
function cue(id,reply){
  if(s.events.has(id))return
  s.events.add(id)
  checkpoint()
  say(id,reply)
}
function tell(msg){s.msg=msg;s.notice=2}
function mission(stage){
  s.mission=stage
  checkpoint()
  if(stage==='done'){
    effect('horn')
    tell([3,4,6].includes(s.n)?'💛 Дякую за допомогу!':'🏁 Поїхали далі!')
  }
}
function action(){
  if(s.pack)return packAction()
  if(s.n===2&&s.x>=8050&&s.x<10200&&!s.upper)return '🌉'
  if(s.n===4&&s.mission==='start'&&Math.abs(s.x-17900)<185)return '🪝'
  if(s.n===6&&s.mission!=='done'&&s.x>5360)return '🔧'
  return data.spring?'⏫':'⬆'
}
const jumpDelay=()=>data.spring?1.05:1.3
function ability(){
  if(mode!=='ride'||s.flip)return
  if(s.pack&&usePackAction())return
  if(action()==='🌉'){s.upper=true;checkpoint();effect('flag')}
  else if(action()==='🪝')mission('hook')
  else if(action()==='🔧'){if(!s.repair)s.repair=1.8}
  else if(s.ground&&!s.cool&&!s.repair){
    s.ground=false;s.vy=s.pack?.key==='moon'?(data.spring?385:325):data.spring?515:414;s.cool=jumpDelay()
    effect('jump')
  }
}
function step(){
  const n=s.n, finish=ends[n], k=pedals(), done=s.mission==='done'
  s.time+=dt;s.notice-=dt;s.cool=Math.max(0,s.cool-dt)
  if(s.pack)return packStep(k)
  s.limit=done?finish:({2:14300,3:s.mission==='start'?14700:19000,4:s.mission==='hook'?finish:17900,6:5500}[n]??finish)
  const old=s.x
  // Ease up at the stranded car so its missing wheel stays in view.
  if(n===1&&old>12300&&old<13400&&s.v>145)s.v=Math.max(145,s.v-510*dt)
  drive(s,s.repair?{}:k,impact)
  if(s.x<old-100)cue('hero_retry')
  const x=s.x
  s.farthest=Math.max(s.farthest,x)
  if(s.ground && s.v>130 && ramps[n].some(lip=>old<lip&&x>=lip)){
    s.ground=false;s.vy=n===1&&x<7000&&x>6900?475:347;effect('jump')
  }
  for(const flag of checkpoints(n))if(x>=flag&&flag>s.flag){s.flag=flag;checkpoint();effect('flag')}
  tracks[n][5].forEach((p,i)=>{
    const id=n+':'+i
    if(!data.stars.includes(id)&&Math.abs(x-p)<88&&Math.abs(s.y+75-starY(p))<85){
      collect(data,id);save();effect('star')
      if(n===3&&i===1){s.bonus=s.time;say('hero_star')}
    }
  })
  for(const o of s.objects)if(!o.hit&&Math.abs(x-o.x)<93&&s.y<height(s,o.x)+(o.type==='tower'?198:96)){
    o.hit=s.time;effect('crush');s.squish=10
    if(o.type==='tower'){s.cheer=s.time;s.events.add('tower');cue('hero_crush')}
  }
  encounters(old)
  if(!done){
    if(n===2 && s.objects.some(o=>o.x===14300&&o.hit))mission('done')
    if(n===3){
      if(s.mission==='start'&&Math.abs(x-14700)<100&&s.ground){
        mission('wheel');cue('hero_wheel');effect('star')
      }
      if(x>=19000&&s.mission==='wheel'&&s.ground&&!s.repair)s.repair=1.4
      if(s.repair){
        s.repair=Math.max(0,s.repair-dt)
        if(!s.repair){mission('done');cue('friend_thanks','friend_follow')}
      }
    }
    if(n===4&&s.mission==='hook'&&x>=18600){mission('done');cue('friend_rescue')}
    if(n===5&&x>=18000)mission('done')
    if(n===6&&s.repair){
      s.repair=Math.max(0,s.repair-dt)
      if(!s.repair){mission('done');cue('dump_thanks')}
    }
    if(n===1&&x===finish)mission('done')
  }
  if(x===finish&&s.mission==='done'){
    s.reward=n>data.completed
    complete(data,n)
    if(n%3!==0){
      effect('star')
      start(n+1,null,true)
    }else{
      save();show('win');effect('win');say('hero_finish')
    }
  }
}
function starY(x){
  if(s.n===2&&x===11400)return terrain({...s,upper:true},x)+85
  if(s.n===1)return height(s,x)+169
  return height(s,x)+(s.n===3&&x===21100?201:85)
}
function impact(name){
  effect(name)
  if(name!=='land')return
  s.land=s.time
  if(s.n===1&&s.x>7000&&s.x<7900)cue('hero_jump_a')
  if(s.n===3&&s.x>24100)cue('hero_jump_b')
}
function encounters(old){
  const {n,x}=s
  if(n===1){
    if(s.time>4&&s.farthest<5)cue('hero_gas')
    if(x>640&&x<2250)cue('hero_boxes')
    if(x>5520&&x<6850)cue('hero_ramp')
    if(x>12650&&x<13600)cue('friend_call','hero_find')
  }
  if(n===2){
    if(x>8050&&x<10100)cue('hero_choice')
    if(s.upper&&x>11000&&x<11900&&!s.events.has('bridge')){
      s.events.add('bridge');effect('bridge');cue('hero_bridge')
    }
  }
  if((n===2&&!s.upper&&x>11000&&x<11800||n===4&&muddy(x))&&s.ground&&s.time-s.splash>2&&x>old){
    s.splash=s.time;effect('water');cue('hero_splash')
  }
  if(n===3){
    if(x>17200&&x<18700&&s.mission==='wheel')cue('hero_return')
    if(s.soft&&x>20000&&x<21000&&!data.stars.includes('3:1'))cue('hero_bonus')
  }
  if(n===4&&x>16500&&s.mission==='start')cue('friend_mud')
  if(n===5){
    if(x>10700&&x<13700)cue('hero_carrier')
    if(x>15900&&x<17900)cue('carrier_exit')
  }
}
