-- ============================================================================
-- Script de creación de tablas para Parking NEON
-- Base de datos: neonparking
-- ============================================================================

USE neonparking;

-- Tabla de usuarios / operadores
CREATE TABLE IF NOT EXISTS usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    telefono VARCHAR(15),
    direccion_parqueadero VARCHAR(255),
    correo_electronico VARCHAR(150) NOT NULL UNIQUE,
    contrasena_hash VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'operador') NOT NULL DEFAULT 'operador',
    estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla de configuración del parqueadero
CREATE TABLE IF NOT EXISTS configuracion_parqueadero (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre_parqueadero VARCHAR(255) NOT NULL DEFAULT 'Parking NEON',
    total_cupos_carros INT NOT NULL DEFAULT 100,
    total_cupos_motos INT NOT NULL DEFAULT 50,
    tarifa_horaria_carro DECIMAL(10,2) NOT NULL DEFAULT 5000,
    tarifa_horaria_moto DECIMAL(10,2) NOT NULL DEFAULT 2000,
    tarifa_minima_carro DECIMAL(10,2) NOT NULL DEFAULT 5000,
    tarifa_minima_moto DECIMAL(10,2) NOT NULL DEFAULT 2000,
    moneda VARCHAR(3) NOT NULL DEFAULT 'COP',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla de entradas de vehículos
CREATE TABLE IF NOT EXISTS entradas_vehiculos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    id_operador INT NOT NULL,
    placa VARCHAR(10) NOT NULL UNIQUE,
    tipo_vehiculo ENUM('carro', 'moto') NOT NULL,
    color_vehiculo VARCHAR(50),
    marca_vehiculo VARCHAR(100),
    modelo_vehiculo VARCHAR(100),
    observaciones TEXT,
    fecha_entrada DATE NOT NULL,
    hora_entrada TIME NOT NULL,
    estado ENUM('activo', 'completado') NOT NULL DEFAULT 'activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_operador) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Tabla de salidas / pagos
CREATE TABLE IF NOT EXISTS pagos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    id_entrada_vehiculo INT NOT NULL,
    fecha_salida DATE NOT NULL,
    hora_salida TIME NOT NULL,
    minutos_estancia INT,
    tarifa_aplicada DECIMAL(10,2) NOT NULL,
    descuento DECIMAL(10,2) NOT NULL DEFAULT 0,
    monto_total DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('efectivo', 'tarjeta', 'transferencia') NOT NULL DEFAULT 'efectivo',
    observaciones TEXT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_entrada_vehiculo) REFERENCES entradas_vehiculos(id) ON DELETE CASCADE
);

-- Insertar configuración por defecto
INSERT IGNORE INTO configuracion_parqueadero 
    (nombre_parqueadero, total_cupos_carros, total_cupos_motos, tarifa_horaria_carro, tarifa_horaria_moto) 
VALUES 
    ('Parking NEON', 100, 50, 5000, 2000);

-- ============================================================================
-- FIN DEL SCRIPT
-- ============================================================================
