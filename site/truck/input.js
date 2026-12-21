const held=new Map()
function clearInput(){held.clear()}
function pedals(){
  const actions=[...held.values()]
  return {left:actions.includes('left'),right:actions.includes('right')}
}
for(const button of document.querySelectorAll('[data-drive]')){
  button.onpointerdown=e=>{
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    held.set(e.pointerId,button.dataset.drive)
    if(button.dataset.drive==='action') ability()
  }
  button.onlostpointercapture=button.onpointerup=e=>held.delete(e.pointerId)
  button.onpointercancel=clearInput
}
onkeydown=e=>{
  if(mode!=='ride'&&mode!=='pause') return
  const key={ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',Space:'action',Escape:'pause',KeyP:'pause'}[e.code]
  if(!key)return
  e.preventDefault()
  if(e.repeat)return
  if(key==='pause') show(mode==='ride'?'pause':'ride')
  else if(mode==='ride'){
    held.set(e.code,key)
    if(key==='action') ability()
  }
}
onkeyup=e=>held.delete(e.code)
function interrupt(){
  clearInput()
  if(mode==='ride') show('pause')
}
onblur=interrupt
document.onvisibilitychange=()=>{if(document.hidden) interrupt()}
onresize=()=>{
  clearInput()
  if(innerHeight>innerWidth)interrupt()
}
