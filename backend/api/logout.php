<?php
session_start();

// Permitir solicitudes desde el frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

// Si es una solicitud OPTIONS, responder ok
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Destruir la sesión
session_destroy();

// Responder que el logout fue exitoso
http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Sesión cerrada correctamente'
]);
?>
