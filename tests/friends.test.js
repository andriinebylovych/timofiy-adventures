const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const source=['levels','physics','friends','expeditions','save','game'].map(file=>fs.readFileSync('site/truck/'+file+'.js','utf8')).join('\n')
function run(body){
  vm.runInNewContext(source+'\n'+body,{
    assert,console,localStorage:{getItem:()=>null,setItem(){}},say(){},effect(){},
    pedals:()=>({right:true})
  })
}
test('friends: drive each route with pedals, restore every step and replay without duplicate rewards',()=>run(`
  function show(next){mode=next}
  data.completed=3
  for(const e of episodes){
    assert.ok(unlocked(e))
    for(const replay of [false,true]){
      start(e.n)
      let count=0
      for(let i=0;i<36000&&mode==='ride';i++){
        if(nextPoint()?.icon&&s.x>=nextPoint().x)ability()
        step()
        if(count!==s.done.size){
          count=s.done.size
          if(!replay){
            data=decode(JSON.stringify(data))
            start(e.n,data.trip)
            assert.equal(s.done.size,count,e.id)
          }
        }
      }
      assert.equal(mode,'win',e.id+': '+s.x+' '+count)
      assert.equal(s.reward,!replay)
      assert.equal(data.badges.filter(id=>id===e.id).length,1)
      assert.equal(new Set(data.stars).size,data.stars.length)
    }
  }
`))
