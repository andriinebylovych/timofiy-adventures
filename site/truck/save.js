const saveKey='monster-trip-v1'
const fresh=()=>({version:2,completed:0,stars:[],badges:[],color:0,spring:false,sound:true,voice:true,music:false,trip:null})
function decode(raw,onError=()=>{}){
  if(raw===null)return fresh()
  try{
    const a=JSON.parse(raw),t=a.trip
    // Old checkpoints may be outside the shorter routes. Keep mission and rewards.
    if(a.version===1){
      if(t&&Number.isInteger(t.n)&&tracks[t.n]&&Number.isFinite(t.flag)){
        const flags=checkpoints(t.n)
        t.flag=flags.filter(x=>x<=t.flag).pop()??flags[0]
      }
      a.version=2
    }
    const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
    if(a.version!==2||!int(a.completed,6)||!int(a.color,3)||
      typeof a.sound!=='boolean'||typeof a.spring!=='boolean'||(a.spring&&a.completed<2)||
      !Array.isArray(a.stars)||
      t!==null&&!t.id&&(!int(t.n,Math.min(6,a.completed+1))||!t.n||!checkpoints(t.n).includes(t.flag)||
      !['start','wheel','hook','done'].includes(t.mission)||
      t.mission==='wheel'&&t.n!==3||t.mission==='hook'&&t.n!==4||
      t.mission==='start'&&t.flag>({2:14300,3:14700,4:17900,5:18000}[t.n]??ends[t.n]))) throw Error()
    a.voice=a.voice??a.sound
    a.music=a.music===true
    readPack(a)
    if(t&&!t.id){
      if(t.n===3&&t.mission==='wheel'&&t.flag>19000)t.flag=15800
      t.events=Array.isArray(t.events)?t.events.filter(id=>typeof id==='string'):[]
      t.upper=t.upper===true
    }
    a.stars=[...new Set(a.stars.filter(id=>typeof id==='string'&&(/^[1-6]:[0-2]$/.test(id)||episodes.some(e=>[0,1,2].some(i=>id===goalId(e,i))))))]
    return a
  }catch{onError();return fresh()}
}
function collect(a,id){
  if(!a.stars.includes(id))a.stars.push(id)
}
function complete(a,n){
  a.completed=Math.max(a.completed,n)
  a.trip=null
}
function loadGame(){
  try{return decode(localStorage.getItem(saveKey),()=>{document.querySelector('#warning').textContent='Пошкоджене збереження · нова гра'})}
  catch{warning();return fresh()}
}
function save(){
  if(data.preview)return
  try{localStorage.setItem(saveKey,JSON.stringify(data))}
  catch{warning()}
}
function warning(){document.querySelector('#warning').textContent='Прогрес не зберігається'}
