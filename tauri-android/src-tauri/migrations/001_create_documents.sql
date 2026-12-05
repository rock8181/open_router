CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    root TEXT NOT NULL,
    path TEXT NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    html TEXT,
    size INTEGER NOT NULL,
    modified_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    root_path TEXT,
    extension TEXT,
    UNIQUE(root, path)
);

CREATE INDEX IF NOT EXISTS idx_documents_root ON documents(root);
CREATE INDEX IF NOT EXISTS idx_documents_name ON documents(name);
CREATE INDEX IF NOT EXISTS idx_documents_modified ON documents(modified_at DESC);