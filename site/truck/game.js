let data=loadGame(), s, mode='home'
function start(n,trip){
  if(n===3&&data.completed<3)data.spring=true
  s={n,soft:data.spring,flag:trip?.flag??0,mission:trip?.mission??'start',objects:obstacles(n),
    roll:0,scroll:0,rear:0,front:0,time:0,cool:0,repair:0,notice:0,upper:false}
  s.farthest=s.flag
  restore(s)
  if(n===3&&data.spring)tell('⬆ Пружини · підскок')
  if(n===2&&s.mission==='done')s.objects.find(o=>o.x===19100).hit=-1
  checkpoint()
  show('ride')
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
  if(s.n===6&&s.mission!=='done'&&s.x>27100)return '🔧'
  return data.spring?'⬆':''
}
function ability(){
  if(mode!=='ride'||s.flip)return
  if(action()==='🪝')mission('hook')
  else if(action()==='🔧'){if(!s.repair)s.repair=1.8}
  else if(data.spring&&s.ground&&!s.cool){
    s.ground=false;s.vy=436;s.cool=3
    effect('jump');tell('✨ Оце стрибок!')
  }
}
function step(){
  const n=s.n, k=pedals(), done=s.mission==='done'
  s.time+=dt;s.notice-=dt;s.cool=Math.max(0,s.cool-dt)
  s.limit=done?finish:({2:19100,3:s.mission==='start'?13300:26450,4:s.mission==='hook'?finish:17900,6:27250}[n]??finish)
  const old=s.x
  if(n===2 && old<10200)s.upper=s.v>155
  if(n===2 && old>12600)s.upper=false
  drive(s,s.repair?{}:k,effect)
  const x=s.x
  s.farthest=Math.max(s.farthest,x)
  if(s.ground && old%4700<2310 && x%4700>=2310 && x-old>0 && s.v>130 &&
      (n===1||n===2||n===5&&(x<7900||x>19600))){
    s.ground=false;s.vy=275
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
    if(n===2 && s.objects.some(o=>o.x===19100&&o.hit))mission('done')
    if(n===3){
      if(s.mission==='start'&&Math.abs(x-13300)<100&&s.ground)mission('wheel')
      if(x>=26450&&s.mission==='wheel'&&s.ground)mission('done')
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
    complete(data,n);save();show('win');effect('win')
  }
}
function starY(x){
  if(s.n===2&&x===11400)return terrain({...s,upper:true},x)+85
  return height(s,x)+(s.n===3&&x===15200?164:85)
}
