'use strict';

globalThis.Cartoon = (() => {
  function registry() {
    const components = new Map();
    return {
      add(id, component) {
        if (components.has(id)) throw new Error('Duplicate component: ' + id);
        components.set(id, component);
      },
      get(id) { return components.get(id); },
      has(id) { return components.has(id); }
    };
  }

  return Object.fromEntries(
    ['characters', 'backgrounds', 'animations', 'effects', 'sounds', 'scenes'].map(name => [name, registry()])
  );
})();
