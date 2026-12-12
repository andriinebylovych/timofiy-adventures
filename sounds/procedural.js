'use strict';

(() => {
  const presets = {
    step: [[96,36,.23,'triangle',.45],[185,80,.11,'square',.11]],
    engine: [[68,140,.9,'sawtooth',.14]],
    transform: [[82,340,.28,'sawtooth',.2],[490,104,.33,'square',.18,.29],[165,780,.43,'triangle',.25,.62],[630,290,.12,'triangle',.22,1.06]],
    hit: [[186,46,.27,'sawtooth',.34],[700,110,.11,'triangle',.24]],
    energy: [[240,980,.45,'sine',.29],[360,1250,.42,'triangle',.12,.14]],
    flash: [[960,1480,.16,'sine',.25]],
    mechanism: [[260,91,.17,'square',.17],[420,130,.11,'triangle',.23,.15]]
  };
  for (const [id,notes] of Object.entries(presets)) Cartoon.sounds.add(id, notes);
})();
