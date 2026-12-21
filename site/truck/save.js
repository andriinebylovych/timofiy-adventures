const saveKey='monster-trip-v1'
const fresh=()=>({version:1,completed:0,stars:[],color:0,spring:false,sound:true,trip:null})
function decode(raw,onError=()=>{}){
  if(raw===null)return fresh()
  try{
    const a=JSON.parse(raw),t=a.trip
    const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
    if(a.version!==1||!int(a.completed,6)||!int(a.color,3)||
      typeof a.sound!=='boolean'||typeof a.spring!=='boolean'||(a.spring&&a.completed<2)||
      !Array.isArray(a.stars)||!a.stars.every(id=>/^[1-6]:[0-2]$/.test(id))||
      t!==null&&(!int(t.n,Math.min(6,a.completed+1))||!t.n||!checkpoints(t.n).includes(t.flag)||
      !['start','wheel','hook','done'].includes(t.mission)||
      t.mission==='wheel'&&t.n!==3||t.mission==='hook'&&t.n!==4||
      t.mission==='start'&&t.flag>({2:19100,3:13300,4:17900,5:18000}[t.n]??finish))) throw Error()
    a.stars=[...new Set(a.stars)]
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
  try{localStorage.setItem(saveKey,JSON.stringify(data))}
  catch{warning()}
}
function warning(){document.querySelector('#warning').textContent='Прогрес не зберігається'}
