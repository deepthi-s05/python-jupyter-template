<?php

declare(strict_types=1);

require __DIR__ . '/../src/helpers.php';

enable_cors();
if (is_options_preflight()) {
    send_no_content();
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/';
$path = parse_url($uri, PHP_URL_PATH) ?: '/';

if (str_starts_with($path, '/api/login')) {
    if ($method !== 'POST') {
        send_json(405, ['error' => 'Method Not Allowed']);
    }
    $body = read_json_body();
    $email = trim($body['email'] ?? '');
    $password = trim($body['password'] ?? '');
    if ($email === '' || $password === '') {
        send_json(400, ['error' => 'Email and password required']);
    }
    // Simple demo auth: accept any non-empty credentials
    $token = create_token($email);
    send_json(200, ['token' => $token, 'email' => $email]);
}

if (str_starts_with($path, '/api/sections')) {
    $claims = require_auth();
    $email = $claims['email'];

    // /api/sections or /api/sections/{id}
    $parts = explode('/', trim($path, '/'));
    $id = $parts[2] ?? null;

    if ($method === 'GET' && $id === null) {
        $sections = load_user_sections($email);
        send_json(200, ['sections' => $sections]);
    }

    if ($method === 'POST' && $id === null) {
        $body = read_json_body();
        $title = trim($body['title'] ?? '');
        $content = trim($body['content'] ?? '');
        if ($title === '') {
            send_json(400, ['error' => 'Title required']);
        }
        $sections = load_user_sections($email);
        $new = [
            'id' => uniqid('sec_', true),
            'title' => $title,
            'content' => $content,
        ];
        $sections[] = $new;
        save_user_sections($email, $sections);
        send_json(201, ['section' => $new]);
    }

    if ($method === 'PUT' && $id === null) {
        // Bulk replace sections (used for reorder/save)
        $body = read_json_body();
        $sections = is_array($body['sections'] ?? null) ? $body['sections'] : [];
        save_user_sections($email, $sections);
        send_no_content();
    }

    if ($id !== null) {
        $sections = load_user_sections($email);
        $index = null;
        foreach ($sections as $i => $s) {
            if (($s['id'] ?? null) === $id) {
                $index = $i;
                break;
            }
        }
        if ($index === null) {
            send_json(404, ['error' => 'Section not found']);
        }

        if ($method === 'PUT') {
            $body = read_json_body();
            $sections[$index]['title'] = trim($body['title'] ?? $sections[$index]['title']);
            $sections[$index]['content'] = (string)($body['content'] ?? $sections[$index]['content']);
            save_user_sections($email, $sections);
            send_json(200, ['section' => $sections[$index]]);
        }

        if ($method === 'DELETE') {
            array_splice($sections, (int)$index, 1);
            save_user_sections($email, $sections);
            send_no_content();
        }

        send_json(405, ['error' => 'Method Not Allowed']);
    }

    send_json(405, ['error' => 'Method Not Allowed']);
}

// Fallback for non-API routes
if ($path === '/' || $path === '/index.php') {
    echo '<h1>PHP API is running</h1>'; // simple landing
    exit;
}

send_json(404, ['error' => 'Not Found']);