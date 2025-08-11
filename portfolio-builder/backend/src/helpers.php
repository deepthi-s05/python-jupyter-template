<?php

declare(strict_types=1);

const APP_SECRET = 'change-this-secret';
const DATA_DIR = __DIR__ . '/../data';

function send_json(int $statusCode, array $data): void {
    http_response_code($statusCode);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function send_no_content(): void {
    http_response_code(204);
    exit;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input') ?: '';
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function enable_cors(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}

function is_options_preflight(): bool {
    return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS';
}

function create_token(string $email): string {
    $payload = base64_encode(json_encode([
        'email' => $email,
        'iat' => time(),
    ]));
    $sig = hash_hmac('sha256', $payload, APP_SECRET);
    return $payload . '.' . $sig;
}

function parse_token(string $token): ?array {
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return null;
    }
    [$payload, $sig] = $parts;
    $expected = hash_hmac('sha256', $payload, APP_SECRET);
    if (!hash_equals($expected, $sig)) {
        return null;
    }
    $decoded = json_decode(base64_decode($payload), true);
    return is_array($decoded) ? $decoded : null;
}

function require_auth(): array {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!$header || stripos($header, 'Bearer ') !== 0) {
        send_json(401, ['error' => 'Missing Authorization header']);
    }
    $token = trim(substr($header, 7));
    $claims = parse_token($token);
    if (!$claims || empty($claims['email'])) {
        send_json(401, ['error' => 'Invalid token']);
    }
    return $claims;
}

function user_storage_path(string $email): string {
    $safe = preg_replace('/[^a-zA-Z0-9_-]+/', '_', strtolower($email));
    return DATA_DIR . '/user_' . $safe . '.json';
}

function load_user_sections(string $email): array {
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0777, true);
    }
    $path = user_storage_path($email);
    if (!file_exists($path)) {
        return [];
    }
    $raw = file_get_contents($path) ?: '[]';
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function save_user_sections(string $email, array $sections): void {
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0777, true);
    }
    $path = user_storage_path($email);
    file_put_contents($path, json_encode(array_values($sections), JSON_PRETTY_PRINT));
}