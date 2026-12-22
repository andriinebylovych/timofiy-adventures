let audio,motor,gain,voices=0
function unlock(){
  if(!data.sound||!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    motor=audio.createOscillator();gain=audio.createGain()
    motor.type='triangle';gain.gain.value=0
    motor.connect(gain).connect(audio.destination);motor.start()
  }
  audio.resume()
}
function motorTone(){
  if(!audio)return
  const v=mode==='ride'&&data.sound?Math.abs(s.v):0
  motor.frequency.value=47+v*.24
  gain.gain.value=Math.min(.036,v*.0001)
}
function effect(name){
  if(!audio||!data.sound||voices>=4)return
  const notes={horn:[390,490],win:[392,494,587,784],crush:[122,74],land:[73],jump:[321,650],star:[880,1320],flag:[690]}[name]
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.type=name==='crush'?'sawtooth':'sine'
  notes.forEach((hz,i)=>o.frequency.setValueAtTime(hz,t+i*.12))
  g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,t+.14*notes.length)
  o.connect(g).connect(audio.destination);voices++;o.onended=()=>voices--
  o.start();o.stop(t+.15*notes.length)
}
