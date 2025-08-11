<?php
// Simple PHP backend with file-based storage

// CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

$storageDir = __DIR__ . '/../storage';
$portfoliosDir = $storageDir . '/portfolios';
if (!is_dir($portfoliosDir)) {
  @mkdir($portfoliosDir, 0777, true);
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
  // For demo: token is base64 of username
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

  global $portfoliosDir;
  $file = $portfoliosDir . '/' . preg_replace('/[^a-zA-Z0-9_-]/', '_', $username) . '.json';

  if ($method === 'GET') {
    if (!file_exists($file)) {
      jsonResponse(['sections' => []]);
    }
    $json = file_get_contents($file);
    $data = json_decode($json, true) ?: ['sections' => []];
    jsonResponse($data);
  }

  if ($method === 'POST') {
    $body = jsonBody();
    if (!isset($body['sections']) || !is_array($body['sections'])) {
      jsonResponse(['error' => 'Invalid payload'], 400);
    }
    file_put_contents($file, json_encode(['sections' => $body['sections']], JSON_PRETTY_PRINT));
    jsonResponse(['ok' => true]);
  }
}

jsonResponse(['error' => 'Not found'], 404);