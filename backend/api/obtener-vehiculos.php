<?php
session_start();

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

// Obtener parámetro de filtro si existe
$filtro = $_GET['filtro'] ?? 'activos';
$id_operador = $_SESSION['usuario_id'];

// Construir la consulta según el filtro
if ($filtro === 'activos') {
    $sql = "SELECT id, placa, tipo_vehiculo, color_vehiculo, fecha_entrada, hora_entrada, observaciones 
            FROM entradas_vehiculos 
            WHERE id_operador = ? AND estado = 'activo'
            ORDER BY fecha_entrada DESC, hora_entrada DESC
            LIMIT 50";
} elseif ($filtro === 'hoy') {
    $sql = "SELECT id, placa, tipo_vehiculo, color_vehiculo, fecha_entrada, hora_entrada, observaciones 
            FROM entradas_vehiculos 
            WHERE id_operador = ? AND DATE(fecha_entrada) = CURDATE() AND estado = 'completado'
            ORDER BY fecha_entrada DESC, hora_entrada DESC
            LIMIT 50";
} else {
    // Todos
    $sql = "SELECT id, placa, tipo_vehiculo, color_vehiculo, fecha_entrada, hora_entrada, observaciones 
            FROM entradas_vehiculos 
            WHERE id_operador = ?
            ORDER BY fecha_entrada DESC, hora_entrada DESC
            LIMIT 50";
}

$stmt = $conexion->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

$stmt->bind_param("i", $id_operador);
$stmt->execute();
$resultado = $stmt->get_result();

$vehiculos = [];
while ($fila = $resultado->fetch_assoc()) {
    $vehiculos[] = $fila;
}

http_response_code(200);
echo json_encode([
    'success' => true,
    'filtro' => $filtro,
    'vehiculos' => $vehiculos,
    'total' => count($vehiculos)
]);

$stmt->close();
$conexion->close();
?>
