// 画面和外壳（src/）之间的接口：window.petHost。外壳用 petEmit 往画面里送键鼠和命令
(() => {
  const call = (name, args) => window.__TAURI_INTERNALS__.invoke(name, args), heard = {};
  window.petEmit = (name, ...a) => { for (const f of heard[name] || []) f(...a); };
  window.petHost = {
    on: (name, f) => { (heard[name] ||= []).push(f); },
    hit: on => call('hit', { on }),
    drag: on => call('drag', { on }),
    menu: (list, mode) => call('menu', { list, mode: mode || '' }),
    character: () => call('character'),
    open: async file => file.size > 3e7 ? false : call('open_text', { text: await file.text() }),
    pick: () => call('pick'),
    outside: () => call('outside'),
    allow: () => call('allow'),
    again: () => call('again'),
    look: () => call('look'),
    setLook: o => call('set_look', o),
  };
  if (document.getElementById('scene')) { const fade = o => { document.documentElement.style.opacity = o.opacity / 100; }; petHost.on('look', fade); petHost.look().then(fade); }   // 透明度在画面里调，两个系统一样
})();
