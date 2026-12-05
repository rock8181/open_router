//! 데이터베이스 모듈

use std::path::Path;
use std::sync::Arc;
use rusqlite::{Connection, Result as SqliteResult, params, Row};
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tracing::{debug, info, warn};

#[derive(Error, Debug)]
pub enum DatabaseError {
    #[error("SQLite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),
    #[error("Not found: {0}")]
    NotFound(String),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

pub type DatabaseResult<T> = Result<T, DatabaseError>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Document {
    pub id: String,
    pub root: String,
    pub path: String,
    pub name: String,
    pub content: String,
    pub html: Option<String>,
    pub size: i64,
    pub modified_at: String,
    pub created_at: String,
    pub root_path: Option<String>,
    pub extension: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Progress {
    pub id: String,
    pub document_id: String,
    pub status: String,
    pub completed_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Memo {
    pub id: String,
    pub document_id: String,
    pub content: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChecklistItem {
    pub id: String,
    pub document_id: String,
    pub item_text: String,
    pub is_checked: bool,
    pub order_index: i32,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Tag {
    pub id: String,
    pub name: String,
    pub count: i32,
    pub color: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Recent {
    pub id: String,
    pub document_id: String,
    pub accessed_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Favorite {
    pub id: String,
    pub document_id: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Setting {
    pub key: String,
    pub value: String,
    pub updated_at: String,
}

pub struct Database {
    conn: Arc<std::sync::Mutex<Connection>>,
}

impl Database {
    pub fn new(db_path: &Path) -> DatabaseResult<Self> {
        let conn = Connection::open(db_path)?;
        
        // WAL 모드 활성화로 동시성 향상
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "synchronous", "NORMAL")?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        conn.pragma_update(None, "busy_timeout", "5000")?;
        
        info!("Database opened at: {:?}", db_path);
        
        Ok(Self {
            conn: Arc::new(std::sync::Mutex::new(conn)),
        })
    }

    pub fn get_connection(&self) -> Arc<std::sync::Mutex<Connection>> {
        self.conn.clone()
    }

    // 문서 관련
    pub fn insert_document(&self, doc: &Document) -> DatabaseResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT OR REPLACE INTO documents (id, root, path, name, content, html, size, modified_at, created_at, root_path, extension)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                doc.id, doc.root, doc.path, doc.name, doc.content, doc.html,
                doc.size, doc.modified_at, doc.created_at, doc.root_path, doc.extension
            ],
        )?;
        Ok(())
    }

    pub fn get_document(&self, root: &str, path: &str) -> DatabaseResult<Option<Document>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, root, path, name, content, html, size, modified_at, created_at, root_path, extension
             FROM documents WHERE root = ?1 AND path = ?2"
        )?;
        let mut rows = stmt.query(params![root, path])?;
        
        if let Some(row) = rows.next()? {
            Ok(Some(self.row_to_document(row)?))
        } else {
            Ok(None)
        }
    }

    pub fn get_documents(&self, root: Option<&str>, dir: Option<&str>, limit: Option<i32>, offset: Option<i32>) -> DatabaseResult<Vec<Document>> {
        let conn = self.conn.lock().unwrap();
        let mut query = String::from(
            "SELECT id, root, path, name, content, html, size, modified_at, created_at, root_path, extension
             FROM documents WHERE 1=1"
        );
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
        
        if let Some(root) = root {
            query.push_str(" AND root = ?");
            params_vec.push(Box::new(root.to_string()));
        }
        if let Some(dir) = dir {
            if !dir.is_empty() {
                query.push_str(" AND path LIKE ?");
                params_vec.push(Box::new(format!("{}%", dir)));
            }
        }
        
        query.push_str(" ORDER BY modified_at DESC");
        
        if let Some(limit) = limit {
            query.push_str(" LIMIT ?");
            params_vec.push(Box::new(limit));
        }
        if let Some(offset) = offset {
            query.push_str(" OFFSET ?");
            params_vec.push(Box::new(offset));
        }
        
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(&query)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        let mut rows = stmt.query(rusqlite::params_from_iter(params_refs))?;
        
        let mut docs = Vec::new();
        while let Some(row) = rows.next()? {
            docs.push(self.row_to_document(row)?);
        }
        Ok(docs)
    }

    pub fn search_documents(&self, query: &str, root: Option<&str>, limit: Option<i32>) -> DatabaseResult<Vec<Document>> {
        let conn = self.conn.lock().unwrap();
        let mut sql = String::from(
            "SELECT id, root, path, name, content, html, size, modified_at, created_at, root_path, extension
             FROM documents WHERE (name LIKE ?1 OR content LIKE ?1)"
        );
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(format!("%{}%", query))];
        
        if let Some(root) = root {
            sql.push_str(" AND root = ?");
            params_vec.push(Box::new(root.to_string()));
        }
        
        sql.push_str(" ORDER BY 
            CASE WHEN name LIKE ?1 THEN 10 ELSE 0 END +
            CASE WHEN content LIKE ?1 THEN 5 ELSE 0 END DESC");
        
        if let Some(limit) = limit {
            sql.push_str(" LIMIT ?");
            params_vec.push(Box::new(limit));
        }
        
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        let mut rows = stmt.query(rusqlite::params_from_iter(params_refs))?;
        
        let mut docs = Vec::new();
        while let Some(row) = rows.next()? {
            docs.push(self.row_to_document(row)?);
        }
        Ok(docs)
    }

    pub fn get_tags(&self) -> DatabaseResult<Vec<Tag>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, name, count, color, created_at FROM tags ORDER BY count DESC, name")?;
        let mut rows = stmt.query([])?;
        
        let mut tags = Vec::new();
        while let Some(row) = rows.next()? {
            tags.push(Tag {
                id: row.get(0)?,
                name: row.get(1)?,
                count: row.get(2)?,
                color: row.get(3)?,
                created_at: row.get(4)?,
            });
        }
        Ok(tags)
    }

    pub fn get_documents_by_tag(&self, tag: &str, root: Option<&str>) -> DatabaseResult<Vec<Document>> {
        let conn = self.conn.lock().unwrap();
        let mut sql = String::from(
            "SELECT d.id, d.root, d.path, d.name, d.content, d.html, d.size, d.modified_at, d.created_at, d.root_path, d.extension
             FROM documents d
             JOIN document_tags dt ON d.id = dt.document_id
             JOIN tags t ON dt.tag_id = t.id
             WHERE t.name = ?1"
        );
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(tag.to_string())];
        
        if let Some(root) = root {
            sql.push_str(" AND d.root = ?");
            params_vec.push(Box::new(root.to_string()));
        }
        
        sql.push_str(" ORDER BY d.modified_at DESC");
        
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        let mut rows = stmt.query(rusqlite::params_from_iter(params_refs))?;
        
        let mut docs = Vec::new();
        while let Some(row) = rows.next()? {
            docs.push(self.row_to_document(row)?);
        }
        Ok(docs)
    }

    // 진도 관련
    pub fn get_progress(&self, document_id: &str) -> DatabaseResult<Option<Progress>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, document_id, status, completed_at, created_at, updated_at FROM progress WHERE document_id = ?1"
        )?;
        let mut rows = stmt.query(params![document_id])?;
        
        if let Some(row) = rows.next()? {
            Ok(Some(Progress {
                id: row.get(0)?,
                document_id: row.get(1)?,
                status: row.get(2)?,
                completed_at: row.get(3)?,
                created_at: row.get(4)?,
                updated_at: row.get(5)?,
            }))
        } else {
            Ok(None)
        }
    }

    pub fn toggle_complete(&self, document_id: &str) -> DatabaseResult<Progress> {
        let conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;
        
        let existing = tx.query_row(
            "SELECT id, status FROM progress WHERE document_id = ?1",
            params![document_id],
            |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        ).ok();
        
        let now = chrono::Utc::now().to_rfc3339();
        let new_status = match existing {
            Some((_, status)) if status == "completed" => "not-started",
            _ => "completed",
        };
        let completed_at = if new_status == "completed" { Some(now.clone()) } else { None };
        
        tx.execute(
            "INSERT INTO progress (id, document_id, status, completed_at, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(document_id) DO UPDATE SET
                status = excluded.status,
                completed_at = excluded.completed_at,
                updated_at = excluded.updated_at",
            params![uuid::Uuid::new_v4().to_string(), document_id, new_status, completed_at, chrono::Utc::now().to_rfc3339(), now],
        )?;
        
        tx.commit()?;
        
        Ok(Progress {
            id: uuid::Uuid::new_v4().to_string(),
            document_id: document_id.to_string(),
            status: new_status.to_string(),
            completed_at,
            created_at: chrono::Utc::now().to_rfc3339(),
            updated_at: now,
        })
    }

    pub fn get_overall_progress(&self, root: Option<&str>) -> DatabaseResult<(i32, i32, f32)> {
        let conn = self.conn.lock().unwrap();
        let mut sql = String::from(
            "SELECT COUNT(*) as total, SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) as completed
             FROM documents d
             LEFT JOIN progress p ON d.id = p.document_id"
        );
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
        
        if let Some(root) = root {
            sql.push_str(" WHERE d.root = ?");
            params_vec.push(Box::new(root.to_string()));
        }
        
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        let row = stmt.query_row(rusqlite::params_from_iter(params_refs), |row| {
            Ok((row.get::<_, i32>(0)?, row.get::<_, Option<i32>>(1)?.unwrap_or(0)))
        })?;
        
        let total = row.0;
        let completed = row.1;
        let percent = if total > 0 { (completed as f32 / total as f32) * 100.0 } else { 0.0 };
        Ok((total, completed, percent))
    }

    // 메모 관련
    pub fn get_memo(&self, document_id: &str) -> DatabaseResult<Option<Memo>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, document_id, content, created_at, updated_at FROM memos WHERE document_id = ?1"
        )?;
        let mut rows = stmt.query(params![document_id])?;
        
        if let Some(row) = rows.next()? {
            Ok(Some(Memo {
                id: row.get(0)?,
                document_id: row.get(1)?,
                content: row.get(2)?,
                created_at: row.get(3)?,
                updated_at: row.get(5)?,
            }))
        } else {
            Ok(None)
        }
    }

    pub fn save_memo(&self, document_id: &str, content: &str) -> DatabaseResult<Memo> {
        let conn = self.conn.lock().unwrap();
        let now = chrono::Utc::now().to_rfc3339();
        let id = uuid::Uuid::new_v4().to_string();
        
        conn.execute(
            "INSERT INTO memos (id, document_id, content, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(document_id) DO UPDATE SET
                content = excluded.content,
                updated_at = excluded.updated_at",
            params![id, document_id, content, now, now],
        )?;
        
        Ok(Memo {
            id,
            document_id: document_id.to_string(),
            content: content.to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub fn delete_memo(&self, document_id: &str) -> DatabaseResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute("DELETE FROM memos WHERE document_id = ?1", params![document_id])?;
        Ok(())
    }

    // 체크리스트
    pub fn get_checklist(&self, document_id: &str) -> DatabaseResult<Vec<ChecklistItem>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, document_id, item_text, is_checked, order_index, created_at, updated_at
             FROM checklists WHERE document_id = ?1 ORDER BY order_index"
        )?;
        let mut rows = stmt.query(params![document_id])?;
        
        let mut items = Vec::new();
        while let Some(row) = rows.next()? {
            items.push(ChecklistItem {
                id: row.get(0)?,
                document_id: row.get(1)?,
                item_text: row.get(2)?,
                is_checked: row.get::<_, i32>(3)? == 1,
                order_index: row.get(4)?,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            });
        }
        Ok(items)
    }

    pub fn update_checklist(&self, document_id: &str, items: Vec<ChecklistItem>) -> DatabaseResult<()> {
        let conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;
        
        tx.execute("DELETE FROM checklists WHERE document_id = ?1", params![document_id])?;
        
        for (index, item) in items.iter().enumerate() {
            tx.execute(
                "INSERT INTO checklists (id, document_id, item_text, is_checked, order_index, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    item.id.clone(),
                    document_id,
                    item.item_text.clone(),
                    if item.is_checked { 1 } else { 0 },
                    index as i32,
                    item.created_at.clone(),
                    item.updated_at.clone(),
                ],
            )?;
        }
        
        tx.commit()?;
        Ok(())
    }

    // 즐겨찾기
    pub fn get_favorites(&self) -> DatabaseResult<Vec<Favorite>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, document_id, created_at FROM favorites")?;
        let mut rows = stmt.query([])?;
        
        let mut favs = Vec::new();
        while let Some(row) = rows.next()? {
            favs.push(Favorite {
                id: row.get(0)?,
                document_id: row.get(1)?,
                created_at: row.get(2)?,
            });
        }
        Ok(favs)
    }

    pub fn toggle_favorite(&self, document_id: &str) -> DatabaseResult<bool> {
        let conn = self.conn.lock().unwrap();
        let existing = conn.query_row(
            "SELECT id FROM favorites WHERE document_id = ?1",
            params![document_id],
            |row| row.get::<_, String>(0)
        ).ok();
        
        let is_favorite = existing.is_none();
        
        if is_favorite {
            conn.execute(
                "INSERT INTO favorites (id, document_id, created_at) VALUES (?1, ?2, ?3)",
                params![uuid::Uuid::new_v4().to_string(), document_id, chrono::Utc::now().to_rfc3339()],
            )?;
        } else {
            conn.execute("DELETE FROM favorites WHERE document_id = ?1", params![document_id])?;
        }
        
        Ok(is_favorite)
    }

    // 최근 문서
    pub fn get_recent(&self, limit: Option<i32>) -> DatabaseResult<Vec<Recent>> {
        let conn = self.conn.lock().unwrap();
        let limit = limit.unwrap_or(10);
        let mut stmt = conn.prepare(
            "SELECT id, document_id, accessed_at FROM recent ORDER BY accessed_at DESC LIMIT ?1"
        )?;
        let mut rows = stmt.query(params![limit])?;
        
        let mut recent = Vec::new();
        while let Some(row) = rows.next()? {
            recent.push(Recent {
                id: row.get(0)?,
                document_id: row.get(1)?,
                accessed_at: row.get(2)?,
            });
        }
        Ok(recent)
    }

    pub fn add_recent(&self, document_id: &str) -> DatabaseResult<()> {
        let conn = self.conn.lock().unwrap();
        let now = chrono::Utc::now().to_rfc3339();
        let id = uuid::Uuid::new_v4().to_string();
        
        conn.execute(
            "INSERT INTO recent (id, document_id, accessed_at) VALUES (?1, ?2, ?3)
             ON CONFLICT(document_id) DO UPDATE SET accessed_at = excluded.accessed_at",
            params![id, document_id, now],
        )?;
        
        // 최대 50개만 유지
        conn.execute(
            "DELETE FROM recent WHERE id NOT IN (
                SELECT id FROM recent ORDER BY accessed_at DESC LIMIT 50
            )",
            [],
        )?;
        
        Ok(())
    }

    // 설정
    pub fn get_setting(&self, key: &str) -> DatabaseResult<Option<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT value FROM settings WHERE key = ?1")?;
        let mut rows = stmt.query(params![key])?;
        
        if let Some(row) = rows.next()? {
            Ok(Some(row.get(0)?))
        } else {
            Ok(None)
        }
    }

    pub fn get_all_settings(&self) -> DatabaseResult<Vec<Setting>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT key, value, updated_at FROM settings")?;
        let mut rows = stmt.query([])?;
        
        let mut settings = Vec::new();
        while let Some(row) = rows.next()? {
            settings.push(Setting {
                key: row.get(0)?,
                value: row.get(1)?,
                updated_at: row.get(2)?,
            });
        }
        Ok(settings)
    }

    pub fn update_setting(&self, key: &str, value: &str) -> DatabaseResult<()> {
        let conn = self.conn.lock().unwrap();
        let now = chrono::Utc::now().to_rfc3339();
        conn.execute(
            "INSERT INTO settings (key, value, updated_at) VALUES (?1, ?2, ?3)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
            params![key, value, now],
        )?;
        Ok(())
    }

    fn row_to_document(&self, row: &Row) -> DatabaseResult<Document> {
        Ok(Document {
            id: row.get(0)?,
            root: row.get(1)?,
            path: row.get(2)?,
            name: row.get(3)?,
            content: row.get(4)?,
            html: row.get(5)?,
            size: row.get(6)?,
            modified_at: row.get(7)?,
            created_at: row.get(8)?,
            root_path: row.get(9)?,
            extension: row.get(10)?,
        })
    }
}