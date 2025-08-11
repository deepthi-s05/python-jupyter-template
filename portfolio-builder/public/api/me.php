<?php
require_once __DIR__ . '/db.php';

$user = current_user_or_null();
if ($user === null) {
    json_response(['authenticated' => false], 200);
}
json_response(['authenticated' => true, 'user' => $user]);