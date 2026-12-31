// One-based IDs: title, map illustration, mission badge, surface, soil, star positions.
const tracks=[
  null,
  ['Перша поїздка','🏡','🏁','#8ed455','#478947',[3200,7170,11500]],
  ['Іграшкове звалище','🚗','💥','#efa44a','#995e49',[3050,11400,13500]],
  ['Стрибучий каньйон','🏜️','🛞','#ffad60','#bf5741',[12650,21100,24200]],
  ['Багнюка й рятувальник','🌲','🪝','#7fc752','#795039',[16500,17520,19000]],
  ['Поїздка на автовозі','🚛','🚚','#7bced2','#486383',[10500,14350,16700]],
  ['Самоскид-Буркотун','🚧','🔧','#fac347','#945441',[1300,3100,4800]]
]
const colors=['#ff5040','#1dacff','#ae6aff','#65cd36']
const dumps=[1350,3050,4650]
// The load is deposited before the player reaches it and stays when reversing.
function pile(s,i){
  return clamp(((s.farthest??0)-dumps[i]+485)/230,0,1)
}
const muddy=x=>x%4700>3050 && x%4700<3930 || Math.abs(x-17800)<280
const fork=[[10200,0],[10900,165],[11900,165],[12600,0]]
function terrain(s,x){
  const n=s.n
  const waves=(Math.sin(x/260)*30+Math.cos(x/97)*10)*clamp(Math.min(x,ends[n]-300-x)/500,0,1)
  if(n===5 && x>7900 && x<19600) return waves*clamp((Math.abs(x-13750)-5250)/500,0,1)
  if(n===2 && x>=10200 && x<=12600 && s.upper) return waves+profile(fork,x)
  if(n===6) return waves+dumps.reduce((h,d,i)=>h+pile(s,i)*Math.max(0,[86,127,104][i]-Math.abs(x-d)*[.55,.42,.32][i]),0)
  const p=x%4700
  if(n===3 && x<23200) return waves+profile([[2400,0],[2700,55],[2730,55],[2770,-64],[3000,-64],[3300,0]],p)
  if(n===4) return waves+(p>1400&&p<2500?Math.sin((p-1400)*Math.PI/1100)*45:0)
  if(n===2 && Math.abs(x-14300)<250) return waves+Math.max(0,65-Math.abs(x-14300)*.38)
  for(const lip of ramps[n]){
    if(x>=lip-240&&x<=lip+180)return waves+profile([[-240,0],[-20,83],[0,83],[180,0]],x-lip)
  }
  return waves
}

// Retain the six scenery IDs and local landmarks, but chain them in two rides.
const adventures=[
  {title:'Стрибки та пригоди',first:1},
  {title:'Великий порятунок',first:4}
]
const firstStage=n=>n<=3?1:4
const ends=[0,15100,14900,25300,19500,18900,8000]
const flags=[[],[0,1900,5900,10500,13700],[0,4800,9500,12650],[11900,14000,15800,19400,22000],
  [15500,17200],[8500,10100,12500,14800,17300],[0,2450,5050]]
const checkpoints=n=>flags[n]
const ramps=[[],[690,3250,4650,6940,8990,10700,12000,14300],[1160,3140,5750,13050,13800],[24100],[],[18450],[]]
function progress(n,x){
  const first=firstStage(n)
  let distance=0,total=0
  for(let i=first;i<first+3;i++){
    const length=ends[i]-flags[i][0]
    total+=length
    distance+=i<n?length:i===n?x-flags[i][0]:0
  }
  return Math.floor(distance*100/total)
}
function obstacles(n){
  const list=[]
  const groups=[[],[290,1020,1550,2920,3810,5290,5910,7810,8500,9620,10180,11380,12600,13800,14830],[460,1820,2700,3750,5300,6980,8070,9100,12800,13400],
    [12480,13600,14500,15650,17300,18100,19700,21600,23200,24800],[15950,16850,18800],
    [9740,10600,11400,12400,13200,15100,16100,17000,18400],[540,2110,3800]]
  for(const [i,x] of groups[n].entries()){
    for(let j=0;j<2+i%2;j++)list.push({x:x+j*69,type:n===2&&i%2?'tire':'box'})
  }
  if(n===2)for(const x of [770,2320,4380,6260,7600,13200,14300])list.push({x,type:'toy'})
  if(n===1)list.push({x:2380,type:'tower'},{x:7160,type:'bus'})
  return list
}

// [start, end, elevation]. Pairs leave a gap for a second jump.
const highRoutes={
  1:[[960,1770,170],[1990,2630,188],[3520,4250,172],[4930,5650,175],[7200,8000,175],[8240,8740,185],[9270,10060,170],[10980,11700,178]],
  2:[[1440,2200,170],[3430,4210,175],[6030,6830,170],[7060,7840,188]],
  3:[[13200,13850,170],[16100,16900,170],[17150,17800,182],[20100,20800,168]],
  4:[[16000,16750,175],[18400,19100,170]],
  6:[[680,1160,202],[2260,2820,212],[3940,4440,205]]
}
const skyRoads=state=>highRoutes[state.n]??[]
