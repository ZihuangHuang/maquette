/* begin.js: opens the first house as soon as what a house needs has arrived. The menu, the reader and the studio follow a moment
   later; app.js then takes over what is standing here. */
const Begin = (() => {
  const tr = Words.t, PLACE = 'maquette.place', nap = ms => new Promise(r => setTimeout(r, ms)), fresh = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // A sample is taken from this version of the app, so it is never an old copy. Its name follows the language.
  const named = p => { const q = Homes.find(h => (!p.sample || h.id === p.sample) && Words.both(h.title).includes(p.title)); return q ? tr(q.title) : p.title; };
  const example = q => ({ title: tr(q.title), D: structuredClone(q.D), sample: q.id, hour: q.hour ?? null, style: q.style || 'quiet' });
  const kept = () => { try { const p = JSON.parse(localStorage.getItem(Home.KEY)); if (!p?.D?.floors) return null; const q = p.sample && Homes.find(h => h.id === p.sample); return q ? { ...p, D: structuredClone(q.D), title: named(p) } : p.sample ? null : p; } catch { return null; } };
  // what to open: the house of last time, or a sample. One that was begun and never finished is built more gently; after three times something lighter
  const choose = () => { let p = kept() || example(Homes[0]); if (Home.tries(p)) Care.cut('end'); if (Home.tries(p) > 2 && !p.sample) p = example(Homes[0]); return Home.tries(p) > 2 ? null : p; };

  let P = null, going = null, error = null, asked = false; const late = () => { asked = true; Home.say('One moment, this part is still arriving…', 1); };
  const hooks = { own: p => { delete p.sample; p.id = fresh(); }, bring: late, fix: late, menu: () => { asked = true; return [Viewer.el('p', { class: 'h-wait', text: tr('One moment, this part is still arriving…') })]; } };
  // false: what was open last time needs the whole app
  function go() { let place = ''; try { place = localStorage.getItem(PLACE); } catch {} if (place === 'studio') return false; P = choose(); if (!P) return false; going = Home.open({ seen: false, ...P }, hooks).catch(e => { console.error(e); error = e; }); return true; }
  // resolves once the first picture has come to rest, so that nothing stutters while the rest of the app is put in place
  async function rest() { const t = performance.now(); let still = 0; while (!asked && !error && still < 3 && performance.now() - t < 12000) { await nap(120); still = Home.house && Home.calm ? still + 1 : 0; } }
  return { go, rest, choose, example, named, fresh, get P() { return P; }, get going() { return going; }, get error() { return error; }, get asked() { return asked; } };
})();
