CREATE TABLE IF NOT EXISTS recent (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    accessed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recent_accessed ON recent(accessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_recent_document ON recent(document_id);