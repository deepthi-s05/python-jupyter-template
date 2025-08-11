<?php
require_once __DIR__ . '/db.php';

ensure_session();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$input = require_json();
$username = trim((string)($input['username'] ?? ''));
$password = (string)($input['password'] ?? '');

if ($username === '' || $password === '') {
    json_response(['error' => 'Missing username or password'], 400);
}

try {
    $db = get_db();
    $stmt = $db->prepare('SELECT id, username, password_hash FROM users WHERE username = :u LIMIT 1');
    $stmt->execute([':u' => $username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['error' => 'Invalid credentials'], 401);
    }

    $_SESSION['user_id'] = (int)$user['id'];

    json_response(['ok' => true, 'user' => ['id' => (int)$user['id'], 'username' => $user['username']]]);
} catch (Throwable $e) {
    json_response(['error' => $e->getMessage()], 500);
}