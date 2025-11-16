<?php
session_start();
	date_default_timezone_set('America/Bogota');

// Habilitar errores temporalmente para depuración (deshabilitado por seguridad)
ini_set('display_errors', '0');
error_reporting(E_ALL);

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

// Verificar si hay sesión activa
if (!isset($_SESSION['usuario_id'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'No hay sesión activa'
    ]);
    exit();
}

// Obtener los datos que envía el formulario
$datos = json_decode(file_get_contents("php://input"), true);

// Validar que los datos no estén vacíos
if (!isset($datos['placa']) || !isset($datos['tipo_vehiculo'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Faltan campos requeridos (placa y tipo_vehiculo)'
    ]);
    exit();
}

// Obtener los datos
$placa = trim(strtoupper($datos['placa']));
$tipo_vehiculo = trim(strtolower($datos['tipo_vehiculo']));
$color_vehiculo = trim($datos['color_vehiculo'] ?? '');
$observaciones = trim($datos['observaciones'] ?? '');
$id_operador = $_SESSION['usuario_id'];

// Validar placa
if (empty($placa) || strlen($placa) < 3) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'La placa debe tener al menos 3 caracteres'
    ]);
    exit();
}

// Validar tipo de vehículo
$tipos_validos = ['carro', 'moto'];
if (!in_array($tipo_vehiculo, $tipos_validos)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Tipo de vehículo inválido. Debe ser carro o moto'
    ]);
    exit();
}

// Verificar si el vehículo ya está dentro (placa activa)
$sql_verificar = "SELECT id FROM entradas_vehiculos WHERE placa = ? AND estado = 'activo'";
$stmt_verificar = $conexion->prepare($sql_verificar);
$stmt_verificar->bind_param("s", $placa);
$stmt_verificar->execute();
$resultado_verificar = $stmt_verificar->get_result();

if ($resultado_verificar->num_rows > 0) {
    http_response_code(409);
    echo json_encode([
        'success' => false,
        'message' => 'Este vehículo ya está registrado como activo'
    ]);
    $stmt_verificar->close();
    $conexion->close();
    exit();
}
$stmt_verificar->close();

// Obtener la fecha y hora actual
$fecha_entrada = date('Y-m-d');
$hora_entrada = date('H:i:s');

// Insertar la entrada del vehículo
$sql_insertar = "INSERT INTO entradas_vehiculos 
                 (placa, tipo_vehiculo, color_vehiculo, observaciones, fecha_entrada, hora_entrada, id_operador, estado) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'activo')";

$stmt_insertar = $conexion->prepare($sql_insertar);

if (!$stmt_insertar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

$stmt_insertar->bind_param("ssssssi", $placa, $tipo_vehiculo, $color_vehiculo, $observaciones, $fecha_entrada, $hora_entrada, $id_operador);

if ($stmt_insertar->execute()) {
    $id_entrada = $stmt_insertar->insert_id;
    
    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Entrada registrada correctamente',
        'id_entrada' => $id_entrada,
        'placa' => $placa,
        'tipo_vehiculo' => $tipo_vehiculo,
        'fecha_entrada' => $fecha_entrada,
        'hora_entrada' => $hora_entrada
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al registrar la entrada'
    ]);
}

$stmt_insertar->close();
$conexion->close();
?>
