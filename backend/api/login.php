<?php
// Iniciar sesión PRIMERO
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

// Incluir la conexión a la base de datos
require_once '../config/database.php';

// Obtener los datos que envía el formulario
$datos = json_decode(file_get_contents("php://input"), true);

// Validar que los datos no estén vacíos
if (!isset($datos['email']) || !isset($datos['contrasena'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Email y contraseña son requeridos'
    ]);
    exit();
}

// Obtener los datos del formulario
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

// Buscar el usuario en la base de datos por email
$sql_buscar = "SELECT id, nombre, apellidos, correo_electronico, contrasena_hash, estado FROM usuarios WHERE correo_electronico = ?";
$stmt_buscar = $conexion->prepare($sql_buscar);

if (!$stmt_buscar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

$stmt_buscar->bind_param("s", $email);
$stmt_buscar->execute();
$resultado = $stmt_buscar->get_result();

// Verificar si el usuario existe
if ($resultado->num_rows === 0) {
    http_response_code(401); // 401 = Unauthorized (no autorizado)
    echo json_encode([
        'success' => false,
        'message' => 'Email o contraseña incorrectos'
    ]);
    $stmt_buscar->close();
    $conexion->close();
    exit();
}

// Obtener los datos del usuario
$usuario = $resultado->fetch_assoc();
$stmt_buscar->close();

// Verificar si el usuario está activo
if ($usuario['estado'] !== 'activo') {
    http_response_code(403); // 403 = Forbidden (prohibido)
    echo json_encode([
        'success' => false,
        'message' => 'Tu cuenta ha sido desactivada'
    ]);
    $conexion->close();
    exit();
}

// Verificar la contraseña con password_verify()
if (!password_verify($contrasena, $usuario['contrasena_hash'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Email o contraseña incorrectos'
    ]);
    $conexion->close();
    exit();
}

// Login exitoso - guardar en sesión y devolver los datos del usuario
$_SESSION['usuario_id'] = $usuario['id'];
$_SESSION['usuario_nombre'] = $usuario['nombre'];
$_SESSION['usuario_apellidos'] = $usuario['apellidos'];
$_SESSION['usuario_email'] = $usuario['correo_electronico'];

http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Sesión iniciada correctamente',
    'usuario' => [
        'id' => $usuario['id'],
        'nombre' => $usuario['nombre'],
        'apellidos' => $usuario['apellidos'],
        'email' => $usuario['correo_electronico']
    ]
]);

$conexion->close();
?>
