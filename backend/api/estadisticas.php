<?php
session_start();
date_default_timezone_set('America/Bogota');

// Evitar que warnings/avisos rompan el JSON: usar buffer y deshabilitar display_errors
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', __DIR__ . '/../logs/estadisticas_error.log');
error_reporting(E_ALL);
ob_start();

// Convertir warnings/notices en excepciones para capturarlos fácilmente
set_error_handler(function ($severity, $message, $file, $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
});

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
try {
    require_once __DIR__ . '/../config/Database.php';
} catch (Throwable $e) {
    // Registrar y responder con error genérico
    error_log("[estadisticas] Error incluyendo Database.php: " . $e->getMessage());
    if (ob_get_level()) ob_end_clean();
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error interno del servidor']);
    exit();
}

// Verificar si hay sesión activa
try {
    if (!isset($_SESSION['usuario_id'])) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'No hay sesión activa'
        ]);
        exit();
    }

    $id_operador = $_SESSION['usuario_id'];

// Obtener configuración del parqueadero

// Obtener configuración del parqueadero (cupos y tarifas)
$sql_config = "SELECT total_cupos_carros, total_cupos_motos, tarifa_horaria_carro, tarifa_horaria_moto, tarifa_minima_carro, tarifa_minima_moto, moneda FROM configuracion_parqueadero LIMIT 1";
$result_config = $conexion->query($sql_config);
$config = $result_config ? $result_config->fetch_assoc() : null;

// Valores por defecto si no existe configuración
$total_cupos_carros = intval($config['total_cupos_carros'] ?? 100);
$total_cupos_motos = intval($config['total_cupos_motos'] ?? 50);
$tarifa_horaria_carro = floatval($config['tarifa_horaria_carro'] ?? 5000);
$tarifa_horaria_moto = floatval($config['tarifa_horaria_moto'] ?? 2000);
$tarifa_minima_carro = floatval($config['tarifa_minima_carro'] ?? 5000);
$tarifa_minima_moto = floatval($config['tarifa_minima_moto'] ?? 2000);
$moneda = $config['moneda'] ?? 'COP';

// 1. Carros actualmente adentro
$sql_carros_activos = "SELECT COUNT(*) as total FROM entradas_vehiculos 
                       WHERE id_operador = ? AND estado = 'activo' AND tipo_vehiculo = 'carro'";
    $stmt = $conexion->prepare($sql_carros_activos);
    $stmt->bind_param("i", $id_operador);
    $stmt->execute();
    $carros_adentro = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

// 2. Motos actualmente adentro
$sql_motos_activas = "SELECT COUNT(*) as total FROM entradas_vehiculos 
                      WHERE id_operador = ? AND estado = 'activo' AND tipo_vehiculo = 'moto'";
    $stmt = $conexion->prepare($sql_motos_activas);
    $stmt->bind_param("i", $id_operador);
    $stmt->execute();
    $motos_adentro = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

// 3. Total de vehículos hoy
$sql_hoy = "SELECT COUNT(*) as total FROM entradas_vehiculos 
            WHERE id_operador = ? AND DATE(fecha_entrada) = CURDATE()";
    $stmt = $conexion->prepare($sql_hoy);
    $stmt->bind_param("i", $id_operador);
    $stmt->execute();
    $total_hoy = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

// 4. Ingresos del día
$sql_ingresos_hoy = "SELECT COALESCE(SUM(monto_total), 0) as total FROM pagos p
                     INNER JOIN entradas_vehiculos ev ON p.id_entrada_vehiculo = ev.id
                     WHERE ev.id_operador = ? AND DATE(p.fecha_salida) = CURDATE()";
    $stmt = $conexion->prepare($sql_ingresos_hoy);
    $stmt->bind_param("i", $id_operador);
    $stmt->execute();
    $ingresos_hoy = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

// 5. Ingresos de la semana
$sql_ingresos_semana = "SELECT COALESCE(SUM(monto_total), 0) as total FROM pagos p
                        INNER JOIN entradas_vehiculos ev ON p.id_entrada_vehiculo = ev.id
                        WHERE ev.id_operador = ? AND WEEK(p.fecha_salida) = WEEK(NOW()) AND YEAR(p.fecha_salida) = YEAR(NOW())";
    $stmt = $conexion->prepare($sql_ingresos_semana);
    $stmt->bind_param("i", $id_operador);
    $stmt->execute();
    $ingresos_semana = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

// 6. Cupos disponibles
    $cupos_disponibles_carros = $total_cupos_carros - $carros_adentro;
    $cupos_disponibles_motos = $total_cupos_motos - $motos_adentro;


// Limpiar cualquier output no deseado antes de enviar JSON
    // Limpiar cualquier output no deseado antes de enviar JSON
    if (ob_get_level()) {
        ob_end_clean();
    }

    http_response_code(200);

    $payload = [
        'success' => true,
        'estadisticas' => [
            'carros_adentro' => intval($carros_adentro),
            'motos_adentro' => intval($motos_adentro),
            'cupos_carros_disponibles' => intval($cupos_disponibles_carros),
            'cupos_motos_disponibles' => intval($cupos_disponibles_motos),
            'total_vehiculos_hoy' => intval($total_hoy),
            'ingresos_hoy' => floatval($ingresos_hoy),
            'ingresos_semana' => floatval($ingresos_semana),
            'total_cupos_carros' => intval($total_cupos_carros),
            'total_cupos_motos' => intval($total_cupos_motos),
            // Tarifas y moneda
            'tarifa_horaria_carro' => floatval($tarifa_horaria_carro),
            'tarifa_horaria_moto' => floatval($tarifa_horaria_moto),
            'tarifa_minima_carro' => floatval($tarifa_minima_carro),
            'tarifa_minima_moto' => floatval($tarifa_minima_moto),
            'moneda' => $moneda
        ]
    ];

    $conexion->close();

    echo json_encode($payload);
    exit();
} catch (Throwable $e) {
    // Registrar el error y devolver 500 JSON
    error_log('[estadisticas] Excepción: ' . $e->getMessage() . " in " . $e->getFile() . ':' . $e->getLine());
    if (ob_get_level()) ob_end_clean();
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error interno del servidor']);
    exit();
}
?>

