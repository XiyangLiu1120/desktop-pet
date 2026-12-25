// 只用自己新开的那一个 Gemini 标签页，一次画一张，每张图用一个新对话。
// 遇到登录、验证码、额度用完或没出图就停下，把标签页留给人看，不重试，不绕过。
const HOME = 'https://gemini.google.com/app';
let site = null, tab = null, job = null, opening = null, timer;

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'site') return;
  if (job) { port.postMessage({ id: null, code: 'gem-busy' }); port.disconnect(); return; }
  site = port;
  port.onMessage.addListener(m => { if (m.type === 'draw') draw(m); else if (m.type === 'end') close(); });
  port.onDisconnect.addListener(() => { if (site !== port) return; site = null; job = null; clearTimeout(timer); close(); });
});

async function draw(m) {
  if (job) return site?.postMessage({ id: m.id, code: 'gem-busy' });
  job = { id: m.id, prompt: m.prompt, images: m.images, sent: false }; timer = setTimeout(() => finish({ code: 'gem-slow' }), 300000);
  try {
    if (tab !== null) await chrome.tabs.update(tab, { url: HOME }).catch(() => { tab = null; });
    if (tab === null) tab = (await (opening = chrome.windows.create({ url: HOME, focused: false, width: 1000, height: 800 }))).tabs[0].id;   // 单独的小窗口，不挡着制作台
  } catch { finish({ code: 'gem-lost' }); }
}
function finish(result) {
  if (!job) return; const { id } = job; job = null; clearTimeout(timer); site?.postMessage({ id, ...result });
  if (result.code && tab !== null) { chrome.tabs.get(tab).then(t => chrome.windows.update(t.windowId, { focused: true })).catch(() => {}); tab = null; }
}
function close() { if (tab !== null) chrome.tabs.remove(tab).catch(() => {}); tab = null; }

// 被带去登录或验证页面：停。插件只看得到 Gemini 页面的网址，看不到就说明不在 Gemini 了
chrome.tabs.onUpdated.addListener((id, change, t) => { if (id === tab && job && change.status === 'complete' && !t.url?.startsWith('https://gemini.google.com/')) finish({ code: 'gem-login' }); });
chrome.tabs.onRemoved.addListener(id => { if (id === tab) { tab = null; finish({ code: 'gem-closed' }); } });

chrome.runtime.onMessage.addListener((m, from, answer) => { Promise.resolve(opening).catch(() => {}).then(() => hear(m, from, answer)); return true; });
function hear(m, from, answer) {
  if (from.tab?.id !== tab || !job) { answer(null); return; }
  if (m.type === 'hello') { if (job.sent) { answer(null); finish({ code: 'gem-lost' }); return; } job.sent = true; answer({ prompt: job.prompt, images: job.images }); return; }
  answer(null);
  if (m.type === 'ping') site?.postMessage({ ping: true });
  else if (m.type === 'done') m.image ? finish({ image: m.image }) : m.src ? load(m.src) : finish({ code: m.code });
}
async function load(src) {
  try {
    const u = new URL(src); if (u.protocol !== 'https:' || !u.hostname.endsWith('.googleusercontent.com')) throw 0;
    const r = await fetch(src.replace(/=[^=/]*$/, '=s0'), { credentials: 'include' }), type = r.headers.get('content-type') || ''; if (!r.ok || !type.startsWith('image/')) throw 0;
    const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    finish({ image: `data:${type.split(';')[0]};base64,${btoa(s)}` });
  } catch { finish({ code: 'gem-pick' }); }
}
