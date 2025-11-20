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
if (!isset($datos['tarifa_horaria_carro']) || !isset($datos['tarifa_minima_carro']) || 
    !isset($datos['tarifa_horaria_moto']) || !isset($datos['tarifa_minima_moto']) ||
    !isset($datos['capacidad_carros']) || !isset($datos['capacidad_motos'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Faltan campos requeridos'
    ]);
    exit();
}

// Obtener y validar los datos
$tarifa_horaria_carro = floatval($datos['tarifa_horaria_carro']);
$tarifa_minima_carro = floatval($datos['tarifa_minima_carro']);
$tarifa_horaria_moto = floatval($datos['tarifa_horaria_moto']);
$tarifa_minima_moto = floatval($datos['tarifa_minima_moto']);
$capacidad_carros = intval($datos['capacidad_carros']);
$capacidad_motos = intval($datos['capacidad_motos']);

// Validar valores positivos
if ($tarifa_horaria_carro <= 0 || $tarifa_minima_carro <= 0 || 
    $tarifa_horaria_moto <= 0 || $tarifa_minima_moto <= 0 ||
    $capacidad_carros <= 0 || $capacidad_motos <= 0) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Todos los valores deben ser mayores a cero'
    ]);
    exit();
}

// Verificar que no se reduzca la capacidad por debajo de la ocupación actual
$sql_carros = "SELECT COUNT(*) as total FROM entradas_vehiculos WHERE tipo_vehiculo = 'carro' AND estado = 'activo'";
$result_carros = $conexion->query($sql_carros);
$carros_activos = $result_carros->fetch_assoc()['total'];

$sql_motos = "SELECT COUNT(*) as total FROM entradas_vehiculos WHERE tipo_vehiculo = 'moto' AND estado = 'activo'";
$result_motos = $conexion->query($sql_motos);
$motos_activas = $result_motos->fetch_assoc()['total'];

if ($capacidad_carros < $carros_activos) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => "No puedes reducir los cupos de carros a $capacidad_carros porque actualmente hay $carros_activos carros estacionados"
    ]);
    $conexion->close();
    exit();
}

if ($capacidad_motos < $motos_activas) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => "No puedes reducir los cupos de motos a $capacidad_motos porque actualmente hay $motos_activas motos estacionadas"
    ]);
    $conexion->close();
    exit();
}

// Actualizar configuración
$sql_actualizar = "UPDATE configuracion_parqueadero 
                   SET tarifa_horaria_carro = ?, 
                       tarifa_minima_carro = ?,
                       tarifa_horaria_moto = ?, 
                       tarifa_minima_moto = ?,
                       total_cupos_carros = ?, 
                       total_cupos_motos = ?
                   WHERE id = 1";

$stmt_actualizar = $conexion->prepare($sql_actualizar);

if (!$stmt_actualizar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    $conexion->close();
    exit();
}

$stmt_actualizar->bind_param("ddddii", 
    $tarifa_horaria_carro, 
    $tarifa_minima_carro,
    $tarifa_horaria_moto, 
    $tarifa_minima_moto,
    $capacidad_carros, 
    $capacidad_motos
);

if ($stmt_actualizar->execute()) {
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Configuración actualizada correctamente'
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al actualizar la configuración'
    ]);
}

$stmt_actualizar->close();
$conexion->close();
