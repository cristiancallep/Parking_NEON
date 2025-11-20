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

// Obtener placa del query parameter
$placa = isset($_GET['placa']) ? trim(strtoupper($_GET['placa'])) : '';

if (empty($placa)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'La placa es obligatoria'
    ]);
    exit();
}

// Buscar la entrada activa del vehículo
$sql_buscar = "SELECT id, placa, tipo_vehiculo, color_vehiculo, fecha_entrada, hora_entrada, observaciones 
               FROM entradas_vehiculos 
               WHERE placa = ? AND estado = 'activo' 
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

$moneda = $config['moneda'] ?? 'COP';

// Calcular tiempo de estancia
$fecha_entrada_str = $entrada['fecha_entrada'] . ' ' . $entrada['hora_entrada'];
$fecha_salida = date('Y-m-d');
$hora_salida = date('H:i:s');
$fecha_salida_str = $fecha_salida . ' ' . $hora_salida;

$fecha_entrada_obj = new DateTime($fecha_entrada_str);
$fecha_salida_obj = new DateTime($fecha_salida_str);
$intervalo = $fecha_entrada_obj->diff($fecha_salida_obj);

// Calcular tiempo total en horas y minutos
$dias = $intervalo->days;
$horas = $intervalo->h;
$minutos = $intervalo->i;

// Calcular horas totales (decimal)
$horas_totales = ($dias * 24) + $horas + ($minutos / 60);
$horas_estacionado = round($horas_totales, 2);

// Calcular minutos totales (para guardar en BD)
$minutos_estancia = ($dias * 24 * 60) + ($horas * 60) + $minutos;

// Calcular monto
$subtotal = $horas_totales * $tarifa_por_hora;
$subtotal = max($subtotal, $tarifa_minima); // Aplicar tarifa mínima

// Redondear a múltiplos de 50 (moneda más pequeña en Colombia)
$subtotal = round($subtotal / 50) * 50;

$descuento = 0; // Por ahora sin descuentos
$monto_total = $subtotal - $descuento;

// Formatear tiempo para mostrar
$tiempo_formato = '';
if ($dias > 0) {
    $tiempo_formato .= $dias . 'd ';
}
$tiempo_formato .= $horas . 'h ' . $minutos . 'm';

$stmt_buscar->close();
$conexion->close();

// Respuesta exitosa
http_response_code(200);
echo json_encode([
    'success' => true,
    'vehiculo' => [
        'id_entrada' => $id_entrada,
        'placa' => $entrada['placa'],
        'tipo_vehiculo' => $tipo_vehiculo,
        'color_vehiculo' => $entrada['color_vehiculo'],
        'fecha_entrada' => $entrada['fecha_entrada'],
        'hora_entrada' => $entrada['hora_entrada'],
        'observaciones' => $entrada['observaciones'],
        'fecha_salida' => $fecha_salida,
        'hora_salida' => $hora_salida
    ],
    'calculo' => [
        'dias' => $dias,
        'horas' => $horas,
        'minutos' => $minutos,
        'tiempo_formato' => $tiempo_formato,
        'horas_estacionado' => $horas_estacionado,
        'minutos_estancia' => $minutos_estancia,
        'tarifa_por_hora' => $tarifa_por_hora,
        'tarifa_minima' => $tarifa_minima,
        'subtotal' => $subtotal,
        'descuento' => $descuento,
        'monto_total' => $monto_total,
        'moneda' => $moneda
    ]
]);
?>
