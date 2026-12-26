#![windows_subsystem = "windows"]

use std::fs;
use std::path::PathBuf;
use std::process::Command;

const APP_EXE: &[u8] = include_bytes!("../target/release/dongu-pc.exe");
const LOADER_DLL: &[u8] = include_bytes!("../../WebView2Loader.dll");

fn fnv1a_extend(mut hash: u64, bytes: &[u8]) -> u64 {
    for &b in bytes {
        hash ^= b as u64;
        hash = hash.wrapping_mul(1099511628211);
    }
    hash
}

fn runtime_tag() -> String {
    let mut h = 14695981039346656037u64;
    h = fnv1a_extend(h, &(APP_EXE.len() as u64).to_le_bytes());
    h = fnv1a_extend(h, APP_EXE);
    h = fnv1a_extend(h, &(LOADER_DLL.len() as u64).to_le_bytes());
    h = fnv1a_extend(h, LOADER_DLL);
    format!("{:016x}", h)
}

fn runtime_dir() -> PathBuf {
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    base.join("DonguPC").join("runtime")
}

fn main() {
    let dir = runtime_dir();
    if fs::create_dir_all(&dir).is_err() {
        return;
    }

    let tag_path = dir.join("runtime.tag");
    let exe_path = dir.join("dongu-pc-core.exe");
    let dll_path = dir.join("WebView2Loader.dll");

    let expected_tag = runtime_tag();
    let existing_tag = fs::read_to_string(&tag_path).unwrap_or_default();

    let needs_extract = existing_tag.trim() != expected_tag
        || !exe_path.is_file()
        || !dll_path.is_file();

    if needs_extract {
        if fs::write(&dll_path, LOADER_DLL).is_err() {
            return;
        }
        if fs::write(&exe_path, APP_EXE).is_err() {
            return;
        }
        let _ = fs::write(&tag_path, expected_tag);
    }

    let _ = Command::new(&exe_path)
        .current_dir(&dir)
        .spawn();
}
