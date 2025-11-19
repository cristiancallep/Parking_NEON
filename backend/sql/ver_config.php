<?php
$host = 'localhost';
$usuario = 'root';
$contrasena = '';
$base_datos = 'neonparking';

header('Content-Type: application/json');

try {
    $conexion = new mysqli($host, $usuario, $contrasena, $base_datos);
    
    if ($conexion->connect_error) {
        throw new Exception("Error de conexión");
    }
    
    $resultado = $conexion->query("SELECT * FROM configuracion_parqueadero LIMIT 1");
    $config = $resultado->fetch_assoc();
    
    echo json_encode($config, JSON_PRETTY_PRINT);
    
    $conexion->close();
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
?>
