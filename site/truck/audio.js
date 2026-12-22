let audio,motor,gain,voices=0
function unlock(){
  if(!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    motor=audio.createOscillator();gain=audio.createGain()
    motor.type='triangle';gain.gain.value=0
    motor.connect(gain).connect(audio.destination);motor.start()
  }
  if(mode!=='pause')audio.resume()
}
function motorTone(){
  if(!audio)return
  const v=mode==='ride'&&data.sound?Math.abs(s.v):0
  motor.frequency.value=47+v*.24
  gain.gain.value=Math.min(.036,v*.0001)*(talking && data.voice ? .18 : 1)
  melody()
}
function effect(name){
  if(!audio||!data.sound||voices>=4)return
  const notes={water:[260,110,180,95],bridge:[523,659,784,1046],horn:[390,490],win:[392,494,587,784],crush:[122,74],land:[73],jump:[321,650],star:[880,1320],flag:[690]}[name]
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.type=name==='crush'?'sawtooth':'sine'
  notes.forEach((hz,i)=>o.frequency.setValueAtTime(hz,t+i*.12))
  g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,t+.14*notes.length)
  o.connect(g).connect(audio.destination);voices++;o.onended=()=>voices--
  o.start();o.stop(t+.15*notes.length)
}

// Each production HTML contains this whole bank. Verify decoding before
// reporting readiness, even if the user has not enabled playback yet.
const clips=JSON.parse(document.querySelector('#clips')?.textContent||'{}')
const caption=document.querySelector('#caption')
const buffers=new Map(), lastPlayed=new Map()
let talking=null,lastReaction=-Infinity,beat=0,nextBeat=0
async function decodeBank(){
  try{
    if(!document.querySelector('#clips')&&location.protocol!=='file:'){
      Object.assign(clips,await (await fetch('./voices.json')).json())
    }
    if(!Object.keys(clips).length)return false
    const decoder=new OfflineAudioContext(1,1,24000)
    for(const [id,clip] of Object.entries(clips)){
      const bytes=clip.audio
        ? Uint8Array.from(atob(clip.audio),ch=>ch.charCodeAt(0)).buffer
        : await (await fetch('../../'+clip.path)).arrayBuffer()
      const buffer=await decoder.decodeAudioData(bytes)
      if(buffer.duration<.3)return false
      buffers.set(id,buffer)
    }
    return true
  }catch{return false}
}
let bankReady=decodeBank()
function melody(){
  if(!data.music||mode!=='ride'||audio.currentTime<nextBeat)return
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.frequency.value=[262,330,392,494,440,392,330,294,262,330,440,523,494,392,330,294][beat++%16]
  g.gain.setValueAtTime(talking && data.voice ? .002 : .012,t)
  g.gain.exponentialRampToValueAtTime(.0001,t+.34)
  o.connect(g).connect(audio.destination);o.start();o.stop(t+.36)
  nextBeat=t+.37
}
function silence(){
  if(talking?.source){
    talking.source.onended=null
    talking.source.stop()
  }
  talking=null
  caption.hidden=true
}
function syncAudio(){
  if(mode==='pause'||document.hidden){
    if(talking?.clip.priority<3)silence()
    caption.hidden=true
    audio?.suspend()
    return
  }
  if(mode!=='ride'||talking?.audible!==undefined&&talking.audible!==data.voice)silence()
  if(talking)caption.hidden=false
  audio?.resume()
  motorTone()
}
async function say(id,reply){
  const clip=clips[id]
  if(!clip||!audio||document.hidden||mode==='pause')return
  const t=audio.currentTime
  if(t-(lastPlayed.get(id)??-Infinity)<30)return
  if(clip.category==='reaction'&&t-lastReaction<8)return
  if(talking&&talking.clip.priority>=clip.priority&&id!=='hero_finish'&&
    !['hero_wheel','friend_thanks','carrier_hello','dump_call'].includes(id))return
  silence()
  const line=talking={clip,id,audible:data.voice}
  lastPlayed.set(id,t)
  if(clip.category==='reaction')lastReaction=t
  if(!buffers.has(id))await bankReady
  if(talking!==line)return
  caption.textContent=({hero:'🛻',friend:'🚕',carrier:'🚛',dump:'🚚'})[clip.role]+' '+clip.text
  caption.hidden=mode==='pause'||document.hidden
  const buffer=buffers.get(id)
  if(!buffer){
    silence()
    document.querySelector('#warning').textContent='Не вдалося відтворити голос'
    return
  }
  const source=line.source=audio.createBufferSource()
  source.buffer=buffer
  if(data.voice)source.connect(audio.destination)
  source.onended=()=>{
    if(talking!==line)return
    talking=null;caption.hidden=true
    if(reply&&mode==='ride')say(reply)
  }
  source.start()
}
