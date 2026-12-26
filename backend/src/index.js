// 桌宠网站的出图后端（Cloudflare Workers 免费版就够）。
// 只做三件事：核对邀请暗号、数张数、带上密钥把照片转给 Gemini。照片和结果都不保存、不写日志。
// 提示词和模型写在网站的 draw.json 里，改它们不用重新部署。

const MODEL = /^gemini-[a-z0-9.-]{3,60}$/;
const PART = /^[A-Za-z0-9+/]+={0,2}$/;      // 只收 base64，别的字符进不了发给 Gemini 的内容
const MAX_BODY = 4_000_000, MAX_IMAGES = 3;

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('origin') || '', allowed = origin === env.SITE;
    const headers = { 'access-control-allow-origin': allowed ? origin : env.SITE, 'access-control-expose-headers': 'x-left', 'cache-control': 'no-store', vary: 'origin' };
    const fail = (status, code) => Response.json({ code }, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, x-invite', 'access-control-max-age': '86400' } });
    // 只说两项设置填没填，不说内容。网站靠它决定是真出图还是演示
    if (request.method === 'GET' && url.pathname === '/ready') return Response.json({ key: !!env.GEMINI_API_KEY, invite: !!env.INVITE_CODE, gemini: await works(env) }, { headers });
    // 安装包：GitHub 的下载不允许网页直接读，从这里转一手，网页才能把它和形象装进同一个压缩包
    const file = { '/app/win': 'desktop-pet-setup.exe', '/app/mac': 'desktop-pet.dmg' }[url.pathname];
    if (request.method === 'GET' && file) {
      if (!allowed) return fail(403, 'origin'); const r = await fetch(`https://github.com/XiyangLiu1120/desktop-pet/releases/download/app/${file}`); if (!r.ok) return fail(502, 'app');
      return new Response(r.body, { headers: { ...headers, 'content-type': 'application/octet-stream', ...(r.headers.get('content-length') ? { 'content-length': r.headers.get('content-length') } : {}) } });
    }
    if (request.method === 'GET' && url.pathname === '/') return Response.redirect(new URL('.', env.SETTINGS_URL).href, 302);   // 点错地址的人送回网站
    if (request.method !== 'POST' || !['/draw', '/say', '/check'].includes(url.pathname)) return fail(404, 'nothing-here');
    if (!allowed) return fail(403, 'origin');
    if (!env.GEMINI_API_KEY || !env.INVITE_CODE) return fail(503, 'not-ready');

    const counter = env.COUNTER.get(env.COUNTER.idFromName('all')), who = await hash((request.headers.get('cf-connecting-ip') || '?') + env.INVITE_CODE);
    if (!await same(decode(request.headers.get('x-invite') || ''), env.INVITE_CODE.trim())) return fail(await counter.wrong(who) ? 403 : 429, 'invite');
    if (url.pathname === '/check') return Response.json({ ok: true }, { headers });

    if (url.pathname === '/say') return say(request, url, env, counter, headers, fail);
    if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return fail(413, 'too-big');
    const body = await request.text(); if (body.length > MAX_BODY) return fail(413, 'too-big');
    const images = body.split('\n'), note = images.at(-1).startsWith('!') ? words(images.pop().slice(1)) : ''; if (images.length > MAX_IMAGES || !images.every(s => s.length > 100 && PART.test(s))) return fail(400, 'bad-image');

    let settings; try { const r = await fetch(env.SETTINGS_URL, { cf: { cacheTtl: 120, cacheEverything: true } }); if (!r.ok) throw 0; settings = await r.json(); } catch { return fail(503, 'settings'); }
    const step = url.searchParams.get('step') || '', prompt = Object.hasOwn(settings.prompts, step) ? settings.prompts[step] : null;
    const aspect = settings.aspects?.[step] || settings.aspect, plain = !!settings.plain?.includes(step);   // plain：只用文字画的宣传照片，不带图
    if (typeof prompt !== 'string' || !MODEL.test(settings.model) || !/^\d{1,2}:\d{1,2}$/.test(aspect)) return fail(400, 'step');
    if (plain ? images.length || !note : !images.length) return fail(400, 'bad-image');

    const day = new Date().toISOString().slice(0, 10), left = await counter.take(day, who, Number(env.MAX_PER_DAY), Number(env.MAX_PER_VISITOR));
    if (left < 0) return fail(429, left === -1 ? 'day-full' : 'visitor-full');

    const json = '{"contents":[{"role":"user","parts":[' + images.map(s => `{"inline_data":{"mime_type":"image/jpeg","data":"${s}"}},`).join('') + JSON.stringify({ text: plain ? `${prompt}\n这次要拍的是：「${note}」。` : note ? `${prompt}\n上次画得不对的地方：「${note}」。这次照着改好，其余要求都不变，仍然以原照片为准。` : prompt })
      + ']}],"generationConfig":' + JSON.stringify({ responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: aspect, imageSize: '1K' } }) + '}';
    let r; try { r = await fetch(`${env.GEMINI_BASE || 'https://generativelanguage.googleapis.com'}/v1beta/models/${settings.model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: json }); } catch { await counter.back(day, who); return fail(502, 'gemini'); }
    if (r.ok) return new Response(r.body, { headers: { ...headers, 'content-type': 'application/json', 'x-left': String(left) } });

    // 没出图不算张数。原因只写状态和 Google 的错误类别，不写照片内容，也不把细节给访客。
    await counter.back(day, who); let why = ''; try { why = (await r.json()).error?.status || ''; } catch {}
    console.error('gemini', r.status, why);
    return fail(r.status === 429 ? 429 : 502, r.status === 402 ? 'no-credit' : r.status === 429 ? 'busy' : r.status === 400 || r.status === 401 || r.status === 403 || r.status === 404 ? 'setup' : 'gemini');
  },
};

// 宣传视频的解说：正文一行一句，念成一段，句子之间停一下。声音和语气写在 draw.json 的 speech 里
const MAX_LINES = 12, MAX_LINE = 60, MAX_SAY = 120;
async function say(request, url, env, counter, headers, fail) {
  const lines = (await request.text()).slice(0, 2000).split('\n').map(s => s.replace(/[\u0000-\u001f<>|]/g, ' ').trim()).filter(Boolean); if (!lines.length || lines.length > MAX_LINES || lines.some(s => s.length > MAX_LINE)) return fail(400, 'step');
  let speech; try { const r = await fetch(env.SETTINGS_URL, { cf: { cacheTtl: 120, cacheEverything: true } }); if (!r.ok) throw 0; speech = (await r.json()).speech; } catch { return fail(503, 'settings'); }
  const voice = url.searchParams.get('voice') || ''; if (!speech || !MODEL.test(speech.model) || !speech.voices?.includes(voice)) return fail(400, 'step');
  const day = new Date().toISOString().slice(0, 10); if (!await counter.spoke(day, MAX_SAY)) return fail(429, 'day-full');
  const text = lines.join(' <long pause> '), send = (part, config) => fetch(`${env.GEMINI_BASE || 'https://generativelanguage.googleapis.com'}/v1beta/models/${speech.model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify({ contents: [{ role: 'user', parts: [part] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: config } } }) });
  let r; try { r = await send({ text, speech_metadata: { style: speech.style } }, { voice }); if (r.status === 400) { await r.body?.cancel(); r = await send({ text }, { prebuiltVoiceConfig: { voiceName: voice } }); } } catch { await counter.spoke(day, 0); return fail(502, 'gemini'); }   // 400：换成旧的写法再试一次
  if (r.ok) return new Response(r.body, { headers: { ...headers, 'content-type': 'application/json' } });
  await counter.spoke(day, 0); let why = ''; try { why = (await r.json()).error?.status || ''; } catch {} console.error('gemini say', r.status, why);
  return fail(r.status === 429 ? 429 : 502, r.status === 402 ? 'no-credit' : r.status === 429 ? 'busy' : [400, 401, 403, 404].includes(r.status) ? 'setup' : 'gemini');
}

// 密钥能不能用、模型在不在：只查模型信息，不出图、不花钱，结果记 5 分钟
let checked = { at: 0, status: 0 };
async function works(env) {
  if (!env.GEMINI_API_KEY) return 0; if (Date.now() - checked.at < 300000) return checked.status;
  try { const { model } = await (await fetch(env.SETTINGS_URL)).json(); if (!MODEL.test(model)) return 0; const r = await fetch(`${env.GEMINI_BASE || 'https://generativelanguage.googleapis.com'}/v1beta/models/${model}`, { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } }); await r.body?.cancel(); checked = { at: Date.now(), status: r.status }; } catch { return 0; }
  return checked.status;
}
const words = s => decode(s).replace(/[\u0000-\u001f「」]/g, ' ').trim().slice(0, 120);   // 重画时写的一句“哪里不对”
const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
const digest = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
const hash = async s => [...new Uint8Array(await digest(s))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
async function same(a, b) { const [x, y] = (await Promise.all([digest(a), digest(b)])).map(d => new Uint8Array(d)); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0; }

import { DurableObject } from 'cloudflare:workers';
// 每天出了多少张：总数和每位访客各一个数。访客只存不可还原的摘要，第二天就清掉。
export class Counter extends DurableObject {
  constructor(state, env) { super(state, env); this.sql = state.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS n (day TEXT, who TEXT, k INTEGER, PRIMARY KEY (day, who))'); }
  get(day, who) { return this.sql.exec('SELECT k FROM n WHERE day = ? AND who = ?', day, who).toArray()[0]?.k || 0; }
  add(day, who, d) { this.sql.exec('INSERT INTO n VALUES (?1, ?2, MAX(0, ?3)) ON CONFLICT (day, who) DO UPDATE SET k = MAX(0, k + ?3)', day, who, d); }
  take(day, who, maxDay, maxWho) {
    this.sql.exec('DELETE FROM n WHERE day < ?', day);
    const a = this.get(day, 'all'), b = this.get(day, who); if (a >= maxDay) return -1; if (b >= maxWho) return -2;
    this.add(day, 'all', 1); this.add(day, who, 1); return maxWho - b - 1;
  }
  spoke(day, max) { if (!max) { this.add(day, 'say', -1); return true; } if (this.get(day, 'say') >= max) return false; this.add(day, 'say', 1); return true; }   // 解说单独数；max 为 0：没念成，退回
  back(day, who) { this.add(day, 'all', -1); this.add(day, who, -1); }
  wrong(who) { const day = new Date().toISOString().slice(0, 10), id = 'x' + who; this.add(day, id, 1); return this.get(day, id) <= 30; }   // 同一个人一天最多猜 30 次暗号
}
