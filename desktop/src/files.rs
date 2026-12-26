// 形象文件和记住的设置。放在和旧版本一样的文件夹里，换版本不用重新选
use serde_json::Value;
use std::{env, fs, path::{Path, PathBuf}, time::SystemTime};

fn var(k: &str) -> PathBuf { env::var_os(k).map(PathBuf::from).unwrap_or_default() }
pub fn home() -> PathBuf { if cfg!(windows) { var("APPDATA") } else if cfg!(target_os = "macos") { var("HOME").join("Library/Application Support") } else { var("HOME").join(".config") }.join("MyDesktopPet") }
pub fn read(name: &str) -> String { fs::read_to_string(home().join(name)).unwrap_or_default() }
pub fn read_json(name: &str) -> Value { serde_json::from_str(&read(name)).unwrap_or(Value::Null) }
pub fn write(name: &str, text: String) { let _ = fs::create_dir_all(home()); if let Err(e) = fs::write(home().join(name), text) { eprintln!("{name}: {e}"); } }
pub fn remove(name: &str) { let _ = fs::remove_file(home().join(name)); }
pub fn load(path: &Path) -> Option<String> { if fs::metadata(path).ok()?.len() > 30_000_000 { return None; } fs::read_to_string(path).ok() }

pub fn downloads() -> Option<PathBuf> { dirs::download_dir() }

const PICS: [&str; 23] = ["open", "none", "chin", "closed", "badge", "l0", "l1", "l2", "l3", "torso", "arm0", "arm1", "up", "upc", "leg", "g", "gc", "s", "sc", "b", "bc", "p", "u"];
fn pic(v: &Value) -> bool { v.as_str().and_then(|s| s.strip_prefix("data:image/webp;base64,").or_else(|| s.strip_prefix("data:image/png;base64,"))).is_some_and(|b| !b.is_empty() && b.bytes().all(|c| c.is_ascii_alphanumeric() || b"+/=".contains(&c))) }
pub fn check(text: &str) -> Option<Value> {   // 只收网站做出来的那种文件：图片必须是内嵌图片
    let c: Value = serde_json::from_str(text).ok()?; let poses = c["poses"].as_object()?;
    let head = |k: &str| c[k].is_null() || ["open", "none", "chin"].iter().all(|p| pic(&c[k][p]));
    let clean = [&c, &c["person"], &c["petHead"], &c["walker"]].into_iter().chain(poses.values()).all(|o| PICS.iter().all(|k| !o[k].is_string() || pic(&o[k])));
    // 单独版没有人；其他每一处图片字段，有就必须是内嵌图片
    (c["format"] == 1 && (c["person"].is_object() || c["petHead"].is_object()) && head("person") && head("petHead") && (c["walker"].is_null() || PICS[15..].iter().all(|k| pic(&c["walker"][k])))
        && pic(&c["poses"]["sit"]["open"]) && pic(&c["badge"]) && poses.values().all(|p| pic(&p["open"])) && clean).then_some(c)
}
pub fn newest() -> Option<PathBuf> {   // 在“下载”和它里面一层的文件夹（解压出来的）里找最新的形象文件，比现在用的还新才用
    let list = |d: &Path| fs::read_dir(d).map(|r| r.flatten().map(|e| e.path()).collect::<Vec<_>>()).unwrap_or_default(); let time = |p: &Path| fs::metadata(p).and_then(|m| m.modified()).unwrap_or(SystemTime::UNIX_EPOCH);
    let ext = |p: &Path, e: &str| p.extension().is_some_and(|x| x.eq_ignore_ascii_case(e));
    let all = list(&downloads()?).into_iter().flat_map(|p| if p.is_dir() && !ext(&p, "app") { list(&p) } else { vec![p] });
    let had = time(&home().join("character.deskpet"));
    all.filter(|p| ext(p, "deskpet") && p.is_file()).max_by_key(|p| time(p)).filter(|p| time(p) > had)
}
