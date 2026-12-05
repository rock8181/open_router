//! 조용한 독서실 - Tauri 2 모바일/데스크톱 공용 라이브러리

#[tauri::command]
fn greet(name: &str) -> String {
    format!("안녕하세요, {}님! 조용한 독서실에 오신 것을 환영합니다.", name)
}

#[tauri::command]
fn app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![greet, app_version])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
