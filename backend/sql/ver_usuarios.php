<?php
/**
 * Script para ver usuarios registrados (solo para desarrollo/debug)
 */

$host = 'localhost';
$usuario = 'root';
$contrasena = '';
$base_datos = 'neonparking';

echo "<!DOCTYPE html>
<html lang='es'>
<head>
    <meta charset='UTF-8'>
    <title>Ver Usuarios - Parking Neon</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 20px;
            min-height: 100vh;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            max-width: 900px;
            margin: 0 auto;
        }
        h1 { color: #667eea; margin-top: 0; }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th {
            background: #667eea;
            color: white;
            padding: 12px;
            text-align: left;
        }
        td {
            padding: 10px;
            border-bottom: 1px solid #e5e7eb;
        }
        tr:hover {
            background: #f9fafb;
        }
        .success { color: #10b981; background: #d1fae5; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .error { color: #ef4444; background: #fee2e2; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .hash { 
            font-family: monospace; 
            font-size: 11px; 
            word-break: break-all;
            max-width: 200px;
        }
        a { color: #667eea; text-decoration: none; font-weight: bold; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class='container'>
        <h1>👥 Usuarios Registrados</h1>";

try {
    $conexion = new mysqli($host, $usuario, $contrasena, $base_datos);
    
    if ($conexion->connect_error) {
        throw new Exception("Error de conexión: " . $conexion->connect_error);
    }
    
    echo "<div class='success'>✓ Conexión a MySQL exitosa</div>";
    
    // Obtener todos los usuarios
    $sql = "SELECT id, nombre, apellidos, correo_electronico, telefono, rol, estado, fecha_creacion FROM usuarios ORDER BY fecha_creacion DESC";
    $resultado = $conexion->query($sql);
    
    if ($resultado->num_rows > 0) {
        echo "<p><strong>Total de usuarios:</strong> " . $resultado->num_rows . "</p>";
        
        echo "<table>";
        echo "<tr>";
        echo "<th>ID</th>";
        echo "<th>Nombre Completo</th>";
        echo "<th>Email</th>";
        echo "<th>Teléfono</th>";
        echo "<th>Rol</th>";
        echo "<th>Estado</th>";
        echo "<th>Fecha Registro</th>";
        echo "</tr>";
        
        while ($usuario = $resultado->fetch_assoc()) {
            echo "<tr>";
            echo "<td>" . $usuario['id'] . "</td>";
            echo "<td>" . htmlspecialchars($usuario['nombre'] . ' ' . $usuario['apellidos']) . "</td>";
            echo "<td>" . htmlspecialchars($usuario['correo_electronico']) . "</td>";
            echo "<td>" . htmlspecialchars($usuario['telefono'] ?? 'N/A') . "</td>";
            echo "<td>" . $usuario['rol'] . "</td>";
            echo "<td><span style='color:" . ($usuario['estado'] == 'activo' ? '#10b981' : '#ef4444') . "'>" . $usuario['estado'] . "</span></td>";
            echo "<td>" . date('d/m/Y H:i', strtotime($usuario['fecha_creacion'])) . "</td>";
            echo "</tr>";
        }
        
        echo "</table>";
    } else {
        echo "<div class='error'>No hay usuarios registrados</div>";
    }
    
    $conexion->close();
    
    echo "<p><a href='../../views/login.html'>Ir a Login</a> | <a href='../../views/Register.html'>Registrar Nuevo Usuario</a></p>";
    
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
