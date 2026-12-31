const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const ink='#173550', cream='#fff8dc'
function box(x,y,w,h,r,color,line=0){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(color,line)
}
function paint(color,line){
  c.fillStyle=color;c.fill()
  if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}
}
function dot(x,y,r,color,line=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(color,line)
}
function path(points,color,line=0){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();paint(color,line)
}
function label(str,x,y,size,color=cream){
  c.fillStyle=color;c.font='900 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
}
function at(x,y,scale,fn,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore()
}
function wheel(x,y,r,roll=0,spring=false){
  at(x,y,r/37,()=>{
    dot(0,0,36,ink)
    for(let i=0;i<14;i++){
      c.rotate(Math.PI/7);box(-5,-38,10,8,2,'#35546b')
    }
    dot(0,0,24,spring?'#ffe237':'#abc8dd')
    dot(0,0,18,'#52728b');dot(0,0,9,'#fff3be',3)
    for(let i=0;i<5;i++){c.rotate(Math.PI*.4);dot(0,13,2,'white')}
  },roll)
}
function truck(color,roll,spring=false,compression=0,cargo=false,tilt=0,offsets=[0,0],missing=false,hero=false){
  at(0,-37,1,()=>{
    for(const x of [-53,53]){
      box(x-9,-34,18,38,5,'#779cb3',4)
      if(spring)for(let i=0;i<4;i++)box(x-14,-27+i*7,28,4,2,'#ffdf35')
    }
    at(0,compression,1,()=>{
      box(-82,-60,166,43,14,color,5)
      path([[-45,-59],[-30,-95],[23,-95],[52,-58]],color,5)
      path([[-32,-62],[-22,-86],[20,-86],[37,-62]],'#abecfa',3)
      box(-9,-88,6,27,2,ink)
      box(-38,-101,70,10,5,color,4)
      box(-78,-56,64,7,3,'#ffffff88')
      box(-89,-32,24,12,5,cream,3)
      for(const x of [33,59]){
        dot(x,-60,hero&&!s.ground?17:14,'white',3);dot(x+3,hero&&!s.ground?-64:-59,7,ink);dot(x+5,-62,2,'white')
      }
      c.beginPath();c.arc(45,-45,hero&&s.time-s.cheer<.75?12:8,.2,Math.PI-.2);c.strokeStyle=ink;c.lineWidth=4;c.stroke()
      label('★',-28,-38,29,'#fff1a0')
      if(cargo)wheel(-64,-80,23)
      if(hero&&s.time-s.splash<4)for(let i=0;i<9;i++)dot(-69+i*11,-30-14*Math.sin(i)**2,4+i%4,'#875038')
    })
    for(const [i,x] of [-53,53].entries())if(!missing||i)wheel(x,offsets[i],37,roll,spring)
  },-tilt)
}
function sky(w,h,scroll,n){
  const g=c.createLinearGradient(0,0,0,h*.75)
  g.addColorStop(0,n===6?'#ff9d79':'#48c4fa');g.addColorStop(1,'#fff3bb')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  dot(w*.81,h*.19,60,'#fff9bc66');dot(w*.81,h*.19,46,'#fff49a')
  for(let i=0;i<5;i++){
    const x=i*340-(scroll*.09%340),y=90+i%2*65
    for(const a of [-35,0,37])dot(x+a,y+Math.abs(a)*.35,a?26:36,'#ffffffd9')
  }
  for(let i=-1;i<9;i++){
    const x=i*218-scroll*.22%218,y=h*.62-(i%3)*34
    if(n===3||n===6){
      path([[x-150,h],[x-44,y-105],[x+44,y-105],[x+155,h]],'#df8e64')
      box(x-54,y-111,110,24,6,'#ffbd81')
    }else{
      dot(x,y+125,195,n===4?'#55aa9b':'#77c9be')
      dot(x+60,y+160,170,'#50af9c')
    }
  }
  for(let i=-1;i<11;i++){
    const x=i*143-scroll*.52%143,y=h*.75+20*Math.cos(i)
    if(n===2||n===5){
      box(x,y-155,122,240,9,'#6297ae')
      for(let j=0;j<4;j++)box(x+10+j*28,y-135,17,45,3,'#ace1e5')
    }else{
      box(x-9,y-90,18,140,6,'#955b44')
      for(let j=0;j<3;j++)path([[x-55+j*8,y-j*39],[x,y-96-j*39],[x+55-j*8,y-j*39]],n===3?'#ea7d43':['#208777','#2ea474','#64bc56'][j])
    }
  }
}
function road(left,right,n){
  const ground=x=>n===5&&x>=8500&&x<18000?0:terrainRoad(x)
  const pts=[]
  for(let x=left;x<=right+10;x+=8)pts.push([x,-ground(x)])
  path([...pts,[right+20,1300],[left,1300]],tracks[n][4])
  for(const [width,color] of [[38,ink],[30,tracks[n][3]],[6,cream]]){
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y+width/2)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  if(n===3){
    // Recessed wooden catch decks beneath the canyon lips.
    for(let x=2730;x<27600;x+=4700){
      if(x<left-600||x>right)continue
      const y=-ground(x)
      path([[x,y],[x+30,y+137],[x+345,y+137],[x+560,-ground(x+560)],[x+545,1100],[x+5,1100]],'#793e44')
      for(let j=0;j<550;j+=22){
        const a=-ground(x+j),b=-ground(x+j+22)
        path([[x+j,a],[x+j+22,b],[x+j+22,b+20],[x+j,a+20]],'#ffba56',2)
      }
      label('⬆',x-160,y-125,65,ink)
    }
  }
  if(n===5){
    for(let x=Math.floor((left+s.scroll)/155)*155-s.scroll;x<right;x+=155)
      if(x>8650&&x<17980)box(x,9,88,9,4,cream)
  }
  for(let x=Math.floor(left/67)*67;x<right;x+=67){
    const y=-ground(x)
    box(x,y+50+Math.sin(x)*11,32,13,6,'#ffffff23')
    if(n===4&&muddy(x))box(x,y-5,77,21,10,'#693d32')
    if(n===4&&x%4700>1400&&x%4700<2500)box(x,y,64,27,4,'#dc9556',3)
  }
  if(n===2){
    for(let x=10900;x<11900;x+=40){
      if(x<left-80||x>right)continue
      const y=-ground(x)
      box(x,y-162,43,168,3,'#384764')
      box(x,y-7,45,18,5,'#56c7ed')
      if(x%200===100)dot(x,y-125,10,'#ffe278')
    }
    for(let x=10200;x<12600;x+=20){
      if(x<left||x>right)continue
      const y=-terrain({...s,upper:true},x)
      if(x%200===0)box(x,y,14,180,3,ink)
      box(x,y,23,19,4,s.upper&&Math.abs(s.x-x)<175?'#ff7851':'#ffcf49')
      if(s.upper&&x%160===0&&Math.abs(s.x-x)<240)label('♫',x,y-155+Math.sin(s.time*6+x)*18,50,ink)
    }
    label('🌉 ↗',10000,-175,52,ink);label('💦 ➜',10000,-80,46,ink)
  }
}
function terrainRoad(x){return s.n===2?terrain({...s,upper:false},x):height(s,x)}
function carrier(left,right){
  for(let x=9950;x<17700;x+=340){
    if(x<left-340||x>right)continue
    box(x-170,-108,350,62,5,'#1471af',4)
    box(x-155,-91,285,12,5,'#7bdfff')
    for(const d of [-54,54])wheel(x+d,-44,44,s.scroll/44)
    if(x>13200)box(x-15,-height(s,x),32,Math.max(1,height(s,x)-65),6,ink)
  }
  at(17590,0,1.18,()=>truck('#ffc737',s.scroll/43))
  for(let i=1;i<deck.length;i++){
    let [x,a]=deck[i-1],[z,b]=deck[i]
    if(a===null||b===null||x>right||z<left)continue
    if(i===1)a=300*(1-s.rear)
    if(i===deck.length-1)b+=300*(1-s.front)
    at(x,-a,1,()=>{
      const length=Math.hypot(z-x,b-a)
      box(0,0,length,27,4,'#ffc83e',4)
      for(let j=12;j<length-20;j+=55)path([[j,4],[j+18,4],[j+7,23],[j-11,23]],ink)
      if(a!==b||i===1)for(let j=100;j<length;j+=144)label('➜',j,-52,59,'#fff686')
    },Math.atan2(a-b,z-x))
  }
}
function object(o){
  const age=o.hit?s.time-o.hit:0
  if(o.type==='foam'){
    if(age>.48)return
    const y=-height(s,o.x)
    for(let i=0;i<5;i++)bubble(o.x+Math.cos(i)*35*(1+age*6),y-40-Math.sin(i)*24-age*140,30*(1-age*2))
    return
  }
  if(o.type==='tower'){
    if(age>1.15)return
    at(o.x,-height(s,o.x),1,()=>{
      for(let i=0;i<6;i++){
        const row=i<3?0:i<5?1:2
        const x=[-64,0,64,-32,32,0][i]+age*(i%2?1:-1)*(150+62*i)
        const y=-33-row*65-age*(360+i*42)+610*age*age
        if(y>32)continue
        at(x,y,1,()=>{
          box(-31,-31,62,62,6,'#ffb550',4)
          box(-8,-31,16,62,1,'#ffe29c');label('✕',0,1,42,'#a35228')
        },age*(i%2?6:-5))
      }
    },age?0:.12*Math.sin(s.time*5))
    return
  }
  at(o.x,-height(s,o.x),1,()=>{
    if(age)c.scale(1,Math.max(.16,1-age*5))
    if(o.type==='bus'){
      box(-105,-90,210,72,13,'#ffb624',5)
      for(let i=0;i<6;i++)box(-94+i*32,-81,26,34,5,'#bdf5ff',3)
      for(const x of [-64,64])wheel(x,-18,19)
      label('★',0,-30,20,ink)
    }else if(o.type==='toy'){
      for(let i=0;i<(o.x===14300?3:2);i++){
        const y=-i*47
        box(-51,y-32,102,26,8,i%2?'#ff7361':'#64daeb',3)
        box(-28,y-48,55,20,7,'#dfffff',3)
        if(!age)for(const d of [-31,31])wheel(d,y-10,11)
      }
    }else if(o.type==='box'){
      box(-32,-64,64,64,6,'#f7ac59',4);label('✕',0,-30,52,'#ad5c36')
    }else wheel(0,-32,32)
  },age?0:Math.sin(s.time*4)*.055)
  if(o.type==='toy'&&age&&age<.9){
    for(const d of [-1,1])wheel(o.x+d*(31+age*190),-height(s,o.x)-12-64*Math.abs(Math.sin(age*7))*(1-age),12,age*15*d)
  }
  if(age&&age<.48)for(let i=0;i<7;i++)dot(o.x+Math.cos(i)*age*230,-height(s,o.x)-Math.sin(age*6)*90+i*5,6,'#ffcf42')
}
function drawMission(){
  const {n,x,mission:m}=s,bob=Math.sin(s.time*5)*9
  function marker(p,icon,h=185){label(icon,p,-height(s,p)-h+bob,56)}
  if(n===3&&x>20000&&x<21100&&!data.stars.includes('3:1'))marker(20900,'⬆')
  if(n===3&&m==='start'&&x<14600)marker(14400,'🛞')
  if(n===2&&x>8050&&x<10200)marker(x+330,s.upper?'🌉':'🌉 / 💦',160)
  if(n===2&&m!=='done')marker(14300,'⬇️',240)
  if(n===3&&m==='start'){wheel(14700,-height(s,14700)-45,39);marker(14700,'⬇️')}
  if(n===3&&m==='wheel'){
    for(const q of [15600,16600,17600])marker(q,'↪️')
  }
  if(n===1||n===3&&m!=='start'){
    const fixed=m==='done'&&n===3
    const p=n===1?13200:fixed?Math.max(19190,x-170):19190
    const lift=fixed&&p>24010&&p<24550?95*Math.sin((p-24010)*Math.PI/540):0
    const y=-height(s,p)-lift
    at(p,y,.76,()=>truck('#ffba23',fixed?s.roll:0,false,0,false,0,[0,0],!fixed),fixed?0:-.12)
    if(!fixed){
      dot(p-40,y-21,13,ink);dot(p-40,y-21,6,cream)
      marker(p,'🛞')
      if(s.repair){
        const u=1-s.repair/1.4
        wheel(x-64+(p-40-x+64)*u,-s.y-117+(y-21+s.y+117)*u-85*Math.sin(u*Math.PI),24,u*8)
      }
    }else if(x<20400)marker(p,'💛')
  }
  if(n===4){
    const p=m==='start'?17780:m==='hook'?Math.max(17780,x-205):Math.max(18395,x-205)
    const y=-height(s,p)+32*clamp((18400-x)/430,0,1)
    if(m==='hook'){
      c.beginPath();c.moveTo(p+53,y-30)
      c.quadraticCurveTo((p+x)/2,y-25+clamp(18020-x,0,40),x-55,-s.y-35)
      c.strokeStyle=ink;c.lineWidth=7;c.stroke()
    }
    at(p,y,.69,()=>truck('#ffba23',m==='start'?0:s.roll))
    marker(p,m==='done'?'💛':'🪝')
  }
  if(n===6){
    const p=m==='done'?Math.max(5700,x-205):Math.min(5700,x+385)
    for(const [i,d] of dumps.entries()){
      if(!pile(s,i))marker(d,'⚠️')
      if(pile(s,i)>0&&x>d-950&&x<d+600){
        for(let j=-7;j<=7;j++){
          const q=d+j*27
          dot(q,-height(s,q)+18,18+Math.sin(j)*5,['#c87842','#768697','#dda529'][i])
          dot(q,-height(s,q)+15,7,'#ffb963')
        }
      }
      if(pile(s,i)>0&&pile(s,i)<1)for(let i=0;i<8;i++)dot(d+Math.cos(i)*55,-height(s,d)-190+(i*67+s.time*200)%190,14,'#cf753d')
    }
    at(p,-height(s,p),1.06,()=>{
      truck('#ffd132',s.roll)
      at(-80,-69,1,()=>{
        box(0,-64,99,65,6,'#ed8126',4)
        for(let i=12;i<99;i+=24)box(i,-54,9,43,3,'#ffbf42')
      },m==='done'?-.65:s.repair?-.2*Math.sin(s.time*13):dumps.some((d,i)=>pile(s,i)>0&&pile(s,i)<1)?-.55:0)
    })
    if(s.repair)at(p-82,-height(s,p)-135,1,()=>label('🔧',0,0,62),Math.sin(s.time*11)*.65)
    if(!s.repair&&x>5200)marker(p,m==='done'?'💛':'🔧',215)
  }
}
function draw(t){
  const w=1000,h=w*innerHeight/innerWidth
  const scale=Math.min(devicePixelRatio,2)*innerWidth/w
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  }
  c.setTransform(scale,0,0,scale,0,0);c.lineJoin='round'
  const riding=mode==='ride'||mode==='pause',n=riding?s.n:1
  if(riding&&h>1000){
    c.fillStyle=tracks[n][4];c.fillRect(0,0,w,h)
    sky(w,h*.85,s.cam+s.scroll,n)
  }else sky(w,h,riding?s.cam+s.scroll:t*32,n)
  if(!riding){
    if(['map','friends','expeditions'].includes(mode))return
    box(0,h*.72,w,h,0,'#438e70');box(0,h*.72,w,25,0,'#aedd53')
    const bounce=mode==='win'||mode==='garage'&&data.spring
    const demo=bounce?Math.abs(Math.sin(t*4))*Math.min(40,h*.07):0
    c.fillStyle='#15395155';c.beginPath();c.ellipse(500,h*.72,120,11,0,0,7);c.fill()
    at(500,h*.72-demo,Math.min(h>1000?3.6:1.8,h/(bounce?370:325)),()=>truck(colors[data.color],t,data.spring||mode==='win'&&s.n===2,Math.sin(t*4)*3))
    if(mode==='win'){
      at(240,h*.72-demo*.6,1.04,()=>{
        truck(s.n===3?'#ffba23':'#ffd132',t)
        if(s.n===6)box(-95,-128,98,65,8,'#ed8126',4)
      })
    }
    if(mode==='win')for(let i=0;i<65;i++)box((i*139)%1000,(t*135+i*57)%h,11,18,3,colors[i%4])
    return
  }
  const zoom=s.actor==='crane'?Math.min(.9,h/520):Math.min(1.32,h/525), left=Math.floor(s.cam-400/zoom),right=s.cam+900/zoom
  c.save();c.translate(300,h*(h>1000?.60:.71));c.scale(zoom,zoom);c.translate(-s.cam,s.cy)
  if(s.pack)journeyBackdrop(left,right,w,h)
  road(left,right,n)
  if(n===5)carrier(left,right)
  for(const p of checkpoints(n)){
    if(p===checkpoints(n)[0]||p<left||p>right)continue
    box(p,-height(s,p)-150,7,150,3,ink)
    path([[p,-height(s,p)-150],[p+65,-height(s,p)-125],[p,-height(s,p)-99]],p<=s.flag?'#49eb81':'#ff6453',3)
  }
  for(const [a,b,h] of skyRoads(s)){
    if(b<left||a>right)continue
    box(a,-h,b-a,22,10,'#175989',4)
    box(a,-h,b-a,8,4,'#65f6ed')
    for(let x=a+28;x<b-12;x+=54)label('❯',x,-h+18,16,'#ffdc55')
    label('⬆',a-140,-height(s,a-140)-95,42,'#ffdc55')
  }
  for(const o of s.objects)if(o.x>left&&o.x<right)object(o)
  tracks[n][5].forEach((p,i)=>{
    if(p<left||p>right||data.stars.includes(n+':'+i))return
    const y=-starY(p)+Math.sin(s.time*4)*7
    dot(p,y,44,'#fff6a666');label('★',p,y,85,ink);label('★',p,y,72,'#ffde20')
  })
  if(s.pack)drawJourney(left,right)
  else drawMission()
  const finish=ends[n]
  for(const lip of ramps[n]){
    if(lip<left||lip>right)continue
    at(lip-135,-height(s,lip-135)+13,1,()=>label('❯❯❯',0,0,26,ink),-.35)
  }
  if(!s.pack&&n%3!==0)label(tracks[n+1][1]+' ➜',finish,-115,60,ink)
  else if(!s.pack){
  box(finish-100,-200,260,210,15,'#f66944',6);box(finish-72,-150,205,150,8,ink);label('🏁',finish+30,-208,80)
  }
  const offsets=[-53,53].map(d=>s.ground&&!s.platform?clamp(s.y-height(s,s.x+d)+d*Math.sin(s.angle),-19,19):0)
  c.fillStyle='#16395a40';c.beginPath()
  c.ellipse(s.x,-(s.platform?.[2]??floorAt(s,s.x))+3,88,8,-s.angle,0,Math.PI*2);c.fill()
  for(const [stamp,color] of [[s.splash,'#52cfff'],[s.land,'#ffe4a2'],[s.bonus,'#ffce24']]){
    const age=s.time-stamp
    if(!(age>=0&&age<.64))continue
    for(let i=0;i<14;i++){
      const x=s.x+(i%2?1:-1)*(45+age*(90+i*16))
      const y=-s.y-12-Math.sin(age*4.9)*(40+13*(i%7))
      if(stamp===s.bonus)label('★',x,y-80,28,color)
      else dot(x,y,(1-age)*12,color)
    }
  }
  if(s.v>340){
    for(let i=0;i<5;i++){
      const length=(s.v-340)*.45
      const trail=(s.time*420+i*41)%135
      box(s.x-105-trail-length,-s.y-25-i*19,length,4,2,'#ffffffad')
    }
  }
  if(s.pack)drawPair()
  else at(s.x,-s.y,1,()=>truck(colors[data.color],s.roll,data.spring,s.squish*(data.spring?1.35:1),s.mission==='wheel'&&!s.repair,s.angle,offsets,false,true))
  c.restore()
  if(s.notice>0&&caption.hidden){
    const size=Math.min(1.8,Math.max(1,h/850))
    at(500,Math.max(112,h*.15),size,()=>{
      box(-211,-25,422,50,24,ink)
      label(s.msg,0,0,25)
    })
  }
}
