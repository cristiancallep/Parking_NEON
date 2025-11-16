<?php
// Configuración de conexión a MySQL
// Esta es la configuración típica de XAMPP

$host = 'localhost';           // Tu servidor (en XAMPP siempre es localhost)
$usuario = 'root';             // Usuario por defecto en XAMPP
$contrasena = '';              // Contraseña (vacía en XAMPP por defecto)
$base_datos = 'neonparking';   // Tu base de datos

// Crear conexión
$conexion = new mysqli($host, $usuario, $contrasena, $base_datos);

// Verificar si la conexión fue exitosa
if ($conexion->connect_error) {
    // Si hay error, mostrar un mensaje
    die(json_encode([
        'success' => false,
        'message' => 'Error de conexión a la base de datos: ' . $conexion->connect_error
    ]));
}

// Establecer el charset a UTF-8 para caracteres especiales
$conexion->set_charset("utf8");

// Aquí la variable $conexion está disponible para todo el backend
?>
