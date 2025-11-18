<?php
/**
 * Script para actualizar la tabla usuarios agregando columnas faltantes
 */

$host = 'localhost';
$usuario = 'root';
$contrasena = '';
$base_datos = 'neonparking';

echo "<!DOCTYPE html>
<html lang='es'>
<head>
    <meta charset='UTF-8'>
    <title>Actualizar Tabla Usuarios - Parking Neon</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 20px;
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            max-width: 600px;
            width: 100%;
        }
        h1 { color: #667eea; margin-top: 0; }
        .success { color: #10b981; background: #d1fae5; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .error { color: #ef4444; background: #fee2e2; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .info { color: #3b82f6; background: #dbeafe; padding: 15px; border-radius: 5px; margin: 10px 0; }
        a { color: #667eea; text-decoration: none; font-weight: bold; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class='container'>
        <h1>🔧 Actualizar Tabla Usuarios</h1>";

try {
    $conexion = new mysqli($host, $usuario, $contrasena, $base_datos);
    
    if ($conexion->connect_error) {
        throw new Exception("Error de conexión: " . $conexion->connect_error);
    }
    
    echo "<div class='success'>✓ Conexión a MySQL exitosa</div>";
    
    // Verificar si la columna 'rol' existe (primero rol, luego estado)
    $resultado = $conexion->query("SHOW COLUMNS FROM usuarios LIKE 'rol'");
    
    if ($resultado->num_rows == 0) {
        // La columna no existe, agregarla
        echo "<div class='info'>➕ Agregando columna 'rol'...</div>";
        $sql = "ALTER TABLE usuarios ADD COLUMN rol ENUM('admin', 'operador') NOT NULL DEFAULT 'operador' AFTER contrasena_hash";
        
        if ($conexion->query($sql)) {
            echo "<div class='success'>✓ Columna 'rol' agregada correctamente</div>";
        } else {
            throw new Exception("Error al agregar columna 'rol': " . $conexion->error);
        }
    } else {
        echo "<div class='info'>ℹ La columna 'rol' ya existe</div>";
    }
    
    // Verificar si la columna 'estado' existe
    $resultado = $conexion->query("SHOW COLUMNS FROM usuarios LIKE 'estado'");
    
    if ($resultado->num_rows == 0) {
        // La columna no existe, agregarla
        echo "<div class='info'>➕ Agregando columna 'estado'...</div>";
        $sql = "ALTER TABLE usuarios ADD COLUMN estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo' AFTER rol";
        
        if ($conexion->query($sql)) {
            echo "<div class='success'>✓ Columna 'estado' agregada correctamente</div>";
        } else {
            throw new Exception("Error al agregar columna 'estado': " . $conexion->error);
        }
    } else {
        echo "<div class='info'>ℹ La columna 'estado' ya existe</div>";
    }
    
    // Mostrar la estructura actual de la tabla
    echo "<div class='info'><strong>📊 Estructura actual de la tabla usuarios:</strong><br><br>";
    $resultado = $conexion->query("DESCRIBE usuarios");
    echo "<table style='width:100%; border-collapse: collapse;'>";
    echo "<tr style='background: #f3f4f6;'><th style='padding:8px; text-align:left; border:1px solid #ddd;'>Campo</th><th style='padding:8px; text-align:left; border:1px solid #ddd;'>Tipo</th><th style='padding:8px; text-align:left; border:1px solid #ddd;'>Default</th></tr>";
    while ($fila = $resultado->fetch_assoc()) {
        echo "<tr>";
        echo "<td style='padding:8px; border:1px solid #ddd;'>" . $fila['Field'] . "</td>";
        echo "<td style='padding:8px; border:1px solid #ddd;'>" . $fila['Type'] . "</td>";
        echo "<td style='padding:8px; border:1px solid #ddd;'>" . ($fila['Default'] ?? 'NULL') . "</td>";
        echo "</tr>";
    }
    echo "</table></div>";
    
    $conexion->close();
    
    echo "<div class='success'>";
    echo "<h3>🎉 Actualización completada</h3>";
    echo "<p><a href='../../views/login.html'>Ir a Login</a> | <a href='../../views/Register.html'>Ir a Registro</a></p>";
    echo "</div>";
    
} catch (Exception $e) {
    echo "<div class='error'>";
    echo "<strong>❌ Error:</strong><br>" . $e->getMessage();
    echo "</div>";
}

echo "
    </div>
</body>
</html>";
?>
