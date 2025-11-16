<?php
session_start();
date_default_timezone_set('America/Bogota');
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

// Manejo y registro de errores/fallos fatales (temporal, para depuración)
ini_set('display_errors', '0');
error_reporting(E_ALL);

set_exception_handler(function ($e) {
    $msg = "Uncaught exception: " . $e->getMessage();
    $logFile = __DIR__ . '/../logs/register_debug.log';
    @file_put_contents($logFile, "\nEXCEPTION: " . $msg . "\n", FILE_APPEND);
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => 'Error interno del servidor']);
    }
    exit();
});

register_shutdown_function(function () {
    $error = error_get_last();
    if ($error && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        $logFile = __DIR__ . '/../logs/register_debug.log';
        @file_put_contents($logFile, "\nFATAL_ERROR: " . json_encode($error) . "\n", FILE_APPEND);
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'message' => 'Error fatal en el servidor']);
        }
    }
});

// --- Debug logging (temporal) --------------------------------------------
// Registra peticiones entrantes para ayudar a diagnosticar errores de conexión
$logDir = __DIR__ . '/../logs';
$logFile = $logDir . '/register_debug.log';
// Intentar crear directorio si no existe
if (!is_dir($logDir)) {
    @mkdir($logDir, 0755, true);
}
$rawInput = file_get_contents('php://input');
@file_put_contents($logFile, "\n--- " . date('Y-m-d H:i:s') . " ---------------------\n", FILE_APPEND);
@file_put_contents($logFile, "REMOTE_ADDR: " . ($_SERVER['REMOTE_ADDR'] ?? 'cli') . "\n", FILE_APPEND);
@file_put_contents($logFile, "REQUEST_METHOD: " . ($_SERVER['REQUEST_METHOD'] ?? '') . "\n", FILE_APPEND);
@file_put_contents($logFile, "RAW_BODY: " . $rawInput . "\n", FILE_APPEND);
// -------------------------------------------------------------------------

// Incluir la conexión a la base de datos
require_once '../config/database.php';

// Obtener los datos que envía el formulario
$datos = json_decode(file_get_contents("php://input"), true);

// Validar que los datos no estén vacíos
if (!isset($datos['nombre']) || !isset($datos['apellidos']) || !isset($datos['email']) || !isset($datos['contrasena'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Faltan campos requeridos'
    ]);
    exit();
}

// Obtener los datos del formulario
$nombre = trim($datos['nombre']);
$apellidos = trim($datos['apellidos']);
$telefono = trim($datos['telefono'] ?? '');
$direccion = trim($datos['direccion'] ?? '');
$email = trim(strtolower($datos['email']));
$contrasena = $datos['contrasena'];

// Validar el email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'El email no es válido'
    ]);
    exit();
}

// Validar que la contraseña no esté vacía
if (empty($contrasena)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'La contraseña es obligatoria'
    ]);
    exit();
}

// Verificar si el email ya existe en la base de datos
$sql_verificar = "SELECT id FROM usuarios WHERE correo_electronico = ?";
$stmt_verificar = $conexion->prepare($sql_verificar);
$stmt_verificar->bind_param("s", $email);
$stmt_verificar->execute();
$resultado_verificar = $stmt_verificar->get_result();

if ($resultado_verificar->num_rows > 0) {
    http_response_code(409); // 409 = Conflict (ya existe)
    echo json_encode([
        'success' => false,
        'message' => 'El email ya está registrado'
    ]);
    $stmt_verificar->close();
    $conexion->close();
    exit();
}
$stmt_verificar->close();

// Encriptar la contraseña (muy importante por seguridad)
$contrasena_hash = password_hash($contrasena, PASSWORD_BCRYPT);

// Insertar el nuevo usuario en la base de datos
$sql_insertar = "INSERT INTO usuarios (nombre, apellidos, telefono, direccion_parqueadero, correo_electronico, contrasena_hash) 
                 VALUES (?, ?, ?, ?, ?, ?)";

$stmt_insertar = $conexion->prepare($sql_insertar);

if (!$stmt_insertar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

// Vincular los parámetros (tipos: s = string, i = integer)
$stmt_insertar->bind_param("ssssss", $nombre, $apellidos, $telefono, $direccion, $email, $contrasena_hash);

// Ejecutar la consulta
if ($stmt_insertar->execute()) {
    http_response_code(201); // 201 = Created (creado exitosamente)
    echo json_encode([
        'success' => true,
        'message' => 'Usuario registrado correctamente',
        'usuario_id' => $stmt_insertar->insert_id
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al registrar el usuario'
    ]);
}

// Cerrar la consulta y la conexión
$stmt_insertar->close();
$conexion->close();
?>
