// 全局键鼠：只传“哪个键按下、松开”和“鼠标动了多少”，给画面做动画。不保存，不联网
use serde_json::{json, Value};
use std::{collections::HashSet, sync::{atomic::{AtomicU64, Ordering::Relaxed}, mpsc::{channel, Receiver, Sender}, Mutex, OnceLock}, time::{Duration, Instant}};

enum Seen { Key(&'static str, bool, bool), Move(f64, f64), Button(bool), Clear }
static WIRE: OnceLock<(Sender<Seen>, Mutex<Option<Receiver<Seen>>>)> = OnceLock::new();
static KEYS: AtomicU64 = AtomicU64::new(0);
static MOVES: AtomicU64 = AtomicU64::new(0);
fn wire() -> &'static (Sender<Seen>, Mutex<Option<Receiver<Seen>>>) { WIRE.get_or_init(|| { let (s, r) = channel(); (s, Mutex::new(Some(r))) }) }
fn tell(e: Seen) { let _ = wire().0.send(e); }
pub fn counts() -> Value { json!({ "keys": KEYS.load(Relaxed), "moves": MOVES.load(Relaxed) }) }

pub fn pump(send: impl Fn(&str, &[Value])) {   // 鼠标移动攒 33 毫秒发一次；按住不放时系统会反复报同一个键，只算一次
    let Some(rx) = wire().1.lock().unwrap().take() else { return }; let (mut held, mut last, mut dx, mut dy, mut sent) = (HashSet::new(), None::<(f64, f64)>, 0.0, 0.0, Instant::now());
    loop {
        match rx.recv_timeout(Duration::from_millis(if dx == 0.0 && dy == 0.0 { 1000 } else { 33 })) {
            Ok(Seen::Key(code, true, meta)) => if held.insert(code) { KEYS.fetch_add(1, Relaxed); send("key", &[json!(code), json!(true), json!(meta)]); },
            Ok(Seen::Key(code, false, _)) => { held.remove(code); if code.starts_with("Meta") { held.clear(); } send("key", &[json!(code), json!(false), json!(false)]); }
            Ok(Seen::Move(x, y)) => { if let Some((a, b)) = last { dx += x - a; dy += y - b; } last = Some((x, y)); MOVES.fetch_add(1, Relaxed); }
            Ok(Seen::Button(down)) => send("button", &[json!(down)]),
            Ok(Seen::Clear) => { held.clear(); last = None; }
            Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => return, Err(_) => {}
        }
        if sent.elapsed() >= Duration::from_millis(33) && (dx as f64).abs() + (dy as f64).abs() >= 2.0 { send("move", &[json!(dx), json!(dy)]); dx = 0.0; dy = 0.0; sent = Instant::now(); }
    }
}
pub fn stop() { hook::stop(); tell(Seen::Clear); }
pub fn start() -> bool { hook::start() }
#[cfg(target_os = "macos")]
pub use hook::pointer;

#[cfg(not(any(windows, target_os = "macos")))]
mod hook { pub fn start() -> bool { true } pub fn stop() {} }

#[cfg(windows)]
mod hook {
    use super::{tell, Seen};
    use std::{sync::atomic::{AtomicU32, Ordering::SeqCst}, thread};
    use windows_sys::Win32::{Foundation::{LPARAM, LRESULT, WPARAM}, System::{LibraryLoader::GetModuleHandleW, Threading::GetCurrentThreadId}, UI::WindowsAndMessaging::*};
    static THREAD: AtomicU32 = AtomicU32::new(0);

    unsafe extern "system" fn key(n: i32, w: WPARAM, l: LPARAM) -> LRESULT {
        if n >= 0 { let k = &*(l as *const KBDLLHOOKSTRUCT); let down = matches!(w as u32, WM_KEYDOWN | WM_SYSKEYDOWN); let c = code(k.vkCode, k.flags & LLKHF_EXTENDED != 0); tell(Seen::Key(c, down, c.starts_with("Meta"))); }
        CallNextHookEx(std::ptr::null_mut(), n, w, l)
    }
    unsafe extern "system" fn mouse(n: i32, w: WPARAM, l: LPARAM) -> LRESULT {
        if n >= 0 { let m = &*(l as *const MSLLHOOKSTRUCT); match w as u32 { WM_MOUSEMOVE => tell(Seen::Move(m.pt.x as f64, m.pt.y as f64)), WM_LBUTTONDOWN | WM_RBUTTONDOWN | WM_MBUTTONDOWN => tell(Seen::Button(true)), WM_LBUTTONUP | WM_RBUTTONUP | WM_MBUTTONUP => tell(Seen::Button(false)), _ => {} } }
        CallNextHookEx(std::ptr::null_mut(), n, w, l)
    }
    pub fn start() -> bool {
        thread::spawn(|| unsafe {
            THREAD.store(GetCurrentThreadId(), SeqCst); let m = GetModuleHandleW(std::ptr::null());
            let (a, b) = (SetWindowsHookExW(WH_KEYBOARD_LL, Some(key), m, 0), SetWindowsHookExW(WH_MOUSE_LL, Some(mouse), m, 0));
            let mut msg = std::mem::zeroed(); while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {}
            UnhookWindowsHookEx(a); UnhookWindowsHookEx(b);
        }); true
    }
    pub fn stop() { let t = THREAD.swap(0, SeqCst); if t != 0 { unsafe { PostThreadMessageW(t, WM_QUIT, 0, 0); } } }

    const LETTERS: [&str; 26] = ["KeyA", "KeyB", "KeyC", "KeyD", "KeyE", "KeyF", "KeyG", "KeyH", "KeyI", "KeyJ", "KeyK", "KeyL", "KeyM", "KeyN", "KeyO", "KeyP", "KeyQ", "KeyR", "KeyS", "KeyT", "KeyU", "KeyV", "KeyW", "KeyX", "KeyY", "KeyZ"];
    const DIGITS: [&str; 10] = ["Digit0", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9"];
    fn code(vk: u32, extended: bool) -> &'static str {   // 画面上没有的键，当作空格
        match vk {
            0x41..=0x5A => LETTERS[(vk - 0x41) as usize], 0x30..=0x39 => DIGITS[(vk - 0x30) as usize], 0x60..=0x69 => DIGITS[(vk - 0x60) as usize],
            0x08 => "Backspace", 0x09 => "Tab", 0x0D => if extended { "NumpadEnter" } else { "Enter" }, 0x14 => "CapsLock", 0x1B => "Escape", 0x2E => "Delete", 0x25 => "ArrowLeft", 0x26 => "ArrowUp", 0x27 => "ArrowRight", 0x28 => "ArrowDown",
            0xA0 | 0x10 => "ShiftLeft", 0xA1 => "ShiftRight", 0xA2 | 0x11 => "ControlLeft", 0xA3 => "ControlRight", 0xA4 | 0x12 => "AltLeft", 0xA5 => "AltRight", 0x5B => "MetaLeft", 0x5C => "MetaRight",
            0xBA => "Semicolon", 0xBB => "Equal", 0xBC => "Comma", 0xBD => "Minus", 0xBE => "Period", 0xBF => "Slash", 0xC0 => "Backquote", 0xDB => "BracketLeft", 0xDC => "Backslash", 0xDD => "BracketRight", 0xDE => "Quote", _ => "Space",
        }
    }
}

#[cfg(target_os = "macos")]
mod hook {
    use super::{tell, Seen};
    use std::{ffi::c_void, ptr::null, sync::{atomic::{AtomicPtr, Ordering::SeqCst}, mpsc::channel}, thread, time::Duration};
    type Ref = *mut c_void;
    #[repr(C)] #[derive(Clone, Copy)] struct Point { x: f64, y: f64 }
    #[link(name = "ApplicationServices", kind = "framework")]
    extern "C" {
        fn CGEventTapCreate(tap: u32, place: u32, options: u32, mask: u64, f: extern "C" fn(Ref, u32, Ref, Ref) -> Ref, data: Ref) -> Ref;
        fn CGEventTapEnable(tap: Ref, on: bool);
        fn CGEventGetIntegerValueField(e: Ref, field: u32) -> i64;
        fn CGEventGetFlags(e: Ref) -> u64;
        fn CGEventGetLocation(e: Ref) -> Point;
        fn CGEventCreate(source: *const c_void) -> Ref;
    }
    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        static kCFRunLoopCommonModes: Ref;
        fn CFMachPortCreateRunLoopSource(a: *const c_void, port: Ref, order: isize) -> Ref;
        fn CFMachPortInvalidate(port: Ref);
        fn CFRunLoopGetCurrent() -> Ref;
        fn CFRunLoopAddSource(l: Ref, s: Ref, mode: Ref);
        fn CFRunLoopRun();
        fn CFRunLoopStop(l: Ref);
        fn CFRetain(o: Ref) -> Ref;
        fn CFRelease(o: Ref);
    }
    pub fn pointer() -> Option<(f64, f64)> { unsafe { let e = CGEventCreate(null()); if e.is_null() { return None; } let p = CGEventGetLocation(e); CFRelease(e); Some((p.x, p.y)) } }
    static TAP: AtomicPtr<c_void> = AtomicPtr::new(std::ptr::null_mut());
    static LOOP: AtomicPtr<c_void> = AtomicPtr::new(std::ptr::null_mut());

    extern "C" fn seen(_: Ref, kind: u32, e: Ref, _: Ref) -> Ref {
        unsafe { match kind {
            10 | 11 => tell(Seen::Key(code(CGEventGetIntegerValueField(e, 9)), kind == 10, CGEventGetFlags(e) & 0x100000 != 0)),
            12 => {   // 修饰键只报“变了”，按没按着看左右各自的标记
                let (c, f) = (code(CGEventGetIntegerValueField(e, 9)), CGEventGetFlags(e));
                let bit = match c { "ControlLeft" => 0x1, "ShiftLeft" => 0x2, "ShiftRight" => 0x4, "MetaLeft" => 0x8, "MetaRight" => 0x10, "AltLeft" => 0x20, "AltRight" => 0x40, "ControlRight" => 0x2000, _ => 0 };
                if bit != 0 { tell(Seen::Key(c, f & bit != 0, f & 0x100000 != 0)); } else if c == "CapsLock" { tell(Seen::Key(c, true, false)); tell(Seen::Key(c, false, false)); }
            }
            5 | 6 | 7 | 27 => { let p = CGEventGetLocation(e); tell(Seen::Move(p.x, p.y)); }
            1 | 3 | 25 => tell(Seen::Button(true)), 2 | 4 | 26 => tell(Seen::Button(false)),
            0xFFFFFFFE => { let t = TAP.load(SeqCst); if !t.is_null() { CGEventTapEnable(t, true); } }   // 系统嫌慢停掉了，再打开
            _ => {}
        } } e
    }
    pub fn start() -> bool {   // 只看不改（listen only），不会卡住系统的键鼠
        let (tx, rx) = channel();
        thread::spawn(move || unsafe {
            let mask = [1u32, 2, 3, 4, 5, 6, 7, 10, 11, 12, 25, 26, 27].iter().fold(0u64, |m, k| m | 1 << k); let tap = CGEventTapCreate(1, 0, 1, mask, seen, std::ptr::null_mut());
            if tap.is_null() { let _ = tx.send(false); return; }
            let (src, l) = (CFMachPortCreateRunLoopSource(null(), tap, 0), CFRetain(CFRunLoopGetCurrent())); CFRunLoopAddSource(l, src, kCFRunLoopCommonModes); CGEventTapEnable(tap, true); TAP.store(tap, SeqCst); LOOP.store(l, SeqCst);
            let _ = tx.send(true); CFRunLoopRun();
            TAP.store(std::ptr::null_mut(), SeqCst); CFMachPortInvalidate(tap); CFRelease(src); CFRelease(tap);
        });
        rx.recv_timeout(Duration::from_secs(3)).unwrap_or(false)
    }
    pub fn stop() { let l = LOOP.swap(std::ptr::null_mut(), SeqCst); if !l.is_null() { unsafe { CFRunLoopStop(l); CFRelease(l); } } }

    fn code(k: i64) -> &'static str {   // 画面上没有的键，当作空格
        match k {
            0 => "KeyA", 1 => "KeyS", 2 => "KeyD", 3 => "KeyF", 4 => "KeyH", 5 => "KeyG", 6 => "KeyZ", 7 => "KeyX", 8 => "KeyC", 9 => "KeyV", 11 => "KeyB", 12 => "KeyQ", 13 => "KeyW", 14 => "KeyE", 15 => "KeyR", 16 => "KeyY", 17 => "KeyT", 31 => "KeyO", 32 => "KeyU", 34 => "KeyI", 35 => "KeyP", 37 => "KeyL", 38 => "KeyJ", 40 => "KeyK", 45 => "KeyN", 46 => "KeyM",
            18 | 83 => "Digit1", 19 | 84 => "Digit2", 20 | 85 => "Digit3", 21 | 86 => "Digit4", 23 | 87 => "Digit5", 22 | 88 => "Digit6", 26 | 89 => "Digit7", 28 | 91 => "Digit8", 25 | 92 => "Digit9", 29 | 82 => "Digit0",
            24 => "Equal", 27 => "Minus", 30 => "BracketRight", 33 => "BracketLeft", 39 => "Quote", 41 => "Semicolon", 42 => "Backslash", 43 => "Comma", 44 => "Slash", 47 => "Period", 50 | 10 => "Backquote",
            36 => "Enter", 76 => "NumpadEnter", 48 => "Tab", 51 => "Backspace", 53 => "Escape", 117 => "Delete", 57 => "CapsLock", 123 => "ArrowLeft", 124 => "ArrowRight", 125 => "ArrowDown", 126 => "ArrowUp",
            54 => "MetaRight", 55 => "MetaLeft", 56 => "ShiftLeft", 60 => "ShiftRight", 58 => "AltLeft", 61 => "AltRight", 59 => "ControlLeft", 62 => "ControlRight", _ => "Space",
        }
    }
}
