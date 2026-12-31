// All positions below are in the existing road/deck reference frame.
function bubble(x,y,r,color='#d9faffad'){
  dot(x,y,r,color,2);dot(x-r*.32,y-r*.38,r*.22,'#fff')
}
function beam(x,y,u,v,color,width=6){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function sign(x,icon,dy=170){
  const y=-height(s,x)-dy+7*Math.sin(4*s.time)
  dot(x,y,35,cream,4);label(icon,x,y,41,ink)
}
function journeyBackdrop(left,right,w,h){
  if(s.pack.series==='expedition')expeditionBackdrop(left,right)
  if(s.pack.key==='snowball'){
    c.fillStyle='#c9eeff88';c.fillRect(left,-3000,right-left,6000)
    for(let i=0;i<55;i++)dot(left+i*29,-s.cy-600+(i*139+s.time*79)%750,2+i%5,'white')
  }
  if(s.pack.key==='dinosaur'&&s.x>10000&&s.x<26700){
    c.fillStyle='#452851a6';c.fillRect(left,-3000,right-left,6000)
    for(let q=Math.floor(left/180)*180;q<right;q+=180)
      path([[q,-620],[q+89,-240+Math.cos(q)*57],[q+180,-620]],'#4d304a')
  }
  if(s.pack.key==='star'){
    c.fillStyle='#101849df';c.fillRect(left,-3000,right-left,6000)
    for(let i=0;i<65;i++)dot(left+(i*137+s.scroll)%1350,-s.cy-50-(i*113)%700,2+i%3,'#fff5ae')
  }
}
function journeyTrain(left,right){
  const slide=has('detached')&&!has('switch')?clamp((s.x-10500)/650,0,1):0
  for(let p=Math.floor((left+s.scroll)/80)*80-s.scroll;p<right;p+=80){
    const y=40+slide*44
    box(p,y,55,14,3,'#dca276');box(p,y,82,6,1,ink)
  }
  if(has('detached')&&!has('switch'))beam(left,15,right,15,'#533f50',10)
  for(let p=Math.floor(left/340)*340;p<right+340;p+=340){
    if(p<2600||p>30000&&p<41000)continue
    const y=-height(s,p)
    box(p-166,y+12,332,48,9,'#cc493a',5)
    box(p-150,y+22,300,10,3,'#ffdb5c')
    for(const dx of [-102,102])wheel(p+dx,y+69,34,s.scroll/34)
  }
  // Cut a real gap at the same edge the physics samples.
  if(left<18660&&right>18540)box(18540,-236,111,310,0,'#598897')
  if(s.x>30500&&s.x<33400){
    for(const d of [0,16])beam(32080,10+d,32500,(has('switch')?-70:75)+d,ink,8)
    switchStand(32300,has('switch'))
  }
  const p=has('couple')?53870+Math.max(0,s.ending-1)*70:s.x<11000?Math.max(3000,s.x+360)+slide*520:53960
  at(p,-height(s,p),1,()=>{
    box(-165,-110,295,78,26,'#277bb2',6)
    box(-145,-191,104,99,9,'#e95832',6);box(-160,-205,135,22,9,ink)
    box(-126,-175,64,55,8,'#ffe693',4);box(54,-172,41,74,8,ink)
    box(42,-180,66,18,6,'#e95735',4)
    for(let i=0;i<4;i++)dot(71-i*35,-204-i*18+Math.sin(s.time*4+i)*8,15+i*4,'#fff9')
    for(const d of [-101,-18,70])wheel(d,-40,40,s.scroll/40)
    label('😊',121,-87,62)
    box(-215,-38,65,16,5,ink)
    if(has('couple'))label('🔗',-208,-42,43)
  })
}
function switchStand(x,active){
  const y=-height(s,x)
  box(x-54,y-32,108,32,7,ink)
  const d=active?44:-44
  beam(x,y-18,x+d,y-94,'#42506b',13)
  dot(x+d,y-94,21,active?'#85fa52':'#ff6949',4)
}
function plate(x,lit){
  box(x-87,-height(s,x)-14,174,22,10,lit?'#aaff38':'#ff7460',4)
}
function journeyWash(left,right){
  for(let x=2800;x<=8200;x+=850){
    if(x<left||x>right)continue
    const y=-height(s,x)
    box(x-80,y-275,160,36,9,'#267baa',5)
    at(x,y-165,1,()=>{
      for(let i=0;i<16;i++){c.rotate(Math.PI/8);box(-12,0,24,103,12,i%2?'#00ced8':'#ff7fa8')}
      dot(0,0,33,cream,4)
    },has('start')?s.time*5:0)
  }
  if(!has('start'))switchStand(2200,false)
  if(has('valve')){
    const foam=has('drain')?clamp(s.ending-1,0,1):1
    if(foam)for(let x=Math.floor(left/44)*44;x<right;x+=44){
      const y=-height(s,x)
      bubble(x,y+31,30*foam)
      if(x>23100&&x<25000)bubble(x,y-209,54*foam)
    }
  }
  if(has('tunnel')&&!has('free')){
    const p=37200,y=-height(s,p)
    bubble(p,y-85,101)
    for(const d of [-21,21]){dot(p+d,y-93,21,'white',3);dot(p+d,y-93,11,ink)}
    beam(p,y-164,p+20,y-218,ink);dot(p+20,y-218,12,'#ff563d')
  }
  plate(49000,has('plate'));plate(51200,has('drain'))
  if(s.x>50500){
    const y=-height(s,51500)
    box(51450,y-270,100,270,10,ink)
    box(51460,y-260,80,Math.max(1,250*(has('drain')?clamp(s.ending-1,0,1):1)),8,'#42c1de')
    if(has('drain'))for(let i=0;i<7;i++)beam(51060+i*16,y+55,51060+i*16,y+90,ink)
  }
}
function drawJourney(left,right){
  const e=s.pack,p=nextPoint()
  if(e.series==='expedition')drawExpedition(left,right)
  if(e.key==='train')journeyTrain(left,right)
  if(e.key==='carwash')journeyWash(left,right)
  if(e.key==='crane')journeyCrane()
  if(e.key==='balloons')journeyBalloons()
  if(e.key==='dinosaur')journeyDino()
  if(e.key==='snowball')journeySnow()
  if(e.key==='ferry')journeyFerry(left,right)
  if(e.key==='star')journeyStar(left,right)
  e.goals.forEach(([x,icon],i)=>{
    if(x<left||x>right||data.stars.includes(goalId(e,i)))return
    const y=-goalHeight(x,i)+Math.sin(s.time*5)*6
    bubble(x,y,42,'#fff5a677');label(icon,x,y,55)
  })
  if(p&&p.actor==='friend'){
    for(let x=p.x-1350;x<p.x-180;x+=80){
      const y=-height(s,x)
      box(x,y-168,88,52,8,'#83564c',3)
    }
  }
  if(p&&p.icon&&s.actor!=='crane')sign(p.x,p.icon,205)
  if(!p)label('🎉',s.x+90,-s.y-175,72)
}
function drawPair(){
  // The expedition hero tows its own cargo; don't overlap the old companion car.
  if(s.pack.series==='expedition'){
    const offsets=[-53,53].map(d=>s.ground?clamp(s.y-height(s,s.x+d)+d*Math.sin(s.angle),-19,19):0)
    at(s.x,-s.y,1,()=>truck(colors[data.color],s.roll,s.soft,s.squish,false,s.angle,offsets,false,true))
    return
  }
  const key=s.pack.key,x=s.x
  const small=s.actor==='friend'
  const buddy=small?x:key==='carwash'&&has('plate')?49000:
    key==='balloons'&&has('loop4')&&!has('hitch')?44240:
    (key==='star'&&has('load')||key==='balloons'&&has('hitch'))?x+185:x-170
  const parked=small?s.flag-164:x
  const dirty=key==='carwash'&&!has('clean')
  function car(p,mini,active){
    const y=active?s.y:floorAt(s,p)
    const angle=active?s.angle:Math.atan2(height(s,p+53)-height(s,p-53),106)
    at(p,-y,mini?.62:1,()=>{
      truck(mini?'#ffb929':colors[data.color],s.roll,!mini&&s.soft,active?s.squish:0,false,angle,[0,0],false,active)
      if(dirty)for(let i=0;i<6;i++)dot(-67+13*i,-68+9*Math.cos(i),9,'#80442c')
      if(key==='carwash'&&has('drain'))for(let i=0;i<4;i++)bubble(22*i-41,-147+Math.sin(i*4)*10,22)
    })
  }
  if(s.actor==='crane')return
  if(!(key==='carwash'&&has('tunnel')&&!has('free')||key==='snowball'&&has('ball')&&!has('heat')))car(buddy,true,small)
  if(key==='dinosaur'&&has('bell')&&!has('awake'))label('🔔',buddy,-height(s,buddy)-108,44)
  if(key==='snowball'&&has('heat'))bubble(buddy,-height(s,buddy)-93,21)
  if(small)label('▼',x,-s.y-120,32,'#ffeb47')
  car(parked,false,!small)
}

// Shared push lane: the object waits on a stop, then rolls with the bumper.
function pushedPosition(end,distance=850){
  return clamp(s.x+145,end-distance,end+145)
}
function cargo(x,y,kind){
  at(x,y,1,()=>{
    if(kind==='rock'||kind==='snow'){
      dot(0,-58,58,kind==='snow'?'#fff':'#87776f',5)
      dot(-19,-80,17,kind==='snow'?'#d0efff':'#beaaa0')
      dot(25,-67,8,'#ffffff70')
    }else{
      const span=kind==='span'
      box(-62,span?-42:-118,124,span?42:118,6,span?'#ffce4f':'#dd8643',5)
      if(span)for(let i=-50;i<55;i+=28)beam(i,-6,i+16,-35,ink,7)
      else label('✕',0,-54,94,cream)
    }
  })
}
function passage(x,length,color){
  for(let i=0;i<length;i+=84){
    const q=x+i,y=-height(s,q)
    box(q,y-192,88,78,12,color,4)
    if(i%252===0)dot(q+43,y-139,11,'#ffc954')
  }
}
function journeyCrane(){
  const p=nextPoint(),crane=s.actor==='crane'
  if(s.x<3300){
    sign(2300,'🚧')
    for(let i=0;i<3;i++)box(2400+130*i,-93,122,45,6,'#ffc93877',3)
    beam(2380,-24,2380,-286,ink,20);beam(2320,-286,2810,-286,ink,20)
    label('🪝',2660,-223,73)
  }
  if(p?.key.startsWith('load')){
    const x=pushedPosition(p.x,1300)
    cargo(x,-height(s,x),'span');plate(p.x+145,false)
  }
  if(s.x<38400)return
  if(s.x>39300&&s.x<41900)switchStand(41200,has('cabin'))
  if(!crane&&s.x<43200)return
  // The same three sockets become the collision surface after the last drop.
  box(44400,10,450,570,5,'#359bc4')
  for(let i=0;i<3;i++){
    const x=44475+i*150,y=-bridgeSurface(x,44400,450,9)
    if(has('span'+(i+1))){
      box(x-75,y,150,35,6,'#ffc947',4)
      beam(x,y+35,x,y+165,ink,14)
    }else{
      box(x-72,y,144,33,5,crane&&i===Number(p.key.at(-1))-1?'#aeff72':'#ffffff77',3)
      label(String(i+1),x,y+17,25,ink)
    }
  }
  if(!crane)return
  const origin=44265,hx=origin+s.hook
  const horizontal=craneTarget()+origin
  const drop=s.lower?1-s.lower/.85:s.miss?.4*Math.sin(s.miss*Math.PI/.65):0
  const y=-147+drop*(147-bridgeSurface(horizontal,44400,450,9))
  box(44208,-293,53,302,6,'#ffa52b',5)
  for(let i=0;i<5;i++)beam(44212,-280+55*i,44256,-233+55*i,ink,5)
  box(44112,-312,772,34,6,'#ffb529',5)
  box(44183,-255,109,78,9,'#7ee0fb',5);label('🚕',44237,-214,60)
  beam(hx,-283,hx,y-33,ink,5);box(hx-31,-292,62,27,6,ink)
  cargo(hx,y,'span')
  label(s.miss?'↗':s.hook< -55?'🚩':Math.abs(hx-horizontal)<84?'⬇️':'➡️',hx,y-81,44)
  label(data.stars.includes(goalId(s.pack,2))?'🚩':'⚐',44155,-60,62,ink)
}
function trailer(x,y,load){
  box(x-100,y-70,200,40,8,'#ea5748',5)
  for(const d of [-61,61])wheel(x+d,y-25,25,s.roll)
  label(load,x,y-103,68)
}
function journeyBalloons(){
  const loops=[10100,21500,32200,42800]
  const count=loops.filter((_,i)=>has('loop'+(i+1))).length
  const elapsed=clamp(s.time-s.last,0,1)
  const p=has('hitch')?s.x-217:Math.min(44100,Math.max(1950,s.x+310))
  const lift=has('flight')?((4-count)*45+(count?1-elapsed:-4*(1-elapsed))*45):0
  const y=-height(s,p)-lift
  trailer(p,y,'🎁🎁')
  for(let i=0;i<4;i++){
    const dx=(i-1.5)*45
    if(i<count-1||i<count&&elapsed===1)continue
    const top=y-166-(i%2)*19-(i<count?elapsed*280:0)
    beam(p+dx,y-74,p+dx,top,cream,3)
    dot(p+dx,top,31,colors[i],3);dot(p+dx-10,top-12,7,cream)
  }
  if(has('flight')&&count<4){
    const q=loops[count],ty=-height(s,q)-128
    beam(q,ty-154,q,ty,'#ffe554',9)
    c.beginPath();c.arc(q,ty,32,0,7);c.lineWidth=10;c.strokeStyle='#ff754c';c.stroke()
    if(count===2)box(q-310,-height(s,q-310),120,25,7,'#69ed76',3)
  }
  if(has('party'))label('🚩 🎊 🎁',s.x+110,-s.y-248,72)
}
function dinosaur(x,awake){
  at(x,-height(s,x),1,()=>{
    dot(0,-105,104,'#64c665',6)
    box(-59,-248,112,172,52,'#64c665',5)
    box(-131,-290,195,105,49,'#89df76',5)
    if(awake){
      dot(-17,-256,23,'white',4);dot(-23,-255,12,ink)
      dot(-72,-209,has('tail')?8:19,ink)
    }else{
      beam(-36,-252,0,-252,ink,7)
      label('z Z',70,-310+Math.sin(s.time*3)*16,44,ink)
      label('🍃',-176+Math.sin(s.time*4)*16,-201,46)
    }
    dot(-110,-249,6,ink)
    at(-56,-109,1,()=>box(-81,-17,97,35,16,'#9eea77',4),awake?.65*Math.sin(s.time*6):0)
  })
}
function journeyDino(){
  if(s.x<3500){
    dinosaur(2530,false)
    beam(2520,-78,2150,-18,'#6abf62',67)
  }
  if(Math.abs(s.x-12300)<1300){
    for(let i=-5;i<=5;i++)box(12300+76*i,-315+5*i*i,82,88,18,'#977869',4)
  }
  if(!has('stone')){
    const p=pushedPosition(22500)
    cargo(p,-height(s,p),'rock');plate(22645,false)
  }
  if(!has('bell'))sign(25200,'🔔',100)
  if(s.x>45300){
    const ready=has('awake'),rise=ready?clamp(1-(s.time-s.last),0,1):1
    box(46600,45,1200,600,3,'#194c54')
    for(let i=0;i<=40;i++){
      const q=46600+i*30,y=-bridgeSurface(q,46600,1200,115)+25+rise*235
      dot(q,y,34,i%2?'#8de677':'#68c369')
      if(i%4===0)dot(q,y,10,'#c4fa7b')
    }
    dinosaur(47850,ready)
    if(has('across'))dinosaur(s.x+320,true)
  }
}
function journeySnow(){
  const x=s.x
  const limit=has('turn2')?40120:has('turn1')?31200:10700
  if(has('ball')&&!has('heat')){
    const q=Math.min(limit,x+300),y=-height(s,q)-75
    const slope=clamp((limit-q)/400,0,1)
    beam(q-460,y+85-115*slope,q+180,y+85,'#bdedff',26)
    dot(q,y,83,'#f5fdff',4)
    at(q,y,.72,()=>truck('#ffbe24',s.roll),q/82)
  }
  for(const [q,id] of [[10500,'turn1'],[31000,'turn2']]){
    switchStand(q,has(id))
    beam(q+100,-18,q+515,has(id)?-10:-120,'#389aca',16)
  }
  for(const [q,key] of [[18400,'gate1'],[20500,'gate2']]){
    if(!has(key))cargo(q,-height(s,q),'snow')
    else if(x-q<360)for(let i=0;i<9;i++)dot(q+Math.cos(i)*(x-q),-height(s,q)-90*Math.sin((x-q)/125),12,cream)
  }
  if(Math.abs(x-39900)<1300){
    label('🏡',40170,-146,250)
    if(has('heat')){
      const r=clamp(1-(s.time-s.last),0,1)
      dot(40120,-height(s,40120)-80,r*85,'#fff')
      for(let i=0;i<4;i++)label('♨',39950+i*52,-70-60*Math.sin(s.time*6+i),45,'#fa903b')
    }
  }
  if(has('heat')){
    const p=nextPoint()
    if(p)cargo(pushedPosition(p.x),-height(s,pushedPosition(p.x)),'snow')
    const dest=has('snowman')?52310:x+345
    const y=-height(s,dest)
    if(has('base'))dot(dest,y-75,78,'#fff',4)
    if(has('body'))dot(dest,y-180,60,'#fff',4)
    if(has('snowman')){
      dot(dest,y-264,48,'#fff',4)
      for(const d of [-17,17])dot(dest+d,y-276,6,ink)
      label(data.stars.some(id=>id.startsWith('friends_snowball:'))?'🥕':'🙂',dest,y-254,42)
      label('🎩',dest,y-323,71)
    }
  }
}
function journeyFerry(left,right){
  const x=s.x
  if(x>1200&&x<50800){
    const water=75+8*Math.sin(s.time*2)
    box(left,water,right-left,1000,0,'#1389c5')
    for(let q=Math.floor((left+s.scroll)/115)*115-s.scroll;q<right;q+=115){
      box(q,water+14+Math.sin(q/65)*11,61,6,3,'#b6f9ff')
    }
    for(let q=Math.floor(left/240)*240;q<right+240;q+=240){
      if(q<2300||q>49700)continue
      const y=-height(s,q)
      box(q-120,y+32,241,100,4,'#17759a')
      box(q-120,y+112,241,19,3,'#ed5942')
      dot(q,y+70,23,'#91eeff',6)
    }
    if(has('pump')&&!has('arrive')){
      for(let i=0;i<3;i++){
        const phase=(s.time*.57+i/3)%1
        label(['🐠','🐟','🐡'][i],x+400-phase*640,water+38-Math.sin(Math.PI*phase)*(s.fish===i?115:52),48)
      }
    }
  }
  if(!has('cargo')){
    const q=pushedPosition(11700,1350)
    plate(11845,false);cargo(q,-height(s,q),'crate')
  }else if(x<12800){plate(11845,true);cargo(11845,-height(s,11845),'crate')}
  if(Math.abs(x-14300)<1300){
    const y=-height(s,14300)
    const amount=has('pump')?clamp(1-(s.time-s.last),0,1):1
    box(14200,y+17,200,103,14,'#ddeef5',5)
    box(14208,y+112-84*amount,184,84*amount,5,'#3099ed')
    switchStand(14300,has('pump'))
    if(has('pump')&&amount)for(let i=0;i<18;i++)dot(14410+i*14,y+25+i*i*.55,10,'#53d4ff')
  }
  if(x>47700&&x<50300){
    const elapsed=has('arrive')?clamp((s.time-s.last)*1.5,0,1):0
    beam(48850,-128,49400,-120-180*(1-elapsed),'#ffb037',24)
    label('🏝️',49800,-205,220)
  }
  if(has('shore'))label('🏝️',s.x+310,-s.y-140,218)
}
function glow(x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#fff58ead');g.addColorStop(1,'#ffe47300')
  dot(x,y,r,g)
}
function journeyStar(left,right){
  const x=s.x
  if(!has('load')){
    const y=-height(s,1800)-61-clamp((1700-x)/1600,0,1)*240
    glow(1800,y,150);label('⭐',1800,y,85)
  }else{
    const q=x-200,y=-height(s,q)
    trailer(q,y,'')
    const u=has('sky')?clamp((2.3-s.ending)/1.15,0,1):0
    const a=q+430*u,b=y-103-132*u
    glow(a,b,242);label('⭐',a,b,68)
    if(has('sky'))for(const origin of [x-80,x+170]){
      const outline=[[-84,0],[-84,-44],[-41,-44],[-22,-91],[29,-91],[63,-44],[98,-44],[98,0],[63,0],[52,23],[29,0],[-20,0],[-39,23],[-55,0],[-84,0]]
      at(origin,-s.y-207,origin<x?.74:1,()=>{
        for(let i=0;i<Math.floor(u*outline.length);i++){
          if(i)beam(...outline[i-1],...outline[i],cream,2)
          dot(...outline[i],5,'#fff477')
        }
      })
    }
  }
  for(let q=Math.floor(left/85)*85;q<right;q+=85){
    if(Math.abs(x-q)<370&&has('load'))dot(q,14-height(s,q),7,'#fff499')
  }
  if(has('fireflies')&&x<20200){
    for(let i=0;i<24;i++){
      const t=i<14?i:13-(i-14)%5
      dot(x+103+t*13,-s.y-185+(i<14?0:(i<19?-1:1)*(13-t)*13)+Math.sin(s.time*5+i)*4,6,'#fffc62')
    }
    for(let q=Math.floor(left/72)*72;q<right;q+=72)if(q>15400&&q<19900)
      box(q,-height(s,q),70,21,3,'#d48b52',3)
  }
  for(const [i,q] of [21800,30900,40900].entries()){
    if(q<left-250||q>right+250)continue
    const y=-height(s,q),lit=has('lamp'+(i+1))
    beam(q,y,q,y-196,ink,13)
    if(lit)glow(q,y-185,250)
    box(q-35,y-222,70,80,19,lit?'#fff778':'#9697af',5)
    if(lit)for(let j=0;j<10;j++){
      const a=q-210+j*48
      if(i===0)label('🌼',a,-height(s,a)-28,40)
      else dot(a,-height(s,a)-76-50*Math.sin(j+s.time*3),7,'#fffa83')
    }
  }
  if(Math.abs(x-47700)<1500){
    const y=-height(s,47700)
    beam(47700,y,48200,y-(has('ramp')?0:206),'#ffc257',24)
  }
}
