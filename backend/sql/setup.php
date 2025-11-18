<?php
/**
 * Script de configuración automática de la base de datos
 * Ejecutar este archivo una sola vez para crear todas las tablas
 */

// Configuración de la conexión
$host = 'localhost';
$usuario = 'root';
$contrasena = '';
$base_datos = 'neonparking';

echo "<!DOCTYPE html>
<html lang='es'>
<head>
    <meta charset='UTF-8'>
    <title>Setup - Parking Neon</title>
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
        h1 {
            color: #667eea;
            margin-top: 0;
        }
        .success {
            color: #10b981;
            background: #d1fae5;
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
        }
        .error {
            color: #ef4444;
            background: #fee2e2;
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
        }
        .info {
            color: #3b82f6;
            background: #dbeafe;
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
        }
        .step {
            margin: 15px 0;
            padding-left: 20px;
        }
        a {
            color: #667eea;
            text-decoration: none;
            font-weight: bold;
        }
        a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class='container'>
        <h1>🚀 Setup Parking NEON</h1>";

try {
    // Intentar conectar a MySQL sin base de datos específica
    $conexion = new mysqli($host, $usuario, $contrasena);
    
    if ($conexion->connect_error) {
        throw new Exception("Error de conexión: " . $conexion->connect_error);
    }
    
    echo "<div class='success'>✓ Conexión a MySQL exitosa</div>";
    
    // Crear la base de datos si no existe
    $sql_crear_bd = "CREATE DATABASE IF NOT EXISTS $base_datos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
    if ($conexion->query($sql_crear_bd)) {
        echo "<div class='success'>✓ Base de datos '$base_datos' creada/verificada</div>";
    } else {
        throw new Exception("Error al crear la base de datos: " . $conexion->error);
    }
    
    // Seleccionar la base de datos
    $conexion->select_db($base_datos);
    
    // Leer el archivo SQL
    $sql_file = __DIR__ . '/create_tables.sql';
    if (!file_exists($sql_file)) {
        throw new Exception("No se encuentra el archivo create_tables.sql");
    }
    
    $sql_content = file_get_contents($sql_file);
    
    // Dividir el contenido en sentencias individuales
    $sentencias = array_filter(
        array_map('trim', explode(';', $sql_content)),
        function($sentencia) {
            // Filtrar comentarios y líneas vacías
            return !empty($sentencia) && 
                   !preg_match('/^--/', $sentencia) && 
                   !preg_match('/^USE/', $sentencia);
        }
    );
    
    echo "<div class='info'>📋 Ejecutando " . count($sentencias) . " sentencias SQL...</div>";
    
    $contador = 0;
    $errores_ignorables = ['Duplicate entry', 'Duplicate key name', 'already exists'];
    
    foreach ($sentencias as $sentencia) {
        if ($conexion->query($sentencia)) {
            $contador++;
        } else {
            // Verificar si el error es ignorable
            $error_ignorable = false;
            foreach ($errores_ignorables as $patron) {
                if (strpos($conexion->error, $patron) !== false) {
                    $error_ignorable = true;
                    break;
                }
            }
            
            if (!$error_ignorable) {
                echo "<div class='error'>⚠ Error en sentencia: " . substr($sentencia, 0, 50) . "...<br>" . $conexion->error . "</div>";
            } else {
                $contador++; // Contar como éxito si el error es ignorable
            }
        }
    }
    
    echo "<div class='success'>✓ $contador sentencias ejecutadas correctamente</div>";
    
    // Verificar tablas creadas
    $resultado = $conexion->query("SHOW TABLES");
    $tablas = [];
    while ($fila = $resultado->fetch_array()) {
        $tablas[] = $fila[0];
    }
    
    echo "<div class='info'>";
    echo "<strong>📊 Tablas creadas:</strong><br>";
    echo "<div class='step'>" . implode("<br>", $tablas) . "</div>";
    echo "</div>";
    
    // Verificar si hay usuarios
    $resultado_usuarios = $conexion->query("SELECT COUNT(*) as total FROM usuarios");
    $total_usuarios = $resultado_usuarios->fetch_assoc()['total'];
    
    if ($total_usuarios == 0) {
        echo "<div class='info'>ℹ No hay usuarios registrados. Puedes crear uno desde la página de registro.</div>";
    } else {
        echo "<div class='success'>✓ Hay $total_usuarios usuario(s) registrado(s)</div>";
    }
    
    $conexion->close();
    
    echo "<div class='success'>";
    echo "<h3>🎉 Configuración completada exitosamente</h3>";
    echo "<p>Tu base de datos está lista para usar.</p>";
    echo "<p><a href='../../views/Register.html'>Ir a Registro</a> | <a href='../../views/login.html'>Ir a Login</a> | <a href='../../index.html'>Ir al Inicio</a></p>";
    echo "</div>";
    
} catch (Exception $e) {
    echo "<div class='error'>";
    echo "<strong>❌ Error:</strong><br>" . $e->getMessage();
    echo "</div>";
    echo "<div class='info'>";
    echo "<strong>Pasos para solucionar:</strong>";
    echo "<div class='step'>";
    echo "1. Verifica que XAMPP esté corriendo<br>";
    echo "2. Asegúrate de que MySQL esté iniciado<br>";
    echo "3. Verifica la configuración en backend/config/Database.php<br>";
    echo "</div>";
    echo "</div>";
}

echo "
    </div>
</body>
</html>";
?>
