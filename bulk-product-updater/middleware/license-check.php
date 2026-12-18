<?php
declare(strict_types=1);

/**
 * Bulk Product Updater — FOSSBilling License Check CORS Middleware
 *
 * Host this file on a PHP 7.4+/8.x server (for example:
 * https://server.sahajananddigital.in/license-check.php) and set
 * PUBLIC_FOSSBILLING_LICENSE_CHECK_URL to its public URL.
 */

const FOSSBILLING_ENDPOINT = 'https://server.sahajananddigital.in/api/guest/servicelicense/check';
const DEFAULT_VERSION = '1.0.0';

$allowedOrigins = [
    'https://sahajananddigital.github.io',
    'https://sahajananddigital.in',
    'https://www.sahajananddigital.in',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$isLocalhostOrigin = (bool) preg_match('/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i', $origin);

if ($origin !== '' && ($isLocalhostOrigin || in_array($origin, $allowedOrigins, true))) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');
header('Access-Control-Max-Age: 86400');
header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'result' => null,
        'error' => ['message' => 'Method not allowed. Use POST.', 'code' => 405],
    ]);
    exit;
}

$rawBody = file_get_contents('php://input');
$input = [];

if (is_string($rawBody) && trim($rawBody) !== '') {
    $decoded = json_decode($rawBody, true);
    if (is_array($decoded)) {
        $input = $decoded;
    }
}

if ($input === [] && !empty($_POST)) {
    $input = $_POST;
}

$license = trim((string) ($input['license'] ?? ''));
if ($license === '') {
    http_response_code(400);
    echo json_encode([
        'result' => null,
        'error' => ['message' => 'License key is required.', 'code' => 400],
    ]);
    exit;
}

$payload = [
    'license' => $license,
    'host'    => trim((string) ($input['host'] ?? 'localhost')) ?: 'localhost',
    'version' => trim((string) ($input['version'] ?? DEFAULT_VERSION)) ?: DEFAULT_VERSION,
    'ip'      => trim((string) ($input['ip'] ?? ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'))) ?: '0.0.0.0',
    'path'    => trim((string) ($input['path'] ?? '/')) ?: '/',
];

$jsonPayload = json_encode($payload);
if ($jsonPayload === false) {
    http_response_code(500);
    echo json_encode([
        'result' => null,
        'error' => ['message' => 'Failed to encode request payload.', 'code' => 500],
    ]);
    exit;
}

$responseBody = false;
$httpCode = 502;
$transportError = '';

if (function_exists('curl_init')) {
    $ch = curl_init(FOSSBILLING_ENDPOINT);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $jsonPayload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Accept: application/json',
        ],
    ]);

    $responseBody = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($responseBody === false) {
        $transportError = curl_error($ch);
    }
    unset($ch);
} else {
    $context = stream_context_create([
        'http' => [
            'method'        => 'POST',
            'header'        => "Content-Type: application/json\r\nAccept: application/json\r\n",
            'content'       => $jsonPayload,
            'timeout'       => 15,
            'ignore_errors' => true,
        ],
    ]);

    $responseBody = @file_get_contents(FOSSBILLING_ENDPOINT, false, $context);
    $httpCode = 200;
    if ($responseBody === false) {
        $transportError = 'Stream request to FOSSBilling failed.';
    }
}

if (!is_string($responseBody) || trim($responseBody) === '') {
    http_response_code(502);
    echo json_encode([
        'result' => null,
        'error' => [
            'message' => $transportError !== '' ? $transportError : 'Empty response from FOSSBilling server.',
            'code'    => 502,
        ],
    ]);
    exit;
}

$parsed = json_decode($responseBody, true);
if (!is_array($parsed)) {
    http_response_code(502);
    echo json_encode([
        'result' => null,
        'error' => ['message' => 'Invalid JSON response from FOSSBilling server.', 'code' => 502],
    ]);
    exit;
}

http_response_code($httpCode >= 200 && $httpCode < 600 ? $httpCode : 200);
echo json_encode($parsed);
