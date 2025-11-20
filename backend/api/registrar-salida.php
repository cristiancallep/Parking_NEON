<?php
// Mostrar errores para debug
error_reporting(E_ALL);
ini_set('display_errors', 1);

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
if (!isset($datos['id_entrada'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'El ID de entrada es obligatorio'
    ]);
    exit();
}

// Obtener los datos
$id_entrada = intval($datos['id_entrada']);
$metodo_pago = trim($datos['metodo_pago'] ?? 'efectivo');
$monto_recibido = isset($datos['monto_recibido']) ? floatval($datos['monto_recibido']) : 0;
$observaciones = trim($datos['observaciones'] ?? '');
$id_operador = $_SESSION['usuario_id'];

// Verificar que la entrada existe y está activa
$sql_buscar = "SELECT id, placa, tipo_vehiculo, fecha_entrada, hora_entrada 
               FROM entradas_vehiculos 
               WHERE id = ? AND estado = 'activo' 
               LIMIT 1";

$stmt_buscar = $conexion->prepare($sql_buscar);

if (!$stmt_buscar) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos'
    ]);
    exit();
}

$stmt_buscar->bind_param("i", $id_entrada);
$stmt_buscar->execute();
$resultado_buscar = $stmt_buscar->get_result();

if ($resultado_buscar->num_rows === 0) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'message' => 'No se encontró la entrada del vehículo o ya fue procesada'
    ]);
    $stmt_buscar->close();
    $conexion->close();
    exit();
}

$entrada = $resultado_buscar->fetch_assoc();
$placa = $entrada['placa'];
$tipo_vehiculo = $entrada['tipo_vehiculo'];

// Obtener configuración del parqueadero (tarifas)
$sql_config = "SELECT tarifa_horaria_carro, tarifa_horaria_moto, tarifa_minima_carro, tarifa_minima_moto, moneda 
               FROM configuracion_parqueadero LIMIT 1";
$result_config = $conexion->query($sql_config);
$config = $result_config->fetch_assoc();

$tarifa_por_hora = ($tipo_vehiculo === 'carro') 
    ? floatval($config['tarifa_horaria_carro']) 
    : floatval($config['tarifa_horaria_moto']);

$tarifa_minima = ($tipo_vehiculo === 'carro') 
    ? floatval($config['tarifa_minima_carro']) 
    : floatval($config['tarifa_minima_moto']);

// Calcular tiempo de estancia
$fecha_entrada_str = $entrada['fecha_entrada'] . ' ' . $entrada['hora_entrada'];
$fecha_salida = date('Y-m-d');
$hora_salida = date('H:i:s');
$fecha_salida_str = $fecha_salida . ' ' . $hora_salida;

$fecha_entrada_obj = new DateTime($fecha_entrada_str);
$fecha_salida_obj = new DateTime($fecha_salida_str);
$intervalo = $fecha_entrada_obj->diff($fecha_salida_obj);

// Calcular tiempo total
$dias = $intervalo->days;
$horas = $intervalo->h;
$minutos = $intervalo->i;

$horas_totales = ($dias * 24) + $horas + ($minutos / 60);
$horas_estacionado = round($horas_totales, 2);

$minutos_estancia = ($dias * 24 * 60) + ($horas * 60) + $minutos;

// Calcular monto
$subtotal = $horas_totales * $tarifa_por_hora;
$subtotal = max($subtotal, $tarifa_minima);

// Redondear a múltiplos de 50 (moneda más pequeña en Colombia)
$subtotal = round($subtotal / 50) * 50;

$descuento = 0;
$monto_total = $subtotal - $descuento;

// Insertar el pago
$sql_pago = "INSERT INTO pagos 
             (id_entrada_vehiculo, fecha_salida, hora_salida, horas_estacionado, minutos_estancia, tarifa_aplicada, subtotal, descuento, monto_total, metodo_pago, id_operador, observaciones) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt_pago = $conexion->prepare($sql_pago);

if (!$stmt_pago) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la base de datos al crear el pago'
    ]);
    $stmt_buscar->close();
    $conexion->close();
    exit();
}

$stmt_pago->bind_param(
    "issdiddddsis",
    $id_entrada,
    $fecha_salida,
    $hora_salida,
    $horas_estacionado,
    $minutos_estancia,
    $tarifa_por_hora,
    $subtotal,
    $descuento,
    $monto_total,
    $metodo_pago,
    $id_operador,
    $observaciones
);

if (!$stmt_pago->execute()) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al registrar el pago: ' . $stmt_pago->error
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
$conexion->close();

// Respuesta exitosa
http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Salida registrada correctamente',
    'pago' => [
        'id_pago' => $id_pago,
        'id_entrada' => $id_entrada,
        'placa' => $placa,
        'tipo_vehiculo' => $tipo_vehiculo,
        'fecha_entrada' => $entrada['fecha_entrada'],
        'hora_entrada' => $entrada['hora_entrada'],
        'fecha_salida' => $fecha_salida,
        'hora_salida' => $hora_salida,
        'horas_estacionado' => $horas_estacionado,
        'minutos_estancia' => $minutos_estancia,
        'tarifa_por_hora' => $tarifa_por_hora,
        'subtotal' => $subtotal,
        'descuento' => $descuento,
        'monto_total' => $monto_total,
        'monto_recibido' => $monto_recibido,
        'cambio' => max(0, $monto_recibido - $monto_total),
        'metodo_pago' => $metodo_pago
    ]
]);