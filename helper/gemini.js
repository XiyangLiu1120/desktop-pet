// Gemini 这一头：只在后台自己开的标签页里动手，别的 Gemini 页面里什么都不做
(async () => {
  const send = m => chrome.runtime.sendMessage(m).catch(() => null), job = await send({ type: 'hello' }); if (!job) return;
  const ping = setInterval(() => send({ type: 'ping' }), 10000), sleep = ms => new Promise(r => setTimeout(r, ms));
  const seen = n => n && n.getClientRects().length > 0, first = (...all) => { for (const s of all) for (const n of document.querySelectorAll(s)) if (seen(n)) return n; return null; };
  const until = async (test, ms, code) => { for (const end = Date.now() + ms; Date.now() < end;) { const v = test(); if (v) return v; await sleep(500); } throw code; };
  const box = () => first('rich-textarea [contenteditable="true"]', '[contenteditable="true"][role="textbox"]'), button = () => first('button.send-button', 'button[aria-label="Send message"]', 'button[aria-label="发送"]', 'button[aria-label="发送消息"]', 'button[aria-label="傳送訊息"]');
  const stopping = () => first('button.send-button.stop', 'button[aria-label="Stop response"]', 'button[aria-label="停止回答"]', 'button[aria-label="停止生成"]');
  const signIn = () => first('a[href*="accounts.google.com/ServiceLogin"]', 'a[href*="accounts.google.com/v3/signin"]');
  const pictures = () => [...document.querySelectorAll('model-response img, message-content img, generated-image img')].filter(i => i.complete && i.naturalWidth >= 400);
  // 上传的照片出现后，输入框旁边会有它的小图
  const attached = () => Math.max(...['uploader-file-preview', '.file-preview-container img', 'user-query-file-preview', '.attachment-preview-wrapper img', 'img[src^="blob:"]'].map(s => [...document.querySelectorAll(s)].filter(seen).length));
  const LIMIT = /达到.{0,12}上限|已达.{0,12}限|超出.{0,8}配额|reached (your|the).{0,30}limit|limit (resets|reached)|can.t (create|generate) (more|any more) images/i;
  try {
    await until(() => box() || signIn(), 40000, 'gem-page'); if (signIn()) throw 'gem-login';
    for (const [i, u] of job.images.entries()) {   // 一张一张粘贴，等它的小图出现再放下一张
      const b = box(), data = new DataTransfer(); b.focus(); data.items.add(new File([Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0))], `pet-${i + 1}.jpg`, { type: u.slice(5, u.indexOf(';')) }));
      b.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); await until(() => attached() > i, 30000, 'gem-page');
    }
    const t = box(); t.focus(); getSelection().selectAllChildren(t); getSelection().collapseToEnd(); document.execCommand('insertText', false, job.prompt);
    if (!t.textContent.includes(job.prompt.slice(0, 20))) throw 'gem-page';
    const go = await until(() => { const n = button(); return n && !n.disabled && n.getAttribute('aria-disabled') !== 'true' && !stopping() && n; }, 60000, 'gem-page');   // 照片传完，按钮才能点
    await sleep(1000); go.click(); await until(() => !box()?.textContent.includes(job.prompt.slice(0, 20)), 15000, 'gem-page');
    let quiet = 0; const img = await until(() => {
      if (signIn()) throw 'gem-login';
      const p = pictures().at(-1); if (p && !stopping()) return p;
      const said = [...document.querySelectorAll('model-response, message-content, [role="alert"], snack-bar')].map(n => n.textContent).join(' '); if (LIMIT.test(said)) throw 'gem-limit';
      quiet = said.trim() && !stopping() ? quiet + 1 : 0; if (quiet > 60) throw 'gem-none';   // 说完话 30 秒还没有图
    }, 240000, 'gem-slow');
    await sleep(1500);
    if (/^https:/.test(img.src)) return await send({ type: 'done', src: img.src });
    const blob = await (await fetch(img.src)).blob(), image = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
    await send({ type: 'done', image });
  } catch (e) { if (typeof e !== 'string') console.error(e); await send({ type: 'done', code: typeof e === 'string' ? e : 'gem-page' }); }
  finally { clearInterval(ping); }
})();
