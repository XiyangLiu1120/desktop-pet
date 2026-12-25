// 制作台这一头：把画图请求转给后台，再把图送回网页
document.documentElement.dataset.petHelper = chrome.runtime.getManifest().version;
let port;
const reply = m => window.postMessage({ from: 'pet-helper', ...m }, location.origin);
function connect() {
  port = chrome.runtime.connect({ name: 'site' });
  port.onMessage.addListener(m => { if (!m.ping) reply(m); });
  port.onDisconnect.addListener(() => { port = null; reply({ code: 'gem-lost' }); });
}
addEventListener('message', e => {
  if (e.source !== window || e.data?.from !== 'pet-studio') return;
  try { if (!port) connect(); port.postMessage(e.data); } catch { port = null; reply({ code: 'gem-lost' }); }   // 插件更新后，旧页面要刷新
});
