<?php

// Error reporting for development
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

// Database path
const DB_PATH = __DIR__ . '/../data/app.db';

function get_db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'sqlite:' . DB_PATH;
        $pdo = new PDO($dsn);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        // Enable foreign keys
        $pdo->exec('PRAGMA foreign_keys = ON');
    }
    return $pdo;
}

function ensure_session(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        // Store sessions alongside the project (ensures we can write)
        $customSessionPath = __DIR__ . '/../data/sessions';
        if (!is_dir($customSessionPath)) {
            @mkdir($customSessionPath, 0777, true);
        }
        @session_save_path($customSessionPath);
        @session_start();
    }
}

function require_json(): array {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'application/json') === false) {
        $raw = file_get_contents('php://input');
        // Allow form-encoded fallback
        if (isset($_POST) && !empty($_POST)) {
            return $_POST;
        }
        if ($raw === false || $raw === '') {
            return [];
        }
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function json_response($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data);
    exit;
}

function current_user_or_null(): ?array {
    ensure_session();
    if (!isset($_SESSION['user_id'])) {
        return null;
    }
    $db = get_db();
    $stmt = $db->prepare('SELECT id, username FROM users WHERE id = :id');
    $stmt->execute([':id' => $_SESSION['user_id']]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    return $user ?: null;
}

function require_auth(): array {
    $user = current_user_or_null();
    if ($user === null) {
        json_response(['error' => 'Unauthorized'], 401);
    }
    return $user;
}