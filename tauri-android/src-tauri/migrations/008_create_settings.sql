CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 기본 설정값
INSERT OR IGNORE INTO settings (key, value) VALUES
    ('theme', 'system'),
    ('font_size', '16'),
    ('font_family', 'Noto Serif KR'),
    ('line_height', '1.8'),
    ('auto_sync', 'true'),
    ('sync_interval', '300'),
    ('notifications_enabled', 'true'),
    ('daily_reminder_time', '09:00'),
    ('weekly_review_day', '0'),
    ('language', 'ko'),
    ('auto_save_memo', 'true'),
    ('show_line_numbers', 'false'),
    ('word_wrap', 'true'),
    ('highlight_current_line', 'true'),
    ('show_minimap', 'false'),
    ('vim_mode', 'false');