# Base de Datos - Parking NEON

## Información General

- **Nombre de la Base de Datos**: `neonparking`
- **Motor**: MySQL / MariaDB
- **Charset**: UTF-8
- **Collation**: utf8mb4_general_ci

---

## Modelo de Datos

El sistema utiliza 4 tablas principales que gestionan usuarios, configuración, entradas de vehículos y pagos.

### Diagrama de Relaciones

```
┌─────────────────┐
│    usuarios     │
└────────┬────────┘
         │
         │ 1:N
         │
         ▼
┌─────────────────────┐         ┌──────────────────────┐
│ entradas_vehiculos  │◄────────┤ configuracion_       │
└──────────┬──────────┘         │    parqueadero       │
           │                    └──────────────────────┘
           │ 1:1
           │
           ▼
   ┌─────────────┐
   │    pagos    │
   └─────────────┘
```

---

## Tablas

### 1. `usuarios`

Almacena la información de los operadores y administradores del sistema.

| Campo                   | Tipo            | Descripción                                    |
|-------------------------|-----------------|------------------------------------------------|
| `id`                    | INT             | Identificador único (Primary Key)             |
| `nombre`                | VARCHAR(100)    | Nombre del usuario                            |
| `apellidos`             | VARCHAR(100)    | Apellidos del usuario                         |
| `telefono`              | VARCHAR(15)     | Teléfono de contacto (opcional)               |
| `direccion_parqueadero` | VARCHAR(255)    | Dirección del parqueadero (opcional)          |
| `correo_electronico`    | VARCHAR(150)    | Email único del usuario (UNIQUE)              |
| `contrasena_hash`       | VARCHAR(255)    | Contraseña encriptada con password_hash()     |
| `rol`                   | ENUM            | Rol: 'admin' o 'operador' (default: operador) |
| `estado`                | ENUM            | Estado: 'activo' o 'inactivo' (default: activo)|
| `fecha_creacion`        | TIMESTAMP       | Fecha de registro                             |
| `fecha_actualizacion`   | TIMESTAMP       | Última actualización                          |

**Restricciones:**
- `correo_electronico` debe ser único
- `rol` puede ser 'admin' o 'operador'
- `estado` puede ser 'activo' o 'inactivo'

---

### 2. `configuracion_parqueadero`

Configuración global del parqueadero (tarifas, capacidades).

| Campo                   | Tipo            | Descripción                                    |
|-------------------------|-----------------|------------------------------------------------|
| `id`                    | INT             | Identificador único (Primary Key)             |
| `nombre_parqueadero`    | VARCHAR(255)    | Nombre del establecimiento                    |
| `total_cupos_carros`    | INT             | Capacidad total de carros (default: 100)      |
| `total_cupos_motos`     | INT             | Capacidad total de motos (default: 50)        |
| `tarifa_horaria_carro`  | DECIMAL(10,2)   | Tarifa por hora de carro en COP (default: 5000)|
| `tarifa_horaria_moto`   | DECIMAL(10,2)   | Tarifa por hora de moto en COP (default: 2000)|
| `tarifa_minima_carro`   | DECIMAL(10,2)   | Tarifa mínima de carro (default: 5000)        |
| `tarifa_minima_moto`    | DECIMAL(10,2)   | Tarifa mínima de moto (default: 2000)         |
| `moneda`                | VARCHAR(3)      | Código de moneda (default: 'COP')             |
| `fecha_creacion`        | TIMESTAMP       | Fecha de creación del registro                |
| `fecha_actualizacion`   | TIMESTAMP       | Última actualización                          |

**Notas:**
- Solo debe existir un registro en esta tabla (id = 1)
- Las tarifas están en pesos colombianos (COP)
- El sistema soporta redondeo a múltiplos de 50 pesos

---

### 3. `entradas_vehiculos`

Registro de todos los vehículos que ingresan al parqueadero.

| Campo              | Tipo            | Descripción                                    |
|--------------------|-----------------|------------------------------------------------|
| `id`               | INT             | Identificador único (Primary Key)             |
| `id_operador`      | INT             | ID del operador que registró (Foreign Key)    |
| `placa`            | VARCHAR(10)     | Placa del vehículo                            |
| `tipo_vehiculo`    | ENUM            | Tipo: 'carro' o 'moto'                        |
| `color_vehiculo`   | VARCHAR(50)     | Color del vehículo (opcional)                 |
| `marca_vehiculo`   | VARCHAR(100)    | Marca del vehículo (opcional)                 |
| `modelo_vehiculo`  | VARCHAR(100)    | Modelo del vehículo (opcional)                |
| `observaciones`    | TEXT            | Observaciones adicionales (opcional)          |
| `fecha_entrada`    | DATE            | Fecha de ingreso (YYYY-MM-DD)                 |
| `hora_entrada`     | TIME            | Hora de ingreso (HH:MM:SS)                    |
| `estado`           | ENUM            | Estado: 'activo' o 'completado'               |
| `fecha_creacion`   | TIMESTAMP       | Timestamp de creación del registro            |

**Restricciones:**
- `id_operador` es Foreign Key hacia `usuarios(id)` con ON DELETE CASCADE
- `tipo_vehiculo` puede ser 'carro' o 'moto'
- `estado` puede ser 'activo' (dentro del parqueadero) o 'completado' (ya salió)

**Índices:**
- Se eliminó el índice UNIQUE en `placa` para permitir múltiples visitas del mismo vehículo

---

### 4. `pagos`

Registro de pagos al momento de la salida del vehículo.

| Campo                  | Tipo            | Descripción                                    |
|------------------------|-----------------|------------------------------------------------|
| `id`                   | INT             | Identificador único (Primary Key)             |
| `id_entrada_vehiculo`  | INT             | ID de la entrada asociada (Foreign Key)       |
| `fecha_salida`         | DATE            | Fecha de salida (YYYY-MM-DD)                  |
| `hora_salida`          | TIME            | Hora de salida (HH:MM:SS)                     |
| `minutos_estancia`     | INT             | Total de minutos que estuvo parqueado         |
| `tarifa_aplicada`      | DECIMAL(10,2)   | Tarifa horaria aplicada                       |
| `descuento`            | DECIMAL(10,2)   | Descuento aplicado (default: 0)               |
| `monto_total`          | DECIMAL(10,2)   | Monto final a pagar                           |
| `metodo_pago`          | ENUM            | Método: 'efectivo', 'tarjeta', 'transferencia'|
| `observaciones`        | TEXT            | Observaciones del pago (opcional)             |
| `fecha_creacion`       | TIMESTAMP       | Timestamp de creación del registro            |

**Restricciones:**
- `id_entrada_vehiculo` es Foreign Key hacia `entradas_vehiculos(id)` con ON DELETE CASCADE
- `metodo_pago` puede ser 'efectivo', 'tarjeta' o 'transferencia'
- Relación 1:1 con `entradas_vehiculos` (una entrada genera un pago)

**Cálculo del Monto:**
```
tiempo_en_horas = minutos_estancia / 60
monto_calculado = tiempo_en_horas * tarifa_aplicada
monto_total = MAX(monto_calculado, tarifa_minima) - descuento
monto_total = ROUND(monto_total / 50) * 50  // Redondeo a múltiplos de 50
```

---

## Relaciones Entre Tablas

### Relación: `usuarios` → `entradas_vehiculos` (1:N)
- Un usuario (operador) puede registrar múltiples entradas de vehículos
- Foreign Key: `entradas_vehiculos.id_operador` → `usuarios.id`
- ON DELETE CASCADE: Si se elimina un usuario, se eliminan todas sus entradas

### Relación: `entradas_vehiculos` → `pagos` (1:1)
- Cada entrada de vehículo genera un pago al salir
- Foreign Key: `pagos.id_entrada_vehiculo` → `entradas_vehiculos.id`
- ON DELETE CASCADE: Si se elimina una entrada, se elimina su pago asociado

### Relación: `configuracion_parqueadero` (Singleton)
- No tiene relaciones directas con otras tablas
- Es consultada por la lógica de negocio para obtener tarifas y capacidades

---

## Flujo de Datos

### 1. Registro de Entrada
```sql
INSERT INTO entradas_vehiculos 
  (placa, tipo_vehiculo, fecha_entrada, hora_entrada, id_operador, estado)
VALUES 
  ('ABC123', 'carro', '2025-11-20', '15:30:00', 1, 'activo');
```

### 2. Consulta de Vehículos Activos
```sql
SELECT * FROM entradas_vehiculos 
WHERE estado = 'activo' 
ORDER BY fecha_entrada DESC, hora_entrada DESC;
```

### 3. Registro de Salida y Pago
```sql
-- Paso 1: Buscar entrada activa
SELECT * FROM entradas_vehiculos 
WHERE placa = 'ABC123' AND estado = 'activo';

-- Paso 2: Calcular tiempo y monto

-- Paso 3: Registrar pago
INSERT INTO pagos 
  (id_entrada_vehiculo, fecha_salida, hora_salida, minutos_estancia, 
   tarifa_aplicada, monto_total, metodo_pago)
VALUES 
  (1, '2025-11-20', '17:45:00', 135, 5000, 11250, 'efectivo');

-- Paso 4: Actualizar estado de entrada
UPDATE entradas_vehiculos 
SET estado = 'completado' 
WHERE id = 1;
```

### 4. Estadísticas del Día
```sql
-- Vehículos activos
SELECT COUNT(*) FROM entradas_vehiculos WHERE estado = 'activo';

-- Ingresos del día
SELECT SUM(monto_total) FROM pagos 
WHERE fecha_salida = CURDATE();

-- Cupos disponibles
SELECT 
  (SELECT total_cupos_carros FROM configuracion_parqueadero) - 
  (SELECT COUNT(*) FROM entradas_vehiculos WHERE tipo_vehiculo = 'carro' AND estado = 'activo')
  AS cupos_carros_disponibles;
```

---

## Instalación

### 1. Crear la Base de Datos
```sql
CREATE DATABASE IF NOT EXISTS neonparking 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_general_ci;
```

### 2. Ejecutar el Script de Creación
```bash
mysql -u root -p neonparking < backend/sql/create_tables.sql
```

O desde MySQL:
```sql
USE neonparking;
SOURCE /path/to/backend/sql/create_tables.sql;
```

---

## Configuración de Conexión

El archivo `backend/config/Database.php` contiene los parámetros de conexión:

```php
private $host = "localhost";
private $db_name = "neonparking";
private $username = "root";
private $password = "";
private $charset = "utf8mb4";
```

---

## Respaldos y Mantenimiento

### Respaldo de la Base de Datos
```bash
mysqldump -u root -p neonparking > backup_neonparking_$(date +%Y%m%d).sql
```

### Restauración
```bash
mysql -u root -p neonparking < backup_neonparking_20251120.sql
```

### Limpieza de Datos Antiguos (Opcional)
```sql
-- Eliminar registros de entradas y pagos con más de 1 año
DELETE FROM entradas_vehiculos 
WHERE fecha_entrada < DATE_SUB(CURDATE(), INTERVAL 1 YEAR) 
AND estado = 'completado';
```

---

## Consideraciones de Seguridad

1. **Contraseñas**: Todas las contraseñas se almacenan con `password_hash()` de PHP
2. **SQL Injection**: Todas las consultas usan prepared statements
3. **Sesiones**: Sistema de sesiones PHP con validación en cada endpoint
4. **Validación**: Validación de datos tanto en frontend como en backend

---

## Notas Importantes

- **Redondeo de Tarifas**: El sistema redondea al múltiplo de 50 más cercano para facilitar el manejo de efectivo
- **Zona Horaria**: Todas las fechas/horas se almacenan en zona horaria de Bogotá (America/Bogota)
- **Estado de Vehículos**: Un vehículo está 'activo' mientras está dentro, y pasa a 'completado' al salir
- **Múltiples Visitas**: Un mismo vehículo puede tener múltiples registros de entrada/salida
