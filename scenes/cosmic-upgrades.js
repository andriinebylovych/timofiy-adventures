'use strict';

(() => {
  const modules = {
    lightning: { name:'Блискавка', icon:'⚡', interval:[2.4,2,1.65], jumps:[2,3,4] },
    missiles: { name:'Самонавідні ракети', icon:'🚀', interval:[1.7,1.35,1.05] },
    bounce: { name:'Рикошет', icon:'↗', interval:[1.9,1.55,1.2] },
    satellites: { name:'Помічники', icon:'🛸', interval:[1.2,.98,.8] }
  };
  const giant = { duration:10, repeat:120, damage:2.15, interval:.86, scale:1.85 };
  const validModule = value => value == null || Object.hasOwn(modules,value.id) &&
    Number.isInteger(value.rank) && value.rank >= 1 && value.rank <= 3;
  const rewards = {
    shield: {name:'Стартовий щит',icon:'🛡',duration:9},
    recharge: {name:'Швидка суперсила',icon:'✦',duration:8}
  };
  const comboSpecs = {
    rocketArc: { ids:['missiles','lightning'], icon:'🚀⚡', name:'Грозові ракети', range:145, jumps:2 },
    orbitBounce: { ids:['satellites','bounce'], icon:'🛸↗', name:'Стрибучі помічники' },
    orbitArc: { ids:['satellites','lightning'], icon:'🛸⚡', name:'Грозова орбіта', interval:2.7, radius:24 }
  };
  const rank = (collection,id) => collection?.[id] ?? 0;
  const combos = collection => Object.keys(comboSpecs).filter(key =>
    comboSpecs[key].ids.every(id => rank(collection,id) > 0));
  const validCollection = value => value == null || typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([id,n]) => Object.hasOwn(modules,id) && Number.isInteger(n) && n >= 0 && n <= 3);
  const migrate = item => validModule(item) && item ? { [item.id]:item.rank } : {};
  function options(stage,current,random = Math.random) {
    if (stage === 0 && !Object.values(current ?? {}).some(Boolean)) return ['missiles','satellites'];
    const ids = Object.keys(modules).filter(id => rank(current,id) < 3);
    if (ids.length < 2) return ids.length ? ids : Object.keys(rewards);
    return [ids.splice(Math.floor(random()*ids.length),1)[0],ids[Math.floor(random()*ids.length)]];
  }
  function choose(current,id) {
    if (!Object.hasOwn(modules,id)) return current;
    return { ...current,[id]:Math.min(3,rank(current,id)+1) };
  }
  function satellites(player,time) {
    return [-1,1].map(side => ({
      x:player.x+side*(78+Math.cos(time*4)*13),
      y:player.y+side*Math.sin(time*4)*27
    }));
  }
  Cartoon.cosmicUpgrades = { modules,giant,rewards,comboSpecs,combos,rank,validCollection,migrate,options,choose,satellites };
})();
