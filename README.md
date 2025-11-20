# Parking NEON

Sistema web de gestión para parqueaderos de barrio. Permite el control de entradas, salidas, cobros automáticos y administración de tarifas en tiempo real.

## Tabla de Contenidos

- [Características](#características)
- [Tecnologías](#tecnologías)
- [Requisitos Previos](#requisitos-previos)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Base de Datos](#base-de-datos)
- [Uso](#uso)
- [Desarrollo](#desarrollo)
- [Contribución](#contribución)
- [Licencia](#licencia)
- [Contacto](#contacto)

---

## Características

- **Gestión de Vehículos**: Registro rápido de entradas y salidas con búsqueda por placa
- **Cálculo Automático**: Tarifas calculadas según tiempo de estancia
- **Dashboard en Tiempo Real**: Visualización de ocupación, ingresos y estadísticas
- **Configuración Flexible**: Edición de tarifas y capacidades del parqueadero
- **Sistema de Usuarios**: Autenticación con roles (admin/operador)
- **Métodos de Pago**: Soporte para efectivo, tarjeta y transferencia
- **Historial Completo**: Registro detallado de todas las operaciones
- **Reportes Diarios**: Estadísticas de ingresos y flujo de vehículos

---

## Tecnologías

### Backend
- PHP 8.2+
- MySQL / MariaDB
- Apache 2.4+ (XAMPP)

### Frontend
- HTML5
- CSS3 (diseño responsive con tema neon)
- JavaScript ES6+
- Fetch API

### Herramientas
- Git para control de versiones
- phpMyAdmin para administración de base de datos

---

## Requisitos Previos

- **XAMPP** (Apache 2.4+ y MySQL 5.7+) o servidor LAMP/WAMP
- **PHP** 8.0 o superior
- **MySQL** 5.7 o superior
- **Git** para clonar el repositorio
- Navegador web moderno (Chrome, Firefox, Edge)

---

## Instalación

### 1. Clonar el Repositorio

```bash
# Con HTTPS
git clone https://github.com/cristiancallep/Parking_NEON.git

# Con SSH
git clone git@github.com:cristiancallep/Parking_NEON.git

# Navegar al directorio
cd Parking_NEON
```

### 2. Configurar el Servidor

**Para XAMPP:**
```bash
# Copiar el proyecto a htdocs
cp -r Parking_NEON C:/xampp/htdocs/
# O mover el directorio clonado directamente a C:/xampp/htdocs/
```

Iniciar Apache y MySQL desde el panel de control de XAMPP.

### 3. Configurar la Base de Datos

1. Acceder a phpMyAdmin: `http://localhost/phpmyadmin`

2. Crear la base de datos:
```sql
CREATE DATABASE neonparking CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```

3. Importar el esquema:
```bash
# Desde la línea de comandos
mysql -u root -p neonparking < backend/sql/create_tables.sql

# O importar manualmente desde phpMyAdmin
```

### 4. Configurar Conexión a la Base de Datos

Editar `backend/config/Database.php` si es necesario:

```php
private $host = "localhost";
private $db_name = "neonparking";
private $username = "root";
private $password = "";
```

---

## Configuración

---

## Configuración

### Variables de Entorno

El sistema utiliza configuración por defecto que puede modificarse en:
- `backend/config/Database.php`: Configuración de conexión a MySQL
- `backend/config/sesion.php`: Configuración de sesiones PHP

### Configuración Inicial del Parqueadero

Al instalar, el sistema crea una configuración por defecto:
- Cupos para carros: 100
- Cupos para motos: 50
- Tarifa horaria carros: $5,000 COP
- Tarifa horaria motos: $2,000 COP
- Tarifa mínima carros: $5,000 COP
- Tarifa mínima motos: $2,000 COP

Estos valores pueden modificarse desde el panel de configuración del sistema.

---

## Estructura del Proyecto

```
Parking_NEON/
├── index.html                  # Landing page
├── DATABASE.md                 # Documentación de base de datos
├── README.md                   # Este archivo
│
├── assets/                     # Recursos estáticos
│   ├── car-icon.svg
│   ├── motorcycle-icon.svg
│   ├── eye-icon.svg
│   ├── eye-closed.svg
│   ├── logoP.png
│   └── logoParking.png
│
├── backend/
│   ├── api/                    # Endpoints de la API
│   │   ├── actualizar-configuracion.php
│   │   ├── buscar-vehiculo.php
│   │   ├── estadisticas.php
│   │   ├── login.php
│   │   ├── logout.php
│   │   ├── obtener-configuracion.php
│   │   ├── obtener-vehiculos.php
│   │   ├── register.php
│   │   ├── registrar-entrada.php
│   │   ├── registrar-salida.php
│   │   └── verificar-sesion.php
│   │
│   ├── config/                 # Configuración
│   │   ├── Database.php        # Conexión a BD
│   │   └── sesion.php          # Configuración de sesiones
│   │
│   └── sql/
│       └── create_tables.sql   # Esquema de base de datos
│
├── scripts/                    # JavaScript
│   ├── configuracion.js
│   ├── dashboard-actualizado.js
│   ├── login.js
│   ├── Register.js
│   ├── registrar-entrada-new.js
│   ├── registrar-salida-new.js
│   └── sesion.js
│
├── styles/                     # Hojas de estilo
│   ├── configuracion.css
│   ├── dashboard.css
│   ├── index.css
│   ├── login.css
│   ├── Register.css
│   ├── registrar-entrada.css
│   └── registrar-salida.css
│
└── views/                      # Páginas HTML
    ├── configuracion.html      # Panel de configuración
    ├── dashboard.html          # Dashboard principal
    ├── login.html              # Inicio de sesión
    ├── Register.html           # Registro de usuarios
    ├── registrar-entrada.html  # Registro de entrada
    └── registrar-salida.html   # Registro de salida
```

---

## Base de Datos

El sistema utiliza 4 tablas principales:

### `usuarios`
Almacena operadores y administradores del sistema.

### `configuracion_parqueadero`
Configuración global (tarifas, capacidades, moneda).

### `entradas_vehiculos`
Registro de entradas de vehículos al parqueadero.

### `pagos`
Registro de pagos y salidas de vehículos.

**Para documentación completa del modelo de datos, consultar [DATABASE.md](DATABASE.md)**

---

## Uso

### Acceso al Sistema

1. Abrir navegador y navegar a: `http://localhost/Parking_NEON`
2. Hacer clic en "Login"
3. Registrarse como nuevo usuario o iniciar sesión

### Flujo de Trabajo

#### 1. Registrar Entrada
- Dashboard > Registrar Entrada
- Ingresar placa del vehículo
- Seleccionar tipo (carro/moto)
- Opcionalmente agregar color, marca, modelo
- Confirmar registro

#### 2. Visualizar Vehículos Activos
- El dashboard muestra en tiempo real los vehículos dentro del parqueadero
- Se actualiza automáticamente cada 20 segundos

#### 3. Registrar Salida
- Dashboard > Registrar Salida
- Buscar vehículo por placa
- Sistema calcula automáticamente el monto a cobrar
- Seleccionar método de pago
- Ingresar monto recibido (para efectivo)
- Confirmar pago y registrar salida

#### 4. Configurar Tarifas
- Dashboard > Configuración (ícono de engranaje)
- Editar tarifas horarias y mínimas
- Modificar capacidades del parqueadero
- Guardar cambios

### Roles de Usuario

- **Operador**: Puede registrar entradas/salidas y consultar estadísticas
- **Administrador**: Además de lo anterior, puede modificar configuración del parqueadero

---

## Desarrollo

### Configurar Entorno de Desarrollo

```bash
# Clonar repositorio
git clone https://github.com/cristiancallep/Parking_NEON.git
cd Parking_NEON

# Crear rama para desarrollo
git checkout -b feature/nueva-funcionalidad

# Instalar base de datos de desarrollo
mysql -u root -p neonparking < backend/sql/create_tables.sql
```

### Estructura de Branches

- `main`: Producción estable
- `backend-setup`: Desarrollo backend
- `feature/*`: Nuevas características
- `fix/*`: Correcciones de bugs

### Convenciones de Código

#### PHP
- PSR-12 para estilo de código
- Usar prepared statements para todas las consultas
- Validar y sanitizar inputs del usuario
- Manejo de errores con try-catch

#### JavaScript
- ES6+ features
- Async/await para operaciones asíncronas
- Nombres descriptivos de funciones y variables
- Comentarios para lógica compleja

#### CSS
- Metodología BEM para clases
- Variables CSS para colores y medidas
- Mobile-first responsive design

### Commits

Usar convención de commits semánticos:

```bash
feat: agregar módulo de reportes mensuales
fix: corregir cálculo de tarifas para estadías mayores a 24h
docs: actualizar documentación de API
style: aplicar formato a archivos CSS
refactor: reorganizar estructura de carpetas
test: agregar pruebas unitarias para cálculo de tarifas
chore: actualizar dependencias
```

---

## Contribución

### Flujo de Trabajo para Colaboradores
## Contribución

### Flujo de Trabajo para Colaboradores

#### 1. Configurar Git (Primera vez)

```bash
# Configurar identidad
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@ejemplo.com"

# Verificar configuración
git config --list
```

#### 2. Autenticación

**Opción A: Token de Acceso Personal (Recomendado)**

1. GitHub > Settings > Developer settings > Personal access tokens
2. Generate new token (classic)
3. Seleccionar scope: `repo`
4. Copiar y guardar el token de forma segura
5. Usar el token como password al hacer push

**Opción B: SSH**

```bash
# Generar clave SSH
ssh-keygen -t ed25519 -C "tu-email@ejemplo.com"

# Copiar clave pública
cat ~/.ssh/id_ed25519.pub

# Agregar en GitHub > Settings > SSH and GPG keys
```

#### 3. Flujo de Trabajo

```bash
# 1. Actualizar repositorio local
git pull origin backend-setup

# 2. Crear rama para nueva feature
git checkout -b feature/descripcion-corta

# 3. Realizar cambios en el código

# 4. Revisar cambios
git status
git diff

# 5. Preparar commit
git add .

# 6. Hacer commit
git commit -m "feat: descripción del cambio"

# 7. Subir cambios
git push origin feature/descripcion-corta

# 8. Crear Pull Request en GitHub
```

### Guías de Contribución

1. **Seguir las convenciones de código** establecidas en el proyecto
2. **Escribir commits descriptivos** usando convención semántica
3. **Probar cambios localmente** antes de hacer push
4. **Documentar nuevas features** en código y README si es necesario
5. **Actualizar DATABASE.md** si se modifican tablas o esquema

---

## Solución de Problemas

### Error: Permission denied (403)

**Causa**: No tienes permisos de colaborador o token inválido

**Solución**:
```bash
# Verificar acceso
git ls-remote origin

# Verificar configuración
git remote -v

# Regenerar token en GitHub si expiró
```

### Error: Your branch is behind

**Solución**:
```bash
# Actualizar rama local
git pull origin backend-setup

# Si hay conflictos, resolverlos manualmente
# Luego:
git add .
git commit -m "resolve: merge conflicts"
```

### Error: Could not connect to database

**Causa**: MySQL no está corriendo o credenciales incorrectas

**Solución**:
1. Verificar que Apache y MySQL estén corriendo en XAMPP
2. Verificar credenciales en `backend/config/Database.php`
3. Verificar que la base de datos `neonparking` exista

### Error: Session not found

**Causa**: Sesión expirada o no iniciada

**Solución**:
1. Cerrar sesión y volver a iniciar
2. Verificar que las cookies estén habilitadas
3. Limpiar caché del navegador

---

## Licencia

Este proyecto es de uso privado. Todos los derechos reservados.

---

## Contacto

**Propietario**: Cristian Calle  
**Email**: crisscp99@gmail.com  
**GitHub**: [@cristiancallep](https://github.com/cristiancallep)

### Soporte

- **Reportar bugs**: Crear issue en GitHub con etiqueta `bug`
- **Solicitar features**: Crear issue con etiqueta `enhancement`
- **Preguntas**: Usar discussions en GitHub o contactar por email

---

## Notas Importantes

- **Seguridad**: Nunca compartir tokens de acceso o credenciales
- **Base de Datos**: Realizar backups regulares antes de cambios importantes
- **Producción**: Cambiar credenciales por defecto antes de deployment
- **Testing**: Probar en entorno local antes de hacer push
- **Documentación**: Mantener actualizada con cada cambio significativo

---

**Versión**: 1.0.0  
**Última actualización**: Noviembre 2025