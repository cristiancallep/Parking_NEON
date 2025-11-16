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
if (!isset($datos['placa'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'La placa es obligatoria'
    ]);
    exit();
}

// Obtener los datos
$placa = trim(strtoupper($datos['placa']));
$monto_pagado = isset($datos['monto_pagado']) ? floatval($datos['monto_pagado']) : 0;
$metodo_pago = trim($datos['metodo_pago'] ?? 'efectivo');
$id_operador = $_SESSION['usuario_id'];

// Validar placa
if (empty($placa)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'La placa no puede estar vacía'
    ]);
    exit();
}

// Buscar la entrada activa del vehículo
$sql_buscar = "SELECT id, tipo_vehiculo, fecha_entrada, hora_entrada FROM entradas_vehiculos 
               WHERE placa = ? AND estado = 'activo' LIMIT 1";
$stmt_buscar = $conexion->prepare($sql_buscar);

if (!$stmt_buscar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

$stmt_buscar->bind_param("s", $placa);
$stmt_buscar->execute();
$resultado_buscar = $stmt_buscar->get_result();

if ($resultado_buscar->num_rows === 0) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'message' => 'No se encontró un vehículo activo con esa placa'
    ]);
    $stmt_buscar->close();
    $conexion->close();
    exit();
}

$entrada = $resultado_buscar->fetch_assoc();
$id_entrada = $entrada['id'];
$tipo_vehiculo = $entrada['tipo_vehiculo'];

// Calcular tiempo de estancia
$fecha_entrada_str = $entrada['fecha_entrada'] . ' ' . $entrada['hora_entrada'];
$fecha_entrada_obj = new DateTime($fecha_entrada_str);
$fecha_salida_obj = new DateTime(); // Ahora
$intervalo = $fecha_entrada_obj->diff($fecha_salida_obj);

// Calcular horas (incluyendo días)
$horas_totales = ($intervalo->days * 24) + $intervalo->h + ($intervalo->i / 60);
$horas_estacionado = round($horas_totales, 2);

// Obtener tarifa según tipo de vehículo
$sql_tarifa = "SELECT tarifa_carro_hora, tarifa_moto_hora FROM configuracion_parqueadero LIMIT 1";
$result_tarifa = $conexion->query($sql_tarifa);
$config = $result_tarifa->fetch_assoc();

$tarifa_por_hora = ($tipo_vehiculo === 'carro') ? $config['tarifa_carro_hora'] : $config['tarifa_moto_hora'];

// Calcular monto
$subtotal = $horas_estacionado * $tarifa_por_hora;
$subtotal = max($subtotal, $tarifa_por_hora); // Mínimo 1 hora

$descuento = 0;
$monto_total = $subtotal - $descuento;

// Si se especificó un monto pagado, usarlo
if ($monto_pagado > 0) {
    $monto_total = $monto_pagado;
}

// Obtener fecha y hora actual para la salida
$fecha_salida = date('Y-m-d');
$hora_salida = date('H:i:s');

// Insertar el pago
$sql_pago = "INSERT INTO pagos 
             (id_entrada_vehiculo, fecha_salida, hora_salida, horas_estacionado, tarifa_aplicada, subtotal, descuento, monto_total, metodo_pago, id_operador) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt_pago = $conexion->prepare($sql_pago);

if (!$stmt_pago) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    $stmt_buscar->close();
    exit();
}

$stmt_pago->bind_param("issddddsi", $id_entrada, $fecha_salida, $hora_salida, $horas_estacionado, $tarifa_por_hora, $subtotal, $descuento, $monto_total, $id_operador);

if (!$stmt_pago->execute()) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al registrar el pago'
    ]);
    $stmt_buscar->close();
    $stmt_pago->close();
    $conexion->close();
    exit();
}

$id_pago = $stmt_pago->insert_id;
$stmt_pago->close();

// Actualizar el estado de la entrada a "completado"
$sql_actualizar = "UPDATE entradas_vehiculos SET estado = 'completado' WHERE id = ?";
$stmt_actualizar = $conexion->prepare($sql_actualizar);
$stmt_actualizar->bind_param("i", $id_entrada);
$stmt_actualizar->execute();
$stmt_actualizar->close();

$stmt_buscar->close();

// Respuesta exitosa
http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Salida registrada correctamente',
    'id_pago' => $id_pago,
    'id_entrada' => $id_entrada,
    'placa' => $placa,
    'tipo_vehiculo' => $tipo_vehiculo,
    'horas_estacionado' => $horas_estacionado,
    'tarifa_por_hora' => $tarifa_por_hora,
    'subtotal' => $subtotal,
    'descuento' => $descuento,
    'monto_total' => $monto_total,
    'metodo_pago' => $metodo_pago,
    'fecha_salida' => $fecha_salida,
    'hora_salida' => $hora_salida
]);

$conexion->close();
?>
