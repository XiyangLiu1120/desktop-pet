// 两个系统不一样的地方：坐标、浮在最上面的窗口、Mac 的权限和安装位置。
// 坐标的单位：Mac 用点，Windows 用像素；unit() 是一个网页像素等于多少单位
use std::path::PathBuf;
use tauri::{AppHandle, WebviewWindow};

pub struct Screen { pub x: f64, pub y: f64, pub w: f64, pub h: f64, pub unit: f64 }   // 去掉任务栏、菜单栏以后能用的地方

const MAC: bool = cfg!(target_os = "macos");
pub fn unit(w: &WebviewWindow) -> f64 { if MAC { 1.0 } else { w.scale_factor().unwrap_or(1.0) } }
pub fn bounds(w: &WebviewWindow) -> (f64, f64, f64, f64) {
    let (p, s, k) = (w.outer_position().unwrap_or_default(), w.outer_size().unwrap_or_default(), if MAC { w.scale_factor().unwrap_or(1.0) } else { 1.0 });
    (p.x as f64 / k, p.y as f64 / k, s.width as f64 / k, s.height as f64 / k)
}
pub fn move_to(w: &WebviewWindow, x: f64, y: f64) { let _ = if MAC { w.set_position(tauri::LogicalPosition::new(x, y)) } else { w.set_position(tauri::PhysicalPosition::new(x.round() as i32, y.round() as i32)) }; }
pub fn screens(w: &WebviewWindow) -> Vec<Screen> {   // 主屏排第一
    let first = w.primary_monitor().ok().flatten(); let at = first.as_ref().map(|m| *m.position());
    first.into_iter().chain(w.available_monitors().unwrap_or_default().into_iter().filter(|m| Some(*m.position()) != at)).map(|m| {
        let (a, f) = (m.work_area(), m.scale_factor()); let k = if MAC { f } else { 1.0 };
        Screen { x: a.position.x as f64 / k, y: a.position.y as f64 / k, w: a.size.width as f64 / k, h: a.size.height as f64 / k, unit: if MAC { 1.0 } else { f } }
    }).collect()
}
pub fn lost(w: &WebviewWindow) -> bool { let (x, y, bw, bh) = bounds(w); let s = screens(w); !s.is_empty() && !s.iter().any(|s| x + bw > s.x && x < s.x + s.w && y + bh > s.y && y < s.y + s.h) }

#[cfg(not(target_os = "macos"))]
mod other {
    use super::*;
    pub fn cursor(app: &AppHandle) -> Option<(f64, f64)> { app.cursor_position().ok().map(|p| (p.x, p.y)) }
    pub fn float(_: &WebviewWindow) {}
    pub fn show(w: &WebviewWindow) { let _ = w.show(); }
    pub fn trusted(_: bool) -> bool { true }
    pub fn trusted_now() -> bool { true }
    pub fn outside() -> bool { false }
    pub fn move_in() -> Option<PathBuf> { None }
    pub fn reopen(_: Option<PathBuf>, _: &[&str]) {}
    pub fn ask_again(_: &str) {}
}
#[cfg(not(target_os = "macos"))]
pub use other::*;

#[cfg(target_os = "macos")]
mod mac {
    use super::*;
    use objc2::{msg_send, runtime::{AnyClass, AnyObject, NSObjectProtocol}, ClassType};
    use objc2_app_kit::{NSPanel, NSWindow, NSWindowCollectionBehavior, NSWindowStyleMask};
    use objc2_foundation::{ns_string, NSDictionary, NSNumber, NSString};
    use std::{ffi::c_void, path::Path, process::Command};

    #[link(name = "ApplicationServices", kind = "framework")]
    extern "C" {
        fn AXIsProcessTrustedWithOptions(options: *const c_void) -> bool;
        fn object_setClass(o: *mut AnyObject, c: *const AnyClass) -> *const AnyClass;
    }
    pub fn cursor(_: &AppHandle) -> Option<(f64, f64)> { crate::input::pointer() }

    fn window(w: &WebviewWindow) -> Option<&NSWindow> { w.ns_window().ok().map(|p| unsafe { &*(p as *const NSWindow) }) }
    pub fn float(w: &WebviewWindow) {   // 换成浮动面板：点它、拖它都不会抢走正在打字的窗口；全屏的软件上面也看得到
        let Some(n) = window(w) else { return };
        unsafe {
            object_setClass(n as *const NSWindow as *mut AnyObject, NSPanel::class()); let p = &*(n as *const NSWindow as *const NSPanel);
            n.setStyleMask(n.styleMask() | NSWindowStyleMask::NonactivatingPanel); p.setFloatingPanel(true); p.setBecomesKeyOnlyIfNeeded(true); n.setHidesOnDeactivate(false);
            // 窗口建好以后再改样式，系统那边不会跟着变，要另外说一声“点了不激活”（Chromium 也是这样做的）
            if n.respondsToSelector(objc2::sel!(_setPreventsActivation:)) { let _: () = msg_send![n, _setPreventsActivation: true]; }
            n.setCollectionBehavior(NSWindowCollectionBehavior::CanJoinAllSpaces | NSWindowCollectionBehavior::FullScreenAuxiliary | NSWindowCollectionBehavior::Stationary | NSWindowCollectionBehavior::IgnoresCycle);
        }
    }
    pub fn show(w: &WebviewWindow) { if let Some(n) = window(w) { unsafe { let _: () = msg_send![n, orderFrontRegardless]; } } }

    pub fn trusted(ask: bool) -> bool {
        let o: objc2::rc::Retained<NSDictionary<NSString, NSNumber>> = NSDictionary::from_slices(&[ns_string!("AXTrustedCheckOptionPrompt")], &[&*NSNumber::new_bool(ask)]);
        unsafe { AXIsProcessTrustedWithOptions(&*o as *const _ as *const c_void) }
    }
    // 系统只在软件刚打开时认真查一次权限，之后一直给旧答案。另开一个自己去问，才知道现在有没有
    pub fn trusted_now() -> bool { std::env::current_exe().is_ok_and(|e| Command::new(e).arg("--trusted").status().is_ok_and(|s| s.success())) }
    fn bundle() -> Option<PathBuf> { let p = std::env::current_exe().ok()?.ancestors().nth(3)?.to_path_buf(); p.extension().is_some_and(|e| e == "app").then_some(p) }
    pub fn outside() -> bool { bundle().is_some_and(|b| !b.starts_with("/Applications") && !dirs::home_dir().is_some_and(|h| b.starts_with(h.join("Applications")))) }
    fn run(cmd: &str, args: &[&std::ffi::OsStr]) -> bool { Command::new(cmd).args(args).status().is_ok_and(|s| s.success()) }
    pub fn move_in() -> Option<PathBuf> {   // 先拷到旁边，拷好了再换掉旧的
        let from = bundle()?; let to = Path::new("/Applications").join(from.file_name()?); let next = to.with_extension("new");
        let _ = std::fs::remove_dir_all(&next); if !run("/usr/bin/ditto", &[from.as_os_str(), next.as_os_str()]) { let _ = std::fs::remove_dir_all(&next); return None; }
        if to.exists() && std::fs::remove_dir_all(&to).is_err() || std::fs::rename(&next, &to).is_err() { let _ = std::fs::remove_dir_all(&next); return None; }
        run("/usr/bin/xattr", &["-dr".as_ref(), "com.apple.quarantine".as_ref(), to.as_os_str()]); Some(to)   // 用户已经同意打开过这一份，不用再问一遍
    }
    pub fn reopen(app: Option<PathBuf>, args: &[&str]) {   // 等这一份退出了再开
        let test = std::env::var("PET_TEST").ok().filter(|_| !args.is_empty()).map(|t| format!("PET_TEST={t}")).unwrap_or("PET=1".into());
        if let Some(b) = app.or_else(bundle) { let _ = Command::new("/bin/sh").args(["-c", "sleep 1; a=$0; t=$1; shift; /usr/bin/open -n --env \"$t\" --env PET_WAIT=24000 \"$a\" --args \"$@\""]).arg(b).arg(test).args(args).spawn(); }
    }
    pub fn ask_again(id: &str) {
        run("/usr/bin/tccutil", &["reset".as_ref(), "Accessibility".as_ref(), id.as_ref()]); trusted(true);
        run("/usr/bin/open", &["x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility".as_ref()]);
    }
}
#[cfg(target_os = "macos")]
pub use mac::*;
