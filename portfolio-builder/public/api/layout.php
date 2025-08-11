<?php
require_once __DIR__ . '/db.php';

$user = require_auth();
$db = get_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $db->prepare('SELECT data, updated_at FROM layouts WHERE user_id = :uid LIMIT 1');
    $stmt->execute([':uid' => $user['id']]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    $data = $row ? json_decode($row['data'], true) : [];
    json_response(['layout' => $data, 'updated_at' => $row['updated_at'] ?? null]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = require_json();
    $layout = $input['layout'] ?? [];
    if (!is_array($layout)) {
        json_response(['error' => 'Invalid payload'], 400);
    }
    $json = json_encode($layout, JSON_UNESCAPED_UNICODE);

    // Upsert
    $stmt = $db->prepare('INSERT INTO layouts (user_id, data, updated_at) VALUES (:uid, :data, CURRENT_TIMESTAMP)
                          ON CONFLICT(user_id) DO UPDATE SET data = :data2, updated_at = CURRENT_TIMESTAMP');
    $stmt->execute([':uid' => $user['id'], ':data' => $json, ':data2' => $json]);

    json_response(['ok' => true]);
}

json_response(['error' => 'Method not allowed'], 405);