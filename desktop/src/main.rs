// 桌宠软件的外壳：透明小窗口，把全局键鼠传给画面。画面用网站的 pet.js，形象来自网站下载的 .deskpet 文件。
// 网页组件用系统自带的（Windows 是 WebView2，Mac 是 WebKit），所以安装包很小。键鼠只用来做动画：不保存，不联网。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod files;
mod input;
mod system;

use serde_json::{json, Value};
use std::{sync::{atomic::{AtomicBool, AtomicU8, Ordering::Relaxed}, Mutex}, thread, time::Duration};
use tauri::{menu::{MenuBuilder, MenuItem, SubmenuBuilder}, utils::config::BackgroundThrottlingPolicy, webview::PageLoadEvent, window::Color, AppHandle, LogicalSize, Manager, RunEvent, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

const WIDTH: f64 = 540.0;
const HEIGHT: f64 = 307.0;
const MAC: bool = cfg!(target_os = "macos");

#[derive(Clone, Copy)]
struct Look { scale: f64, opacity: f64 }
#[derive(Default)]
struct App { look: Mutex<Option<Look>>, drag: Mutex<Option<(f64, f64)>>, turn: Mutex<u64>, foot: Mutex<Option<(f64, f64)>> }
static OVER: AtomicBool = AtomicBool::new(false);        // 指针在形象上，窗口接收鼠标
static LISTENING: AtomicBool = AtomicBool::new(false);
static READY: AtomicBool = AtomicBool::new(false);
static FAILS: AtomicU8 = AtomicU8::new(0);

fn emit(app: &AppHandle, window: &str, name: &str, args: &[Value]) {
    if let Some(w) = app.get_webview_window(window) { let a: String = args.iter().map(|v| format!(",{v}")).collect(); let _ = w.eval(format!("window.petEmit&&petEmit({}{a})", json!(name))); }
}
fn main_thread(app: &AppHandle, f: impl FnOnce(&AppHandle) + Send + 'static) { let a = app.clone(); let _ = app.run_on_main_thread(move || f(&a)); }

/* ---------- 大小（25%–150%）、透明度（10%–100%）和位置，改了就记住 ---------- */
fn within(v: Option<&Value>, low: f64, high: f64) -> f64 { let n = v.and_then(Value::as_f64).unwrap_or(100.0).round(); (if n == 0.0 { 100.0 } else { n }).clamp(low, high) }
fn look_of(v: &Value) -> Look { Look { scale: within(v.get("scale"), 25.0, 150.0), opacity: within(v.get("opacity"), 10.0, 100.0) } }
fn get_look(app: &AppHandle) -> Look { *app.state::<App>().look.lock().unwrap().get_or_insert_with(|| look_of(&files::read_json("look.json"))) }
fn look_json(l: Look) -> Value { json!({ "scale": l.scale, "opacity": l.opacity }) }
fn size(app: &AppHandle) -> (f64, f64) { let k = get_look(app).scale / 100.0; ((WIDTH * k).round(), (HEIGHT * k).round()) }

fn save_place(w: &WebviewWindow) { let (x, y, ..) = system::bounds(w); let k = system::unit(w); files::write("position.json", json!({ "x": (x / k).round(), "y": (y / k).round() }).to_string()); }
fn place(w: &WebviewWindow) {   // 回到上次的位置；屏幕变了就放回主屏右下角
    let (sw, sh) = size(w.app_handle()); let screens = system::screens(w); let p = files::read_json("position.json");
    let old = p["x"].as_f64().zip(p["y"].as_f64()).and_then(|(x, y)| screens.iter().find_map(|s| { let (px, py) = (x * s.unit, y * s.unit); let (cx, cy) = (px + sw * s.unit / 2.0, py + sh * s.unit / 2.0); (cx > s.x && cx < s.x + s.w && cy > s.y && cy < s.y + s.h).then_some((px, py)) }));
    if let Some((x, y)) = old.or_else(|| screens.first().map(|s| (s.x + s.w - (sw + 24.0) * s.unit, s.y + s.h - (sh + 8.0) * s.unit))) { system::move_to(w, x, y); }
}

#[tauri::command]
fn look(app: AppHandle) -> Value { look_json(get_look(&app)) }
#[tauri::command]
fn set_look(app: AppHandle, scale: f64, opacity: f64) {
    let l = look_of(&json!({ "scale": scale, "opacity": opacity })); let s = app.state::<App>();
    *s.look.lock().unwrap() = Some(l);
    if let Some(w) = app.get_webview_window("pet") {
        let ((x, y, bw, bh), (nw, nh), k) = (system::bounds(&w), size(&app), system::unit(&w));
        let (fx, fy) = *s.foot.lock().unwrap().get_or_insert((x + bw / 2.0, y + bh));   // 脚下的位置不动。拖滑块时窗口跟得慢，只认开始那一下的位置
        let _ = w.set_size(LogicalSize::new(nw, nh)); system::move_to(&w, fx - nw * k / 2.0, fy - nh * k);
        emit(&app, "pet", "look", &[look_json(l)]);
    }
    let mine = { let mut t = s.turn.lock().unwrap(); *t += 1; *t };
    let a = app.clone();
    thread::spawn(move || { thread::sleep(Duration::from_millis(300)); if *a.state::<App>().turn.lock().unwrap() != mine { return; } *a.state::<App>().foot.lock().unwrap() = None; files::write("look.json", look_json(l).to_string()); main_thread(&a, |a| if let Some(w) = a.get_webview_window("pet") { save_place(&w) }); });
}

/* ---------- 窗口 ---------- */
fn ours(u: &tauri::Url) -> bool { u.scheme() == "tauri" || u.host_str() == Some("tauri.localhost") }   // 不去别的网址
fn pet_window(app: &AppHandle) -> tauri::Result<()> {
    let (w, h) = size(app);
    let watch = if std::env::var_os("PET_TEST").is_some() { WATCH } else { "" };
    let win = WebviewWindowBuilder::new(app, "pet", WebviewUrl::App("index.html".into())).title("桌宠").inner_size(w, h).decorations(false).transparent(true).background_color(Color(0, 0, 0, 0)).shadow(false)
        .resizable(false).maximizable(false).minimizable(false).skip_taskbar(true).always_on_top(true).visible_on_all_workspaces(true).focused(false).focusable(false).accept_first_mouse(true).visible(false)
        .background_throttling(BackgroundThrottlingPolicy::Disabled).on_navigation(ours).initialization_script(watch)
        .on_page_load(|w, p| if p.event() == PageLoadEvent::Finished { system::show(&w); let _ = w.set_ignore_cursor_events(true); OVER.store(false, Relaxed); READY.store(true, Relaxed); }).build()?;
    system::float(&win); place(&win);
    Ok(())
}
fn panel(app: &AppHandle, label: &str, w: f64, h: f64) {   // 小设置窗口
    if let Some(p) = app.get_webview_window(label) { let _ = p.show(); let _ = p.set_focus(); return; }
    match WebviewWindowBuilder::new(app, label, WebviewUrl::App(format!("{label}.html").into())).title("桌宠").inner_size(w, h).resizable(false).maximizable(false).background_color(Color(244, 185, 167, 255)).center().disable_drag_drop_handler().on_navigation(ours).build() {
        Ok(p) => { let _ = p.set_focus(); } Err(e) => eprintln!("{e}"),
    }
}
fn welcome(app: &AppHandle) { panel(app, "hello", 480.0, 372.0) }
fn adjust(app: &AppHandle) { panel(app, "look", 380.0, 300.0) }
fn permit(app: &AppHandle) { panel(app, "allow", 480.0, 352.0) }

// 每隔一小会儿看一眼指针：拖动时跟着走，平时判断该不该让鼠标穿过去
fn follow(app: &AppHandle) {
    let (Some(w), Some((cx, cy))) = (app.get_webview_window("pet"), system::cursor(app)) else { return };
    if let Some((dx, dy)) = *app.state::<App>().drag.lock().unwrap() { system::move_to(&w, cx - dx, cy - dy); return; }
    let ((x, y, bw, bh), k) = (system::bounds(&w), system::unit(&w));
    if cx >= x && cy >= y && cx < x + bw && cy < y + bh { emit(app, "pet", "probe", &[json!((cx - x) / k), json!((cy - y) / k)]); } else { set_over(app, false); }
}
fn set_over(app: &AppHandle, on: bool) {
    if on == OVER.load(Relaxed) || app.state::<App>().drag.lock().unwrap().is_some() { return; }
    if let Some(w) = app.get_webview_window("pet") { OVER.store(on, Relaxed); let _ = w.set_ignore_cursor_events(!on); }
}
#[tauri::command]
fn hit(app: AppHandle, on: bool) { set_over(&app, on) }
#[tauri::command]
fn drag(app: AppHandle, on: bool) {
    let (Some(w), s) = (app.get_webview_window("pet"), app.state::<App>()) else { return };
    if on { if let Some((cx, cy)) = system::cursor(&app) { let (x, y, ..) = system::bounds(&w); *s.drag.lock().unwrap() = Some((cx - x, cy - y)); } } else { *s.drag.lock().unwrap() = None; save_place(&w); }
}

/* ---------- 形象和右键菜单 ---------- */
fn take(app: &AppHandle, text: &str) -> bool {
    if files::check(text).is_none() { return false; }
    files::write("character.deskpet", text.into()); files::remove("mode");
    let app = app.clone(); let fresh = app.get_webview_window("pet").is_none();
    main_thread(&app, move |a| {
        if fresh { if let Err(e) = pet_window(a) { eprintln!("{e}"); } if !LISTENING.load(Relaxed) { permit(a); } } else if let Some(w) = a.get_webview_window("pet") { let _ = w.eval("location.reload()"); }
        if let Some(h) = a.get_webview_window("hello") { let _ = h.destroy(); }
    });
    true
}
fn take_file(app: &AppHandle, path: &std::path::Path) -> bool { files::load(path).is_some_and(|t| take(app, &t)) }
fn is_pet(s: &str) -> bool { s.to_lowercase().ends_with(".deskpet") }

#[tauri::command(async)]
fn character() -> Value {   // 谁上班：先按下载时选的，之后记住在右键菜单里换过的
    let Some(mut c) = files::load(&files::home().join("character.deskpet")).and_then(|t| files::check(&t)) else { return Value::Null };
    let m = files::read("mode"); if m == "pet" || m == "both" { c["mode"] = json!(m); }
    c
}
#[tauri::command(async)]
fn open_text(app: AppHandle, text: String) -> bool { take(&app, &text) }
#[tauri::command(async)]
fn pick(app: AppHandle) -> Value {
    use tauri_plugin_dialog::DialogExt;
    let mut d = app.dialog().file().set_title("选择桌宠形象（.deskpet 文件）").add_filter("桌宠形象", &["deskpet"]); if let Some(p) = files::downloads() { d = d.set_directory(p); }
    match d.blocking_pick_file().and_then(|f| f.into_path().ok()) { Some(p) => json!(take_file(&app, &p)), None => Value::Null }
}
#[tauri::command(async)]
fn menu(app: AppHandle, list: Vec<(String, String, Vec<(String, String)>)>, mode: String) { main_thread(&app, move |a| if let Err(e) = popup(a, list, mode) { eprintln!("{e}") }) }
fn popup(app: &AppHandle, list: Vec<(String, String, Vec<(String, String)>)>, mode: String) -> tauri::Result<()> {
    let Some(w) = app.get_webview_window("pet") else { return Ok(()) };
    let mut m = MenuBuilder::new(app);
    for (key, title, acts) in list { let mut s = SubmenuBuilder::new(app, title); for (id, name) in acts { s = s.text(format!("play {key} {id}"), name); } m = m.item(&s.build()?); }
    m = m.separator();
    if mode == "pet" { m = m.text("mode both", "换我上班，宠物陪着"); } else if mode == "both" { m = m.text("mode pet", "换宠物上班"); }
    m = m.text("look", "大小和透明度…");
    if !LISTENING.load(Relaxed) && MAC { m = m.text("allow", "允许响应键盘和鼠标…"); }
    m = m.text("change", "换一个形象…").item(&MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?);
    w.popup_menu(&m.build()?)
}
fn chosen(app: &AppHandle, id: &str) {
    match id.split(' ').collect::<Vec<_>>()[..] {
        ["play", key, act] => emit(app, "pet", "play", &[json!(key), json!(act)]),
        ["mode", m] => { files::write("mode", m.into()); emit(app, "pet", "mode", &[json!(m)]); }
        ["look"] => adjust(app), ["allow"] => permit(app), ["change"] => welcome(app), ["quit"] => app.exit(0), _ => {}
    }
}

/* ---------- 键鼠和 Mac 的权限 ---------- */
// Mac 上要有“辅助功能”权限（不需要“输入监控”）：允许之后自动接上，不用重开；权限被收回就马上停，免得卡住系统的键鼠
fn listen(app: &AppHandle, ok: bool) {
    if ok == LISTENING.load(Relaxed) { return; }
    // 刚允许的权限，对已经开着的软件不一定生效（接上了也收不到键）：等一下还没生效，就自己重开一次
    if ok && !system::trusted(false) { if FAILS.fetch_add(1, Relaxed) > 0 { system::reopen(None, &["--allowed"]); app.exit(0); } return; }
    if ok { if !input::start() { return; } }
    else { input::stop(); emit(app, "pet", "release", &[]); }
    LISTENING.store(ok, Relaxed);
    if ok { thanks(app, 0); }
}
fn thanks(app: &AppHandle, wait: u64) { if let Some(w) = app.get_webview_window("allow") { let a = app.clone(); thread::spawn(move || { thread::sleep(Duration::from_millis(wait)); emit(&a, "allow", "allowed", &[]); thread::sleep(Duration::from_millis(2500)); let _ = w.close(); }); } }   // “好了，敲键盘试试”
#[tauri::command]
fn outside() -> bool { system::outside() }   // 在“下载”或安装盘里直接打开时，系统记不住权限
#[tauri::command(async)]
fn again(app: AppHandle) { system::reopen(None, &[]); app.exit(0) }
#[tauri::command(async)]
fn allow(app: AppHandle) -> bool {
    if system::outside() { return match system::move_in() { Some(p) => { system::reopen(Some(p), &[]); app.exit(0); true } None => false }; }
    if system::trusted_now() { return true; }
    // 换过版本后，设置里的旧开关看着是开的，其实对新版本无效。先清掉桌宠自己的旧记录，再重新申请
    system::ask_again(&app.config().identifier);
    main_thread(&app, |a| if let Some(w) = a.get_webview_window("allow") { let _ = w.set_position(tauri::LogicalPosition::new(24.0, 60.0)); let _ = w.set_always_on_top(true); });
    true
}

fn main() {
    if MAC && std::env::args().nth(1).as_deref() == Some("--trusted") { std::process::exit(if system::trusted(false) { 0 } else { 1 }); }
    let asked = std::env::args().skip(1).find(|a| is_pet(a));
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _| match argv.iter().skip(1).find(|a| is_pet(a)) { Some(f) => { take_file(app, f.as_ref()); } None => if app.get_webview_window("pet").is_none() { welcome(app) } }))
        .plugin(tauri_plugin_dialog::init())
        .manage(App::default())
        .invoke_handler(tauri::generate_handler![look, set_look, hit, drag, character, open_text, pick, menu, outside, again, allow, tested])
        .on_menu_event(|app, e| chosen(app, e.id().as_ref()))
        .on_window_event(|w, e| if matches!(e, WindowEvent::Destroyed) && w.label() == "hello" && w.app_handle().get_webview_window("pet").is_none() { w.app_handle().exit(0) })
        .setup(move |app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let app = app.handle().clone();
            let first = asked.as_deref().and_then(|f| files::load(f.as_ref())).or_else(|| files::newest().and_then(|f| files::load(&f))).filter(|t| files::check(t).is_some());
            if let Some(t) = first { files::write("character.deskpet", t); files::remove("mode"); }
            if files::load(&files::home().join("character.deskpet")).is_some_and(|t| files::check(&t).is_some()) { pet_window(&app)?; } else { welcome(&app); }
            listen(&app, system::trusted(false)); if !LISTENING.load(Relaxed) && app.get_webview_window("pet").is_some() { permit(&app); }
            if LISTENING.load(Relaxed) && std::env::args().any(|a| a == "--allowed") { permit(&app); thanks(&app, 1200); }
            let a = app.clone(); thread::spawn(move || for n in 0u64.. {
                let dragging = a.state::<App>().drag.lock().unwrap().is_some(); thread::sleep(Duration::from_millis(if dragging { 16 } else { 40 }));
                if READY.load(Relaxed) { main_thread(&a, follow); }
                if n % 75 == 74 { main_thread(&a, |a| if let Some(w) = a.get_webview_window("pet") { if system::lost(&w) { place(&w) } }); }   // 接着的屏幕拔掉了
            });
            if MAC { let a = app.clone(); thread::spawn(move || loop {   // 说明窗口开着时问得勤一点
                thread::sleep(Duration::from_millis(if a.get_webview_window("allow").is_some() { 1500 } else { 6000 })); let ok = system::trusted_now(); main_thread(&a, move |a| listen(a, ok));
            }); }
            let a = app.clone(); thread::spawn(move || input::pump(|name, args| {
                if name == "button" && args[0] == json!(true) && OVER.load(Relaxed) || name == "move" && a.state::<App>().drag.lock().unwrap().is_some() { return; }
                emit(&a, "pet", name, args);
            }));
            test(&app);
            Ok(())
        })
        .build(tauri::generate_context!()).expect("桌宠没有打开")
        .run(|_app, _e| {
            #[cfg(target_os = "macos")]
            if let RunEvent::Opened { urls } = &_e { for u in urls { if let Ok(p) = u.to_file_path() { take_file(_app, &p); } } }
            if let RunEvent::Exit = _e { input::stop(); }
        });
}

const WATCH: &str = "window.petLog=[];addEventListener('error',e=>petLog.push('error '+(e.message||e.target?.src?.slice(0,60))),true);addEventListener('unhandledrejection',e=>petLog.push('rejected '+(e.reason?.stack||e.reason)));addEventListener('securitypolicyviolation',e=>petLog.push('csp '+e.violatedDirective+' '+e.blockedURI.slice(0,60)))";
const PROBE: &str = "(async()=>{const c=document.getElementById('scene'),d=c.getContext('2d').getImageData(0,0,c.width||1,c.height||1).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>25)n++;const page={w:c.width,h:c.height,drawn:n/(d.length/4),opacity:document.documentElement.style.opacity,agent:navigator.userAgent,seen:document.visibilityState,log:petLog,engine:typeof PetEngine};try{const o=await Promise.race([petHost.character(),new Promise(r=>setTimeout(r,1000,'late'))]);page.character=typeof o==='string'?o:o&&Object.keys(o).length;if(o?.badge){const i=new Image;i.src=o.badge;page.image=await Promise.race([i.decode().then(()=>i.width,String),new Promise(r=>setTimeout(r,1000,'late'))])}}catch(e){page.failed=String(e)}__TAURI_INTERNALS__.invoke('tested',{page})})()";
/* ---------- 自动测试用：PET_TEST 是写结果的文件，到时间就退出 ---------- */
fn test(app: &AppHandle) {
    let env = |k: &str| std::env::var(k).ok(); if env("PET_TEST").is_none() { return; }
    match env("PET_WINDOW").as_deref() { Some("look") => adjust(app), Some("hello") => welcome(app), Some("allow") => permit(app), _ => {} }
    let (a, js, wait) = (app.clone(), env("PET_JS"), env("PET_WAIT").and_then(|v| v.parse().ok()).unwrap_or(6000u64));
    thread::spawn(move || {
        thread::sleep(Duration::from_millis(3000)); if let Some((label, js)) = js.as_deref().and_then(|j| j.split_once('|')) { if let Some(w) = a.get_webview_window(label) { let _ = w.eval(js); } }
        thread::sleep(Duration::from_millis(wait.saturating_sub(3000)));
        if let Some(w) = a.get_webview_window("pet") { let _ = w.eval(PROBE); }
        thread::sleep(Duration::from_millis(3500)); if std::fs::metadata(std::env::var("PET_TEST").unwrap()).is_err() { tested(a, Value::Null); }
    });
}
#[tauri::command]
fn tested(app: AppHandle, page: Value) {
    let Ok(f) = std::env::var("PET_TEST") else { return }; let w = app.get_webview_window("pet");
    let out = json!({ "page": page, "listening": LISTENING.load(Relaxed), "input": input::counts(), "over": OVER.load(Relaxed), "windows": app.webview_windows().keys().collect::<Vec<_>>(), "outside": system::outside(), "trusted": [system::trusted(false), system::trusted_now()], "look": look_json(get_look(&app)), "bounds": w.as_ref().map(system::bounds), "mode": files::read("mode") });
    let _ = std::fs::write(f, out.to_string()); app.exit(0);
}
