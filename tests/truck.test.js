const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function run(code) {
  const sources = ['levels','physics','save','game'].map(file =>
    fs.readFileSync('site/truck/' + file + '.js','utf8')).join('\n');
  vm.runInNewContext(sources + '\n' + code, {
    assert, localStorage:{getItem:()=>null,setItem(){}}, effect(){},
    keys:{right:true}, pedals(){return this?.keys || {right:true}},
  });
}
test('truck: unlocks, unique stars and recovery',()=>run(`
  for(const raw of ['{','null','{}','{"version":1,"trip":42}'])assert.equal(decode(raw).completed,0)
  collect(data,'1:0');collect(data,'1:0')
  complete(data,1);complete(data,2);complete(data,1)
  assert.equal(data.stars.length,1);assert.equal(data.completed,2)
  data.trip={n:3,flag:14000,mission:'wheel'}
  assert.equal(decode(JSON.stringify(data)).trip.mission,'wheel')
`))
test('truck: carrier follows, jumps and recovers in deck coordinates',()=>run(`
  const a={n:5,flag:10100,scroll:0,rear:1,front:0,roll:0}
  restore(a)
  for(let i=0;i<1440;i++)drive(a,{},effect)
  assert.equal(a.x,10100);assert.ok(a.scroll>750)
  let airborne=false
  for(let i=0;i<2400;i++){
    drive(a,{right:true},effect)
    if(a.x>14130&&a.x<14230&&!a.ground)airborne=true
  }
  assert.ok(airborne&&a.ground&&a.x>14900)
  a.flag=14800;a.y=-210;a.ground=false
  drive(a,{},effect);assert.equal(a.x,14800);assert.equal(a.y,290);assert.ok(a.scroll>1900)
`))
test('truck: all missions reachable with pedals and actions',()=>run(`
  function show(next){mode=next}
  for(const n of [1,4]){
    start(n)
    for(let i=0;i<24000&&mode==='ride';i++){
      if(action()==='🔧'||action()==='🪝'||s.n===3&&s.x%4700>2480&&s.x%4700<2550)ability()
      step()
    }
    assert.equal(mode,'win',n+': '+s.x+' '+s.mission)
    assert.equal(data.completed,n+2);assert.ok(s.n===n+2)
  }
`))
test('truck: braking beats gas, reverse waits, a rollover resets',()=>run(`
  const a={n:1,flag:0,roll:0}
  restore(a,500)
  for(let i=0;i<120;i++)drive(a,{right:true},effect)
  for(let i=0;i<65;i++)drive(a,{right:true,left:true},effect)
  assert.equal(a.v,0)
  for(let i=0;i<80;i++)drive(a,{left:true},effect)
  assert.ok(a.v<0)
  a.angle=3
  for(let i=0;i<190;i++)drive(a,{},effect)
  assert.equal(a.flip,0);assert.ok(Math.abs(a.angle)<.3)
`))
test('truck: resume wheel, tow and repair states; replay preserves rewards',()=>run(`
  function show(next){mode=next}
  data.completed=6
  for(const [n,flag,mission] of [[3,14000,'wheel'],[4,17200,'hook'],[6,5050,'done']]){
    data.trip={n,flag,mission}
    start(n,decode(JSON.stringify(data)).trip)
    assert.equal(s.x,flag);assert.equal(s.mission,mission)
    for(let i=0;i<14000&&mode==='ride';i++){if(action()==='🔧')ability();step()}
    assert.equal(mode,'win');assert.equal(s.reward,false)
  }
`))
test('truck: first ride jumps immediately and chains three short stages',()=>run(`
  function show(next){mode=next}
  start(1)
  assert.equal(data.spring,false)
  ability();step()
  assert.ok(s.vy>0&&!s.ground)
  const vy=s.vy
  ability();assert.equal(s.vy,vy)
  let jumps=0
  for(let i=0;i<8000&&mode==='ride';i++){
    const ground=s.ground
    step()
    if(s.n===1&&ground&&!s.ground)jumps++
  }
  assert.ok(jumps>=4);assert.equal(mode,'win');assert.equal(s.n,3)
  assert.ok(data.spring);assert.equal(data.completed,3)
`))
test('truck: legacy saves keep stars and resume inside the shortened stage',()=>run(`
  const old={...fresh(),version:1,completed:2,stars:['1:1'],trip:{n:3,flag:23000,mission:'wheel'}}
  const a=decode(JSON.stringify(old))
  assert.equal(a.trip.flag,15800);assert.equal(a.trip.mission,'wheel')
  assert.equal(a.stars[0],'1:1')
`))
test('truck: holding gas keeps accelerating, taps add thrust and release slows',()=>run(`
  const a={n:5,flag:10100,scroll:0,roll:0}
  restore(a)
  const speed=[]
  for(let second=0;second<7;second++){
    for(let i=0;i<120;i++)drive(a,{right:true},effect)
    speed.push(a.v)
  }
  assert.ok(speed.every((v,i)=>!i||v>speed[i-1]))
  assert.ok(speed[6]>speed[0]*2)
  drive(a,{},effect)
  assert.ok(a.v<speed[6])
  drive(a,{right:true},effect)
  assert.ok(a.v>speed[6]+40)
  for(let i=0;i<600;i++){
    drive(a,{right:i%45!==0},effect)
    assert.ok(a.v<=topSpeed)
  }
`))
