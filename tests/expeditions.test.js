const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const source=['levels','physics','friends','expeditions','save','game'].map(file=>fs.readFileSync('site/truck/'+file+'.js','utf8')).join('\n')
function run(body){
  vm.runInNewContext(source+'\nfunction show(next){mode=next}\n'+body,{
    assert,console,localStorage:{getItem:()=>null,setItem(){}},say(){},effect(){},
    pedals:()=>({right:true})
  })
}
test('expeditions: five new stable IDs and independent unlocks from a fresh profile',()=>run(`
  assert.equal(friendsEpisodes.length,8)
  assert.equal(expeditions.length,5)
  assert.deepEqual(Array.from(expeditions,e=>e.n),[15,16,17,18,19])
  assert.equal(unlocked(expeditions[0]),true)
  assert.equal(unlocked(expeditions[1]),false)
  assert.equal(unlocked(friendsEpisodes[0]),false)
  for(const e of expeditions){
    assert.ok(unlocked(e))
    start(e.n)
    for(let i=0;i<18000&&mode==='ride';i++){
      if(e.key==='moon'&&e.goals.some(([x])=>x-s.x>220&&x-s.x<245))ability()
      if(nextPoint()?.icon&&s.x>=nextPoint().x)ability()
      step()
    }
    assert.equal(mode,'win',e.id+': '+s.x)
    assert.ok(data.badges.includes(e.id))
    assert.equal(data.stars.filter(id=>id.startsWith(e.id+':')).length,3,e.id)
    data=decode(JSON.stringify(data))
    assert.equal(data.completed,0)
    assert.equal(data.spring,false)
    assert.equal(data.trip,null)
    assert.equal(unlocked(friendsEpisodes[0]),false)
  }
  assert.equal(data.badges.length,5)
`))
test('expeditions: actions arm from approach and restore from the completed checkpoint',()=>run(`
  const e=expeditions[0]
  start(e.n)
  for(let i=0;i<10000&&nextPoint().key!=='bridge1';i++)step()
  for(let i=0;i<10000&&s.x<nextPoint().x-140;i++)step()
  assert.equal(action(),'🌉')
  assert.equal(has('bridge1'),false)
  ability()
  assert.equal(s.armed,'bridge1')
  for(let i=0;i<1000&&!has('bridge1');i++)step()
  assert.equal(has('bridge1'),true)
  assert.ok(height(s,4600)>-100)
  data=decode(JSON.stringify(data))
  start(e.n,data.trip)
  assert.ok(has('bridge1'))
  assert.equal(s.x,3750)
  assert.equal(nextPoint().key,'cross1')
`))
test('expeditions: bridge, wind pads, trailer, conveyor and low gravity have real physics',()=>run(`
  start(expeditions[0].n)
  assert.ok(height(s,4500)<-180)
  s.done.add('bridge1')
  assert.ok(height(s,4500)>-100)
  start(expeditions[1].n)
  s.done.add('fan1');s.x=4600;s.ground=true;s.v=230
  expeditionStep(4590)
  assert.equal(s.ground,false);assert.equal(s.vy,420);assert.ok(s.v>=485)
  start(expeditions[2].n)
  assert.equal(towingHay(s),false);s.done.add('hitchhay');assert.equal(towingHay(s),true)
  s.done.add('unload');assert.equal(towingHay(s),false)
  start(expeditions[3].n)
  assert.equal(onFactoryBelt(s,3800),false);s.done.add('red');assert.equal(onFactoryBelt(s,3800),true)
  start(expeditions[4].n)
  assert.equal(moonGravity(s),510);assert.equal(moonGravity({}),880)
`))
test('expeditions: legacy friend badges and stars survive alongside the new series',()=>run(`
  const old={...fresh(),completed:4,spring:true,badges:['friends_train'],stars:['1:1','friends_train:1'],
    trip:{id:'friends_carwash',n:8,flag:2200,done:['start']}}
  const restored=decode(JSON.stringify(old))
  assert.equal(restored.completed,4)
  assert.equal(restored.stars.length,2)
  assert.equal(restored.trip.id,'friends_carwash')
  assert.equal(restored.trip.flag,2200)
  assert.equal(restored.badges[0],'friends_train')
  old.badges.push(expeditions[0].id);old.stars.push(goalId(expeditions[0],0))
  assert.equal(decode(JSON.stringify(old)).stars.length,3)
`))
