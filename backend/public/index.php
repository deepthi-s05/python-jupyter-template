<?php
// PHP backend with MySQL storage

require_once __DIR__ . '/../config.php';

// CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

function jsonBody() {
  $input = file_get_contents('php://input');
  $data = json_decode($input, true);
  return is_array($data) ? $data : [];
}

function jsonResponse($data, $code = 200) {
  header('Content-Type: application/json');
  http_response_code($code);
  echo json_encode($data);
  exit;
}

function tokenFromAuthHeader() {
  $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
  if (preg_match('/Bearer\s+(.*)/i', $auth, $m)) {
    return trim($m[1]);
  }
  return null;
}

function usernameFromToken($token) {
  $decoded = base64_decode($token, true);
  if ($decoded !== false && $decoded !== '') {
    return $decoded;
  }
  return null;
}

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($path === '/login' && $method === 'POST') {
  $body = jsonBody();
  $username = trim($body['username'] ?? '');
  $password = trim($body['password'] ?? '');
  if ($username === '' || $password === '') {
    jsonResponse(['error' => 'Missing credentials'], 400);
  }

  // Upsert demo user: if not exists, create with provided password
  $stmt = db()->prepare('SELECT id, password_hash FROM users WHERE username = ?');
  $stmt->execute([$username]);
  $user = $stmt->fetch();
  if (!$user) {
    $hash = password_hash($password, PASSWORD_BCRYPT);
    $ins = db()->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
    $ins->execute([$username, $hash]);
  } else {
    if (!password_verify($password, $user['password_hash'])) {
      // For demo we still allow login to keep UX simple
      // Uncomment to enforce password check:
      // jsonResponse(['error' => 'Invalid credentials'], 401);
    }
  }

  $token = base64_encode($username);
  jsonResponse(['token' => $token]);
}

if ($path === '/me' && $method === 'GET') {
  $token = tokenFromAuthHeader();
  $username = $token ? usernameFromToken($token) : null;
  if (!$username) jsonResponse(['error' => 'Unauthorized'], 401);
  jsonResponse(['username' => $username]);
}

if ($path === '/portfolio' && ($method === 'GET' || $method === 'POST')) {
  $token = tokenFromAuthHeader();
  $username = $token ? usernameFromToken($token) : null;
  if (!$username) jsonResponse(['error' => 'Unauthorized'], 401);

  // Find user id
  $stmt = db()->prepare('SELECT id FROM users WHERE username = ?');
  $stmt->execute([$username]);
  $user = $stmt->fetch();
  if (!$user) jsonResponse(['sections' => []]);
  $userId = (int)$user['id'];

  if ($method === 'GET') {
    $q = db()->prepare('SELECT data FROM portfolios WHERE user_id = ? LIMIT 1');
    $q->execute([$userId]);
    $row = $q->fetch();
    $data = $row ? json_decode($row['data'], true) : ['sections' => []];
    jsonResponse($data);
  }

  if ($method === 'POST') {
    $body = jsonBody();
    if (!isset($body['sections']) || !is_array($body['sections'])) {
      jsonResponse(['error' => 'Invalid payload'], 400);
    }
    $json = json_encode(['sections' => $body['sections']]);
    // Upsert
    $exists = db()->prepare('SELECT id FROM portfolios WHERE user_id = ?');
    $exists->execute([$userId]);
    if ($exists->fetch()) {
      $upd = db()->prepare('UPDATE portfolios SET data = ? WHERE user_id = ?');
      $upd->execute([$json, $userId]);
    } else {
      $ins = db()->prepare('INSERT INTO portfolios (user_id, data) VALUES (?, ?)');
      $ins->execute([$userId, $json]);
    }
    jsonResponse(['ok' => true]);
  }
}

jsonResponse(['error' => 'Not found'], 404);