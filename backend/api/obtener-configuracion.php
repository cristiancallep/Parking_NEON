<?php
session_start();
date_default_timezone_set('America/Bogota');

// Permitir solicitudes desde el frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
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

// Obtener configuración del parqueadero
$sql_config = "SELECT * FROM configuracion_parqueadero LIMIT 1";
$result_config = $conexion->query($sql_config);

if ($result_config->num_rows === 0) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'message' => 'No se encontró configuración del parqueadero'
    ]);
    $conexion->close();
    exit();
}

$configuracion = $result_config->fetch_assoc();

// Obtener ocupación actual
$sql_carros = "SELECT COUNT(*) as total FROM entradas_vehiculos WHERE tipo_vehiculo = 'carro' AND estado = 'activo'";
$result_carros = $conexion->query($sql_carros);
$carros_activos = $result_carros->fetch_assoc()['total'];

$sql_motos = "SELECT COUNT(*) as total FROM entradas_vehiculos WHERE tipo_vehiculo = 'moto' AND estado = 'activo'";
$result_motos = $conexion->query($sql_motos);
$motos_activas = $result_motos->fetch_assoc()['total'];

$conexion->close();

// Responder con configuración y ocupación
http_response_code(200);
echo json_encode([
    'success' => true,
    'configuracion' => [
        'id' => intval($configuracion['id']),
        'tarifa_horaria_carro' => floatval($configuracion['tarifa_horaria_carro']),
        'tarifa_minima_carro' => floatval($configuracion['tarifa_minima_carro']),
        'tarifa_horaria_moto' => floatval($configuracion['tarifa_horaria_moto']),
        'tarifa_minima_moto' => floatval($configuracion['tarifa_minima_moto']),
        'capacidad_carros' => intval($configuracion['total_cupos_carros']),
        'capacidad_motos' => intval($configuracion['total_cupos_motos']),
        'moneda' => $configuracion['moneda']
    ],
    'ocupacion' => [
        'carros_activos' => intval($carros_activos),
        'motos_activas' => intval($motos_activas)
    ]
]);
