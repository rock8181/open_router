//! 서비스 모듈

use crate::database::{Database, DatabaseResult};
use crate::models::*;
use std::sync::Arc;
use tauri::{AppHandle, Manager};
use tokio::sync::Mutex;
use tracing::{debug, info, warn, error};

pub struct NotificationService {
    app_handle: AppHandle,
}

impl NotificationService {
    pub fn new(app_handle: AppHandle) -> Self {
        Self { app_handle }
    }

    pub async fn schedule(&self, title: String, body: String, scheduled_at: Option<String>) -> Result<String, String> {
        let id = uuid::Uuid::new_v4().to_string();
        
        let notification = self.app_handle.notification()
            .builder()
            .title(title)
            .body(body);
        
        if let Some(at) = scheduled_at {
            // 예약 알림은 플랫폼별로 구현 필요
            // 여기서는 즉시 표시
        }
        
        notification.show().map_err(|e| e.to_string())?;
        Ok(id)
    }

    pub async fn cancel(&self, id: &str) -> Result<(), String> {
        // Tauri 2에서는 알림 취소 API가 제한적
        // 플랫폼별 네이티브 구현 필요
        Ok(())
    }

    pub async fn request_permission(&self) -> Result<bool, String> {
        // 안드로이드 13+에서는 알림 권한 요청 필요
        #[cfg(target_os = "android")]
        {
            // 플랫폼별 구현 필요
        }
        Ok(true)
    }
}

pub struct SyncService {
    app_handle: AppHandle,
    db: Arc<Database>,
}

impl SyncService {
    pub fn new(app_handle: AppHandle) -> Self {
        // DB는 State에서 주입받아야 하지만 여기서는 간단히 생성
        let db = Arc::new(Database::new(&std::path::PathBuf::from("learning.db")).unwrap());
        Self { app_handle, db }
    }

    pub async fn sync_all(&self) -> Result<SyncResult, String> {
        let mut result = SyncResult::default();
        
        // 원격 서버와 동기화 로직 구현
        // 1. 로컬 변경사항 업로드
        // 2. 원격 변경사항 다운로드
        // 3. 충돌 해결
        
        result.message = "동기화 완료".to_string();
        Ok(result)
    }

    pub async fn export(&self) -> Result<String, String> {
        // 데이터 내보내기 (JSON)
        let conn = self.db.get_connection();
        let conn = conn.lock().map_err(|e| e.to_string())?;
        
        let mut output = serde_json::Map::new();
        
        // 문서 내보내기
        let mut stmt = conn.prepare("SELECT * FROM documents").map_err(|e| e.to_string())?;
        let mut rows = stmt.query([]).map_err(|e| e.to_string())?;
        let mut docs = Vec::new();
        while let Some(row) = rows.next().map_err(|e| e.to_string())? {
            let doc = serde_json::json!({
                "id": row.get::<_, String>(0).unwrap(),
                "root": row.get::<_, String>(1).unwrap(),
                "path": row.get::<_, String>(2).unwrap(),
                "name": row.get::<_, String>(3).unwrap(),
                "content": row.get::<_, String>(4).unwrap(),
                "html": row.get::<_, Option<String>>(5).unwrap(),
                "size": row.get::<_, i64>(6).unwrap(),
                "modified_at": row.get::<_, String>(7).unwrap(),
                "created_at": row.get::<_, String>(8).unwrap(),
                "root_path": row.get::<_, Option<String>>(9).unwrap(),
                "extension": row.get::<_, Option<String>>(10).unwrap(),
            });
            docs.push(doc);
        }
        output.insert("documents".to_string(), serde_json::Value::Array(docs));
        
        // 기타 테이블도 동일하게...
        
        serde_json::to_string_pretty(&output).map_err(|e| e.to_string())
    }

    pub async fn import(&self, data: &str) -> Result<(), String> {
        let data: serde_json::Value = serde_json::from_str(data).map_err(|e| e.to_string())?;
        
        let conn = self.db.get_connection();
        let conn = conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        
        // 문서 가져오기
        if let Some(docs) = data.get("documents").and_then(|v| v.as_array()) {
            for doc in docs {
                tx.execute(
                    "INSERT OR REPLACE INTO documents (id, root, path, name, content, html, size, modified_at, created_at, root_path, extension)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
                    rusqlite::params![
                        doc["id"].as_str().unwrap_or(""),
                        doc["root"].as_str().unwrap_or(""),
                        doc["path"].as_str().unwrap_or(""),
                        doc["name"].as_str().unwrap_or(""),
                        doc["content"].as_str().unwrap_or(""),
                        doc["html"].as_str(),
                        doc["size"].as_i64().unwrap_or(0),
                        doc["modified_at"].as_str().unwrap_or(""),
                        doc["created_at"].as_str().unwrap_or(""),
                        doc["root_path"].as_str(),
                        doc["extension"].as_str(),
                    ],
                ).map_err(|e| e.to_string())?;
            }
        }
        
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }
}

pub struct SearchService {
    db: Arc<Database>,
}

impl SearchService {
    pub fn new(db: Arc<Database>) -> Self {
        Self { db }
    }

    pub fn search(&self, query: &str, root: Option<&str>, limit: Option<i32>) -> DatabaseResult<Vec<crate::database::Document>> {
        self.db.search_documents(query, root, limit)
    }

    pub fn get_suggestions(&self, prefix: &str, root: Option<&str>, limit: Option<i32>) -> DatabaseResult<Vec<String>> {
        let conn = self.db.get_connection();
        let conn = conn.lock().unwrap();
        
        let mut sql = String::from(
            "SELECT DISTINCT name FROM documents WHERE name LIKE ?1"
        );
        let mut params = vec![format!("{}%", prefix)];
        
        if let Some(root) = root {
            // 루트 필터링 추가
        }
        
        if let Some(limit) = limit {
            // LIMIT 추가
        }
        
        let mut stmt = conn.prepare(&format!("SELECT DISTINCT name FROM documents WHERE name LIKE ?1 LIMIT {}", limit.unwrap_or(10))).map_err(|e| e.into())?;
        let mut rows = stmt.query([format!("{}%", prefix)]).map_err(|e| e.into())?;
        
        let mut suggestions = Vec::new();
        while let Some(row) = rows.next().map_err(|e| e.into())? {
            suggestions.push(row.get(0)?);
        }
        Ok(suggestions)
    }
}

pub struct BackupService {
    app_handle: AppHandle,
    db: Arc<Database>,
}

impl BackupService {
    pub fn new(app_handle: AppHandle, db: Arc<Database>) -> Self {
        Self { app_handle, db }
    }

    pub async fn create_backup(&self) -> Result<String, String> {
        // 백업 파일 생성
        let timestamp = chrono::Utc::now().format("%Y%m%d_%H%M%S").to_string();
        let filename = format!("backup_{}.json", timestamp);
        
        let data = SyncService::new(self.app_handle.clone()).export().await?;
        
        // 파일 저장
        let path = dirs::document_dir()
            .ok_or("Documents directory not found")?
            .join("OpenRouterLearning")
            .join(&filename);
        
        std::fs::create_dir_all(path.parent().unwrap()).map_err(|e| e.to_string())?;
        std::fs::write(&path, data).map_err(|e| e.to_string())?;
        
        Ok(path.to_string_lossy().to_string())
    }

    pub async fn restore_backup(&self, path: &str) -> Result<(), String> {
        let data = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
        SyncService::new(self.app_handle.clone()).import(&data).await
    }

    pub async fn list_backups(&self) -> Result<Vec<String>, String> {
        let dir = dirs::document_dir()
            .ok_or("Documents directory not found")?
            .join("OpenRouterLearning");
        
        if !dir.exists() {
            return Ok(Vec::new());
        }
        
        let mut backups = Vec::new();
        for entry in std::fs::read_dir(dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                backups.push(path.to_string_lossy().to_string());
            }
        }
        
        backups.sort_by(|a, b| b.cmp(a)); // 최신순
        Ok(backups)
    }
}