<?php
require_once __DIR__ . '/db.php';

try {
    $db = get_db();

    $db->exec('CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
    )');

    $db->exec('CREATE TABLE IF NOT EXISTS layouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        data TEXT NOT NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )');

    // Seed demo user if not exists
    $stmt = $db->prepare('SELECT id FROM users WHERE username = :u LIMIT 1');
    $stmt->execute([':u' => 'demo']);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$existing) {
        $passwordHash = password_hash('demo123', PASSWORD_DEFAULT);
        $ins = $db->prepare('INSERT INTO users (username, password_hash) VALUES (:u, :p)');
        $ins->execute([':u' => 'demo', ':p' => $passwordHash]);
    }

    json_response(['ok' => true, 'message' => 'Database initialized. Demo login: demo / demo123']);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => $e->getMessage()], 500);
}