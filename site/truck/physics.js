// Track coordinates follow the carrier during boarding. The road moves by -scroll.
// v is relative to the deck on board, relative to the road elsewhere.
const dt = 1/120, topSpeed=820, reverseSpeed=370
const clamp = (x,a,b)=>Math.min(b,Math.max(a,x))
const approach = (x,target,d)=>x+clamp(target-x,-d,d)
const deck = [[9400,0],[9930,120],[13200,120],[14000,305],[14130,305],[14131,null],[14230,null],[14231,290],[17400,290],[18000,140]]
function profile(points,x){
  for(let i=1;i<points.length;i++){
    const [a,h]=points[i-1], [b,k]=points[i]
    if(x>=a && x<=b) return h===null||k===null ? -500 : h+(k-h)*(x-a)/(b-a)
  }
  return 0
}
function height(s,x){
  if(s.pack)return packTerrain(s,x)
  if(s.n===5 && x>=8500 && x<=19000){
    if(x<9400) return 0
    if(x>18000) return Math.min(140,(19000-x)*.14)+profile([[18210,0],[18430,72],[18450,72],[18630,0]],x)
    if(x<9930)return profile([[9400,300*(1-s.rear)],deck[1]],x)
    if(x>17400)return profile([[17400,290],[18000,140+300*(1-s.front)]],x)
    return profile(deck,x)
  }
  return terrain(s,x)
}
function floorAt(s,x){
  return (height(s,x-53)+height(s,x+53))/2
}
function restore(s,x=s.flag){
  if(s.n===5){
    s.rear=x>=9400?1:0
    s.front=x>=17300?1:0
  }
  Object.assign(s,{x,y:floorAt(s,x),v:0,vy:0,angle:0,spin:0,ground:true,
    platform:null,impactWait:0,squish:0,throttle:false,boostWait:0,reverse:0,flip:0,cam:x,cy:floorAt(s,x),stuck:0})
}
function drive(s,k,event){
  s.impactWait=Math.max(0,s.impactWait-dt)
  const carrier=s.n===5, x=s.x
  const on=carrier && x>=9400 && x<18000
  if(s.y< -180 || (on&&s.y< -10)){restore(s);return}
  // Match surface velocity exactly once at each boundary.
  const speed=carrier ? 65*clamp(Math.min(x-8650,19000-x)/450,0,1) : 0
  s.scroll+=speed*dt
  if(carrier){
    s.rear=approach(s.rear,x>8790?1:0,dt*1.25)
    s.front=approach(s.front,x>16750?1:0,dt*1.25)
  }
  if(s.flip){
    s.flip-=dt
    if(s.flip<=0) restore(s,s.ground&&Math.abs(s.y-floorAt(s,s.x))<10?s.x:s.flag)
    return
  }
  const mud=s.n===4 && muddy(x)
  s.reverse=k.left && s.v<=0?s.reverse+dt:0
  // Quick take-off, then progressively less thrust. Pumping the pedal adds
  // a short impulse, but never stacks above the same speed limit.
  const gas=k.right&&!k.left
  s.boostWait=Math.max(0,s.boostWait-dt)
  if(gas&&!s.throttle&&!s.boostWait&&s.ground&&s.v>80&&!mud){
    s.v=Math.min(topSpeed,s.v+55)
    s.boostWait=.42
  }
  s.throttle=gas
  if(k.left)s.v=approach(s.v,s.reverse>.35?-reverseSpeed:0,dt*980)
  else if(!gas)s.v=approach(s.v,0,dt*(s.ground?245:65))
  else {
    const cap=mud?210:towingHay(s)?420:topSpeed
    const thrust=s.v<165?360:85+220*(1-s.v/topSpeed)
    const grade=s.ground?Math.sin(s.angle):0
    const acceleration=s.v>cap?330:Math.max(12,thrust-90*grade)
    s.v=approach(s.v,cap,dt*acceleration)
  }
  const belt=onFactoryBelt(s,x)&&gas?75:0
  const dx=(s.v+belt-(on?0:speed))*dt
  s.x=clamp(x+dx,s.pack?s.flag:checkpoints(s.n)[0],s.limit??ends[s.n])
  if(carrier && on!==(s.x>=9400 && s.x<18000)) s.v=clamp(s.v+(on?speed:-speed),-reverseSpeed,topSpeed)
  s.roll+=(s.x-x+(on?0:speed*dt))/37
  if(s.x===s.limit && s.limit<ends[s.n] && s.v>0 && (!s.pack||nextPoint()?.icon))s.v=0
  let h=floorAt(s,s.x), slope=Math.atan2(height(s,s.x+53)-height(s,s.x-53),106)
  if(carrier && x<14072 && s.x>=14072 && s.ground){
    s.v=Math.max(210,s.v); s.vy=330; s.ground=false
  }
  // One-way decks support descending wheels only; the road below stays intact.
  const deckHere=skyRoads(s).find(([a,b])=>s.x>=a&&s.x<=b)
  if(s.platform && s.platform!==deckHere){
    s.ground=false;s.vy=0
  }
  s.platform=null
  if(deckHere && s.y>=deckHere[2] && s.vy<=0 && s.y+s.vy*dt-moonGravity(s)*dt*dt<=deckHere[2]){
    s.platform=deckHere
    h=deckHere[2];slope=0
  }
  if(s.ground && h< -100)s.ground=false
  if(on && s.x>14130 && s.x<14231 && s.y<245){
    restore(s)
    return
  }
  if(!s.ground){
    s.vy-=moonGravity(s)*dt
    s.y+=s.vy*dt
    if(s.y<=h && s.vy<=0 && h>-100){
      if(s.vy< -155){s.squish=17;event('land')}
      s.ground=true
    }
  }
  if(s.ground){
    s.vy=0
    s.y=h
  }
  s.squish=approach(s.squish,0,(s.soft?47:65)*dt)
  const aim=s.ground?slope:clamp(s.vy/1300,-.3,.36)
  s.spin=clamp(s.spin+((aim-s.angle)*66-s.spin*10)*dt,-4,4)
  s.angle+=s.spin*dt
  if(Math.abs(s.angle)>1.58) s.flip=1.5
  s.cam+=(s.x-s.cam)*dt*6
  s.cy+=(Math.max(-70,s.y)-s.cy)*dt*4
  s.stuck=k.right&&!k.left&&s.x===x&&x< (s.limit??ends[s.n])-1?s.stuck+dt:0
  if(s.stuck>3)restore(s)
}

// A row of crates counts as a single impact. Crushing from above costs no speed.
function crushObstacle(s,o){
  if(o.hit||Math.abs(s.x-o.x)>=93)return false
  const clearance=s.y-height(s,o.x)
  if(clearance>=(o.type==='tower'?195:96))return false
  if(o.type!=='foam'&&!s.impactWait&&(s.ground||s.vy>0&&clearance<35)){
    s.v*=o.type==='tower' ? .57 : o.type==='tire' ? .82 : .70
    s.impactWait=.48
  }
  o.hit=s.time;s.squish=10
  return true
}
