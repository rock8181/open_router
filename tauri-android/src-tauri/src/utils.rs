//! 유틸리티 함수들

use std::path::Path;
use uuid::Uuid;
use chrono::{DateTime, Utc, Local};
use regex::Regex;
use base64::{Engine as _, engine::general_purpose};
use tracing::{debug, info};

/// 고유 ID 생성
pub fn generate_id() -> String {
    Uuid::new_v4().to_string()
}

/// 현재 시간을 RFC3339 형식으로 반환
pub fn now_rfc3339() -> String {
    Utc::now().to_rfc3339()
}

/// 로컬 시간으로 변환
pub fn to_local_time(rfc3339: &str) -> Option<DateTime<Local>> {
    DateTime::parse_from_rfc3339(rfc3339)
        .ok()
        .map(|dt| dt.with_timezone(&Local))
}

/// 파일 크기 포맷팅
pub fn format_file_size(bytes: i64) -> String {
    const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB"];
    let mut size = bytes as f64;
    let mut unit_index = 0;
    
    while size >= 1024.0 && unit_index < UNITS.len() - 1 {
        size /= 1024.0;
        unit_index += 1;
    }
    
    if unit_index == 0 {
        format!("{} {}", size as i64, UNITS[unit_index])
    } else {
        format!("{:.1} {}", size, UNITS[unit_index])
    }
}

/// 상대 시간 포맷팅 (예: "3분 전", "2시간 전")
pub fn format_relative_time(rfc3339: &str) -> String {
    if let Ok(dt) = DateTime::parse_from_rfc3339(rfc3339) {
        let now = Utc::now();
        let duration = now.signed_duration_since(dt);
        
        let seconds = duration.num_seconds();
        let minutes = duration.num_minutes();
        let hours = duration.num_hours();
        let days = duration.num_days();
        
        if seconds < 60 {
            "방금 전".to_string()
        } else if minutes < 60 {
            format!("{}분 전", minutes)
        } else if hours < 24 {
            format!("{}시간 전", hours)
        } else if days < 7 {
            format!("{}일 전", days)
        } else {
            format!("{}주 전", days / 7)
        }
    } else {
        "알 수 없음".to_string()
    }
}

/// 마크다운을 HTML로 변환 (간단한 버전)
pub fn markdown_to_html(markdown: &str) -> String {
    // 실제로는 pulldown-cmark 같은 라이브러리 사용 권장
    // 여기서는 간단한 변환만 수행
    let mut html = markdown.to_string();
    
    // 헤더
    html = regex_replace(&html, r"^### (.*$)", "<h3>$1</h3>");
    html = regex_replace(&html, r"^## (.*$)", "<h2>$1</h2>");
    html = regex_replace(&html, r"^# (.*$)", "<h1>$1</h1>");
    
    // 볼드/이탤릭
    html = regex_replace(&html, r"\*\*(.*?)\*\*", "<strong>$1</strong>");
    html = regex_replace(&html, r"\*(.*?)\*", "<em>$1</em>");
    
    // 코드
    html = regex_replace(&html, r"`([^`]+)`", "<code>$1</code>");
    html = regex_replace(&html, r"```([\s\S]*?)```", "<pre><code>$1</code></pre>");
    
    // 링크
    html = regex_replace(&html, r"\[([^\]]+)\]\(([^)]+)\)", "<a href=\"$2\">$1</a>");
    
    // 줄바꿈
    html = html.replace('\n', "<br>");
    
    html
}

fn regex_replace(text: &str, pattern: &str, replacement: &str) -> String {
    Regex::new(pattern).unwrap().replace_all(text, replacement).to_string()
}

/// Base64 인코딩
pub fn base64_encode(data: &[u8]) -> String {
    general_purpose::STANDARD.encode(data)
}

/// Base64 디코딩
pub fn base64_decode(encoded: &str) -> Result<Vec<u8>, base64::DecodeError> {
    general_purpose::STANDARD.decode(encoded)
}

/// 파일 확장자 추출
pub fn get_file_extension(path: &str) -> Option<String> {
    Path::new(path)
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_lowercase())
}

/// 파일명에서 확장자 제거
pub fn strip_extension(filename: &str) -> String {
    Path::new(filename)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(filename)
        .to_string()
}

/// 안전한 파일명 생성
pub fn sanitize_filename(filename: &str) -> String {
    filename
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if c.is_control() => '_',
            c => c,
        })
        .collect()
}

/// 경로 결합
pub fn join_paths(base: &str, relative: &str) -> String {
    Path::new(base).join(relative).to_string_lossy().to_string()
}

/// 파일 존재 여부 확인
pub fn file_exists(path: &str) -> bool {
    Path::new(path).exists()
}

/// 디렉토리 생성
pub fn ensure_dir(path: &str) -> std::io::Result<()> {
    std::fs::create_dir_all(path)
}

/// JSON 예쁘게 출력
pub fn pretty_json<T: serde::Serialize>(value: &T) -> Result<String, serde_json::Error> {
    serde_json::to_string_pretty(value)
}

/// JSON 파싱
pub fn parse_json<T: serde::de::DeserializeOwned>(json: &str) -> Result<T, serde_json::Error> {
    serde_json::from_str(json)
}

/// HTML 이스케이프
pub fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

/// HTML 이스케이프 해제
pub fn unescape_html(text: &str) -> String {
    text.replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
}

/// 텍스트 자르기 (말줄임표 추가)
pub fn truncate(text: &str, max_len: usize) -> String {
    if text.len() <= max_len {
        text.to_string()
    } else {
        format!("{}...", &text[..max_len.saturating_sub(3)])
    }
}

/// 단어 수 세기
pub fn count_words(text: &str) -> usize {
    text.split_whitespace().count()
}

/// 읽기 시간 추정 (분)
pub fn estimate_reading_time(text: &str) -> u32 {
    const WORDS_PER_MINUTE: u32 = 200;
    let words = count_words(text);
    ((words as f32 / WORDS_PER_MINUTE as f32).ceil() as u32).max(1)
}

/// 색상 헥스 코드 검증
pub fn is_valid_hex_color(color: &str) -> bool {
    let re = Regex::new(r"^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$").unwrap();
    re.is_match(color)
}

/// 랜덤 색상 생성
pub fn random_color() -> String {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    format!("#{:06x}", rng.gen::<u32>() & 0xFFFFFF)
}

/// 딥 링크 파싱
pub fn parse_deep_link(url: &str) -> Option<(String, std::collections::HashMap<String, String>)> {
    let url = url::Url::parse(url).ok()?;
    let path = url.path().to_string();
    let query: std::collections::HashMap<String, String> = url.query_pairs()
        .map(|(k, v)| (k.to_string(), v.to_string()))
        .collect();
    Some((path, query))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_format_file_size() {
        assert_eq!(format_file_size(500), "500 B");
        assert_eq!(format_file_size(1024), "1.0 KB");
        assert_eq!(format_file_size(1024 * 1024), "1.0 MB");
    }

    #[test]
    fn test_format_relative_time() {
        let now = Utc::now().to_rfc3339();
        assert_eq!(format_relative_time(&now), "방금 전");
    }

    #[test]
    fn test_format_relative_time_minutes() {
        let five_min_ago = (Utc::now() - chrono::Duration::minutes(5)).to_rfc3339();
        assert_eq!(format_relative_time(&five_min_ago), "5분 전");
    }

    #[test]
    fn test_sanitize_filename() {
        assert_eq!(sanitize_filename("test/file.txt"), "test_file.txt");
        assert_eq!(sanitize_filename("test:file.txt"), "test_file.txt");
    }

    #[test]
    fn test_truncate() {
        assert_eq!(truncate("hello", 10), "hello");
        assert_eq!(truncate("hello world", 8), "hello...");
    }

    #[test]
    fn test_count_words() {
        assert_eq!(count_words("hello world"), 2);
        assert_eq!(count_words("  hello   world  "), 2);
    }

    #[test]
    fn test_estimate_reading_time() {
        assert_eq!(estimate_reading_time("hello world"), 1);
        assert_eq!(estimate_reading_time(&"word ".repeat(200)), 1);
        assert_eq!(estimate_reading_time(&"word ".repeat(400)), 2);
    }

    #[test]
    fn test_base64() {
        let data = b"hello world";
        let encoded = base64_encode(data);
        let decoded = base64_decode(&encoded).unwrap();
        assert_eq!(decoded, data);
    }
}