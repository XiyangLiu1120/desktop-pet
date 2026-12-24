(async () => {
  const c = await window.petHost.character(); if (!c) return;
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  for (const o of [c, c.person, ...(c.petHead ? [c.petHead] : []), ...Object.values(c.poses)]) for (const k of ['open', 'none', 'chin', 'closed', 'badge']) if (typeof o[k] === 'string') o[k] = await image(o[k]);
  const $ = id => document.getElementById(id); PetEngine({ cv: $('scene'), menu: $('menu'), acts: $('acts'), page: true }).load(c);
})();
