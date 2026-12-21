// One-based IDs: title, map illustration, mission badge, surface, soil, star positions.
const tracks=[
  null,
  ['Перша поїздка','🏡','🏁','#8ed455','#478947',[3500,12900,23900]],
  ['Іграшкове звалище','🚗','💥','#efa44a','#995e49',[5200,11400,24900]],
  ['Стрибучий каньйон','🏜️','🛞','#ffad60','#bf5741',[3850,15200,23200]],
  ['Багнюка й рятувальник','🌲','🪝','#7fc752','#795039',[4100,12900,25500]],
  ['Поїздка на автовозі','🚛','🚚','#7bced2','#486383',[5100,15300,25100]],
  ['Самоскид-Буркотун','🚧','🔧','#fac347','#945441',[4800,12800,23900]]
]
const colors=['#ff5040','#1dacff','#ae6aff','#65cd36']
const dumps=[6150,13700,21700]
// The load is deposited before the player reaches it and stays when reversing.
function pile(s,i){
  return clamp(((s.farthest??0)-dumps[i]+485)/230,0,1)
}
const muddy=x=>x%4700>3050 && x%4700<3930 || Math.abs(x-17800)<280
const fork=[[10200,0],[10900,165],[11900,165],[12600,0]]
function terrain(s,x){
  const n=s.n
  const waves=(Math.sin(x/260)*30+Math.cos(x/97)*10)*clamp(Math.min(x,finish-400-x)/500,0,1)
  if(n===5 && x>7900 && x<19600) return waves*clamp((Math.abs(x-13750)-5250)/500,0,1)
  if(n===2 && x>=10200 && x<=12600 && s.upper) return waves+profile(fork,x)
  if(n===6) return waves+dumps.reduce((h,d,i)=>h+pile(s,i)*Math.max(0,105-Math.abs(x-d)*.45),0)
  const p=x%4700
  if(n===3 && x<27600) return waves+profile([[2400,0],[2700,55],[2730,55],[2770,-64],[3000,-64],[3300,0]],p)
  if(n===4) return waves+(p>1400&&p<2500?Math.sin((p-1400)*Math.PI/1100)*45:0)
  if(n===2 && Math.abs(x-19100)<250) return waves+Math.max(0,65-Math.abs(x-19100)*.38)
  return waves+profile([[2010,0],[2270,76],[2310,76],[2520,0]],p)
}
const flags=[0,5800,8720,10100,12500,14800,17300,20500,26400]
function checkpoints(n){
  return n===5?flags:[0,5800,11600,17200,23000,26700]
}
function obstacles(n){
  const list=[]
  for(let i=0;i<6;i++){
    if(n===5 && i>=2 && i<=3)continue
    for(const offset of [950,3580]){
      const x=i*4700+offset
      if(n===1||n===2||n===5) list.push({x,type:n===2&&offset===950?'tire':'box'})
    }
  }
  if(n===2)for(const x of [4200,8750,16100,19100,22200,26600])list.push({x,type:'toy'})
  return list
}
