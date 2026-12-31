// Original Canvas artwork in the same illustrated style as the existing tracks.
function expeditionBackdrop(left,right){
  const key=s.pack.key, base=-s.cy
  if(key==='forest'){
  for(let x=Math.floor(left/550)*550;x<right;x+=550){
    if(x<100||forestCrossings.some(([a,b])=>x>a-200&&x<b+200))continue
    const y=-height(s,x)
    box(x-15,y-194,30,194,10,'#885735',4)
    for(let i=0;i<3;i++)path([[x-85+i*12,y-100-i*43],[x,y-244-i*43],[x+85-i*12,y-100-i*43]],['#3a9666','#57b36d','#83d16e'][i],3)
  }
  }
  if(key==='moon'){
    c.fillStyle='#101a40';c.fillRect(left-80,base-3500,right-left+160,7000)
    for(let i=0;i<85;i++){
      const x=left+((i*173+Math.floor(s.cam*.12))%Math.ceil(right-left)),y=base-720+(i*101)%630
      dot(x,y,2+i%3,i%9===0?'#bcecff':'#fff6d0')
    }
    const earth=left+(right-left)*.78
    dot(earth,base-335,106,'#2763b9',4)
    dot(earth-31,base-367,36,'#7bd4a4');dot(earth+35,base-310,31,'#7bd4a4')
    dot(earth-13,base-284,21,'#9ae6af')
    for(let x=Math.floor(left/350)*350;x<right+350;x+=350)
      path([[x-160,base+75],[x,base-180-(Math.cos(x)*46)],[x+190,base+75]],'#454e7a')
  }
  if(key==='factory'){
    c.fillStyle='#a3b7d4d9';c.fillRect(left-80,base-3500,right-left+160,7000)
    for(let x=Math.floor(left/375)*375;x<right+375;x+=375){
      box(x+32,base-320,260,145,13,'#ccedfa',6)
      beam(x+162,base-320,x+162,base-175,'#8097bb',9)
      beam(x+32,base-248,x+292,base-248,'#8097bb',9)
      box(x,base-800,20,1500,4,'#6f82a8')
      box(x+96,base-420,142,15,7,'#fff2ac')
    }
  }
  if(key==='wind'){
    c.fillStyle='#ffd3854a';c.fillRect(left-80,base-2000,right-left+160,4000)
    for(let x=Math.floor(left/780)*780;x<right+780;x+=780)
      path([[x-440,base+80],[x-120,base-140],[x+15,base-151],[x+440,base+80]],'#d89962')
  }
}
function beaverArt(x,y){
  at(x,y,1,()=>{
    at(-55,-23,1,()=>box(-51,-18,91,36,17,'#825336',4),-.24)
    dot(0,-48,47,'#aa754a',5)
    dot(-25,-101,18,'#9c663e',4);dot(27,-101,18,'#9c663e',4)
    dot(0,-87,45,'#bd8b60',5)
    for(const d of [-17,17]){dot(d,-95,13,'white',3);dot(d+3,-95,6,ink)}
    dot(0,-74,25,'#e5bc8b',3);dot(0,-83,10,ink)
    box(-13,-65,26,20,3,'#fff3df',3);beam(0,-64,0,-47,ink,2)
    dot(-27,-9,16,'#8e5c3a');dot(27,-9,16,'#8e5c3a')
  })
}
function horseArt(x,y,coat='#c99670'){
  at(x,y,1,()=>{
    beam(-61,-79,-91,-33,'#79513e',21)
    for(const dx of [-42,42]){
      beam(dx,-65,dx+4,-13,coat,19);box(dx-9,-15,24,14,5,'#5e453e',3)
    }
    box(-68,-106,139,61,27,coat,5)
    path([[28,-84],[35,-154],[72,-166],[86,-105],[57,-83]],coat,5)
    box(36,-181,75,62,26,coat,5)
    path([[44,-164],[35,-198],[61,-184]],coat,4)
    path([[66,-180],[76,-204],[91,-175]],coat,4)
    box(78,-158,43,37,15,'#f1c99d',4)
    dot(82,-164,11,'white',3);dot(85,-164,5,ink);dot(106,-144,4,ink)
    beam(38,-174,31,-115,'#68473d',14)
  })
}
function hayBale(x,y){
  box(x-43,y-52,86,52,13,'#efc34a',4)
  for(let i=0;i<5;i++)beam(x-29,y-43+i*8,x+29,y-40+i*8,'#d99630',3)
  for(const d of [-23,23])box(x+d-4,y-52,8,52,2,'#9c7739')
}
function forestArt(left,right){
  for(const [a,b,id] of forestCrossings){
    if(b<left||a>right)continue
    const y=-Math.min(height(s,a),height(s,b))+60
    box(a,y,b-a,310,5,'#329fd0')
    for(let x=a+12;x<b-25;x+=53)box(x,y+18+Math.sin(x/60+s.time*3)*10,36,7,3,'#a8f3ff')
    if(has(id)){
      for(let x=a;x<b;x+=28){
        const py=-height(s,x)
        box(x,py+1,30,22,4,'#c18b55',3)
        if((x-a)%112===0)beam(x,py+22,x,py+110,'#754d35',12)
      }
    }else{
      const pivot=-height(s,a)
      at(a,pivot,1,()=>{
        box(0,-10,b-a,26,5,'#ca995c',5)
        for(let j=25;j<b-a;j+=33)beam(j,-10,j,14,'#815534',3)
      },-.91)
    }
    const p=a-450
    switchStand(p,has(id))
    beaverArt(a-120,-height(s,a-120))
  }
  if(right>13450)label('🏡',13850,-height(s,13850)-130,200)
}
function turbine(x,id){
  const y=-height(s,x)
  beam(x,y,x,y-245,'#cbdce3',26)
  beam(x,y,x,y-245,ink,4)
  at(x,y-245,1,()=>{
    for(let i=0;i<3;i++){
      c.rotate(2*Math.PI/3)
      path([[-13,0],[9,-106],[36,-115],[24,-39]],'#fff7d4',5)
    }
    dot(0,0,21,has(id)?'#80ed79':'#ffd05a',4)
  },s.time*(has(id)?2.9:.13))
  switchStand(x-100,has(id))
}
function windArt(left,right){
  for(const [p,id] of windPads){
    if(p+1100<left||p-1450>right)continue
    turbine(p-(id==='fan1'?1150:1250),id)
    const y=-height(s,p)
    box(p-125,y+4,250,25,7,has(id)?'#ffe55a':'#aebac7',4)
    for(let j=0;j<6;j++)label('❯',p-105+j*42,y-14,40,ink)
    if(has(id))for(let j=0;j<14;j++){
      const phase=(s.time*.7+j/14)%1
      beam(p-240+phase*760,y-54-(j%5)*28-phase*83,p-140+phase*760,y-54-(j%5)*28-phase*83,'#fff7c3bc',5)
    }
    sign(p-210,'🌬️',200)
  }
  if(right>14300){
    const x=14500,y=-height(s,x)
    label('🏠',x,y-115,205)
    if(has('power')){
      glow(x,y-192,155);dot(x,y-144,19,'#ffdf52',3)
    }
    switchStand(x+130,has('power'))
  }
}
function farmArt(left,right){
  for(let x=Math.floor(left/410)*410;x<right;x+=410){
    if(x<180||Math.abs(x-5800)<280)continue
    const y=-height(s,x)
    for(let j=0;j<2;j++)box(x+j*48,y-75,15,75,5,'#ce9b68',3)
    box(x,y-58,74,9,3,'#e9bd82',2)
  }
  if(right>2150&&left<3150&&!has('hitchhay')){
    const y=-height(s,2455)
    trailer(2455,y,'');hayBale(2410,y-70);hayBale(2500,y-70)
  }
  if(towingHay(s)){
    const x=s.x-244,y=-floorAt(s,x)
    beam(x+100,y-36,s.x-83,-s.y-28,ink,8)
    trailer(x,y,'');hayBale(x-45,y-70);hayBale(x+45,y-70)
  }
  if(right>5500&&left<6200){
    const x=5800,y=-height(s,x)
    beam(x-170,y,x-170,y-160,'#916139',18)
    beam(x+170,y,x+170,y-160,'#916139',18)
    if(!has('gate'))for(let d=40;d<=120;d+=40)beam(x-160,y-d,x+160,y-d,'#e6ac6b',15)
    else{
      beam(x-166,y-35,x-263,y-135,'#e6ac6b',15)
      beam(x+166,y-35,x+263,y-135,'#e6ac6b',15)
    }
  }
  if(right>9800&&left<10700){
    const y=-height(s,10100)
    horseArt(10330,y)
    if(has('unload'))for(let i=0;i<3;i++)hayBale(10030+i*80,y)
  }
  if(right>12500&&left<13200){
    const x=12700,y=-height(s,x)
    box(x-120,y-65,240,65,13,'#a8c9d8',5)
    if(has('water')){
      box(x-106,y-56,212,38,7,'#4abcff')
      for(let i=0;i<7;i++)beam(x-95+i*30,y-37,x-74+i*30,y-37,'#bdf6ff',4)
    }
    horseArt(x+240,y,'#b78865')
  }
  if(right>13700)label('🏡',14050,-height(s,14050)-125,180)
}
function toyPackage(x,y,color){
  box(x-53,y-84,106,84,8,color,5)
  box(x-8,y-84,16,84,2,'#fff1b4')
  label('★',x,y-43,48,ink)
}
function factoryArt(left,right){
  const stations=[[2900,'red','#ff6f6c'],[6700,'blue','#40bdf5'],[10000,'yellow','#ffcf4a']]
  for(const [x,id,color] of stations){
    if(x<left-250||x>right+250)continue
    const y=-height(s,x)
    box(x-135,y-300,270,85,16,'#526b91',6)
    box(x-112,y-278,224,21,10,color,3)
    beam(x-125,y-219,x-125,y,ink,13)
    beam(x+125,y-219,x+125,y,ink,13)
    if(!has(id))toyPackage(x,y-134,color)
    else{
      dot(x,y-243,31,'#88ed76',4);label('✓',x,y-244,35,ink)
    }
  }
  for(const [a,b,key] of factoryBelts){
    if(b<left||a>right)continue
    for(let x=Math.max(a,Math.floor(left/45)*45);x<Math.min(b,right+45);x+=45){
      const y=-height(s,x)
      box(x,y+3,47,27,6,'#5a789e',3)
      dot(x+23,y+17,11,'#c6e2ec',2)
      if(has(key))label('❯',x+20+(s.time*100)%40,y-10,24,'#fff3a8')
    }
  }
  if(!has('sort')){
    const x=s.x-252,y=-height(s,x)
    if(stations.some(([,id])=>has(id))){
      beam(x+102,y-37,s.x-84,-s.y-28,ink,8);trailer(x,y,'')
      stations.filter(([,id])=>has(id)).forEach(([,id,color],i)=>at(x-60+i*61,y-69,.65,()=>toyPackage(0,0,color)))
    }
  }else if(right>13000&&left<13700){
    const y=-height(s,13200)
    stations.forEach(([,id,color],i)=>toyPackage(13080+i*115,y,color))
    label('🎉',13200,y-190,90)
  }
  if(right>14400)label('🎁',14800,-height(s,14800)-115,165)
}
function moonArt(left,right){
  for(const p of [4800,6800,10800,13000]){
    if(p<left-400||p>right+400)continue
    for(let i=0;i<7;i++){
      const x=p-285+i*95
      dot(x,-height(s,x)+28,16+i%3*7,'#828ba9',3)
    }
  }
  for(const [x,id] of [[3900,'charge1'],[9850,'charge2']]){
    if(x<left-250||x>right+250)continue
    const y=-height(s,x),lit=has(id)
    box(x-70,y-225,140,225,16,'#d9e4ed',5)
    box(x-46,y-188,92,130,9,'#4e6587',4)
    for(let i=0;i<4;i++)box(x-35,y-85-i*25,70,18,4,lit?'#8dff7c':i===0?'#ffbc64':'#8294ad')
    label('🔋',x,y-245,65)
    at(x+135,y-155,1,()=>{
      box(-76,-46,152,92,5,'#356caf',4)
      for(let i=-50;i<=50;i+=25)beam(i,-43,i,42,'#9cd6ef',3)
      beam(-74,0,74,0,'#9cd6ef',3)
    },-.3)
    if(lit)glow(x,y-130,110)
  }
  if(right>14700){
    const x=15300,y=-height(s,x)
    box(x-145,y-12,290,30,6,'#8f9fba',5)
    const t=has('launch')?clamp((s.time-(s.launchAt??s.last))/2,0,1):0
    at(x+80*t,y-160-800*t*t,1,()=>{
      if(t>0&&t<1){
        path([[-36,51],[0,175+40*Math.sin(s.time*27)],[36,51]],'#ff954e')
        path([[-19,51],[0,123],[19,51]],'#fff397')
      }
      path([[-55,50],[-50,-67],[0,-147],[50,-67],[55,50]],'#f6f9ff',6)
      path([[-50,-67],[0,-147],[50,-67]],'#f47e59',4)
      dot(0,-35,28,'#8ed7ff',4)
      path([[-48,9],[-85,67],[-37,53]],'#f47e59',5)
      path([[48,9],[85,67],[37,53]],'#f47e59',5)
    })
  }
}
function drawExpedition(left,right){
  const key=s.pack.key
  if(key==='forest')forestArt(left,right)
  if(key==='wind')windArt(left,right)
  if(key==='farm')farmArt(left,right)
  if(key==='factory')factoryArt(left,right)
  if(key==='moon')moonArt(left,right)
}
