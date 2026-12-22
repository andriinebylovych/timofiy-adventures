let data=loadGame(), s, mode='home'
function start(n,trip,chain=false){
  if(n===3&&data.completed<3)data.spring=true
  const entrySpeed=chain?s.v:0
  s={n,soft:data.spring,flag:trip?.flag??checkpoints(n)[0],mission:trip?.mission??'start',objects:obstacles(n),
    roll:0,scroll:0,rear:0,front:0,time:0,cool:0,repair:0,notice:0,upper:false}
  s.farthest=s.flag
  restore(s)
  if(n===3&&data.spring)tell('⬆ Пружини · підскок')
  if(n===2&&s.mission==='done')s.objects.find(o=>o.x===14300).hit=-1
  checkpoint()
  if(chain){
    s.v=entrySpeed
    s.throttle=true
    tell(n===3&&data.spring?'⬆ Пружинні колеса!':tracks[n][1]+' '+tracks[n][0])
  }else show('ride')
}
function checkpoint(){
  data.trip={n:s.n,flag:s.flag,mission:s.mission}
  save()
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
  if(s.n===4&&s.mission==='start'&&Math.abs(s.x-17900)<185)return '🪝'
  if(s.n===6&&s.mission!=='done'&&s.x>5360)return '🔧'
  return '⬆'
}
const jumpDelay=()=>data.spring?1.05:1.3
function ability(){
  if(mode!=='ride'||s.flip)return
  if(action()==='🪝')mission('hook')
  else if(action()==='🔧'){if(!s.repair)s.repair=1.8}
  else if(s.ground&&!s.cool&&!s.repair){
    s.ground=false;s.vy=data.spring?515:414;s.cool=jumpDelay()
    effect('jump');tell('✨ Оце стрибок!')
  }
}
function step(){
  const n=s.n, finish=ends[n], k=pedals(), done=s.mission==='done'
  s.time+=dt;s.notice-=dt;s.cool=Math.max(0,s.cool-dt)
  s.limit=done?finish:({2:14300,3:s.mission==='start'?13300:16600,4:s.mission==='hook'?finish:17900,6:5500}[n]??finish)
  const old=s.x
  if(n===2 && old<10200)s.upper=s.v>155
  if(n===2 && old>12600)s.upper=false
  drive(s,s.repair?{}:k,effect)
  const x=s.x
  s.farthest=Math.max(s.farthest,x)
  if(s.ground && s.v>130 && ramps[n].some(lip=>old<lip&&x>=lip)){
    s.ground=false;s.vy=347;effect('jump')
  }
  for(const flag of checkpoints(n))if(x>=flag&&flag>s.flag){s.flag=flag;checkpoint();effect('flag')}
  tracks[n][5].forEach((p,i)=>{
    const id=n+':'+i
    if(!data.stars.includes(id)&&Math.abs(x-p)<88&&Math.abs(s.y+75-starY(p))<85){
      collect(data,id);save();effect('star')
    }
  })
  for(const o of s.objects)if(!o.hit&&Math.abs(x-o.x)<93&&s.y<height(s,o.x)+96){
    o.hit=s.time;effect('crush');s.squish=10
  }
  if(!done){
    if(n===2 && s.objects.some(o=>o.x===14300&&o.hit))mission('done')
    if(n===3){
      if(s.mission==='start'&&Math.abs(x-13300)<100&&s.ground)mission('wheel')
      if(x>=16600&&s.mission==='wheel'&&s.ground)mission('done')
    }
    if(n===4&&s.mission==='hook'&&x>=18600)mission('done')
    if(n===5&&x>=18000)mission('done')
    if(n===6&&s.repair){
      s.repair=Math.max(0,s.repair-dt)
      if(!s.repair)mission('done')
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
      save();show('win');effect('win')
    }
  }
}
function starY(x){
  if(s.n===2&&x===11400)return terrain({...s,upper:true},x)+85
  if(s.n===1)return height(s,x)+169
  return height(s,x)+(s.n===3&&x===15200?164:85)
}
