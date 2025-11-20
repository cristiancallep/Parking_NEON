// Configuración de la API (definida una vez globalmente para evitar redeclaraciones)
window.API_BASE = window.API_BASE || '../backend/api';

// Variable global para almacenar datos del usuario
window.usuarioActual = null;

// Función para verificar si hay sesión activa
async function verificarSesion() {
    try {
        const response = await fetch(`${API_BASE}/verificar-sesion.php`, {
            method: 'GET',
            credentials: 'include' // Importante: enviar cookies de sesión
        });
        
        const resultado = await response.json();
        
        if (resultado.logged_in) {
            window.usuarioActual = resultado.usuario;
            return true;
        } else {
            // No hay sesión activa, redirigir al index
            window.location.href = '../index.html';
            return false;
        }
    } catch (error) {
        console.error('Error al verificar sesión:', error);
        window.location.href = '../index.html';
        return false;
    }
}

// Función para cerrar sesión
async function cerrarSesion() {
    try {
        const response = await fetch(`${API_BASE}/logout.php`, {
            method: 'POST',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            // Sesión cerrada, redirigir al index
            window.location.href = '../index.html';
        }
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
        // Incluso si hay error, intentar redirigir
        window.location.href = '../index.html';
    }
}

// Función para obtener el nombre completo del usuario
function getNombreCompleto() {
    if (!usuarioActual) return 'Usuario';
    return `${usuarioActual.nombre} ${usuarioActual.apellidos}`;
}

// Función para obtener estadísticas del dashboard
async function obtenerEstadisticas() {
    try {
        console.log('Obteniendo estadísticas de:', `${API_BASE}/estadisticas.php`);
        const response = await fetch(`${API_BASE}/estadisticas.php`, {
            method: 'GET',
            credentials: 'include'
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        const resultado = await response.json();
        console.log('Resultado parseado:', resultado);
        
        if (resultado.success) {
            return resultado.estadisticas;
        } else {
            console.error('Error al obtener estadísticas:', resultado.message);
            return null;
        }
    } catch (error) {
        console.error('Error en obtenerEstadisticas():', error);
        return null;
    }
}

// Función para obtener vehículos
async function obtenerVehiculos(filtro = 'activos') {
    try {
        const response = await fetch(`${API_BASE}/obtener-vehiculos.php?filtro=${filtro}`, {
            method: 'GET',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            return resultado.vehiculos;
        } else {
            console.error('Error al obtener vehículos:', resultado.message);
            return [];
        }
    } catch (error) {
        console.error('Error:', error);
        return [];
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar sesión primero
    const sesionValida = await verificarSesion();
    
    if (sesionValida) {
        // Si hay sesión, actualizar la UI con los datos del usuario
        const operadorText = document.querySelector('.operator-text');
        if (operadorText) {
            operadorText.textContent = `Operador: ${getNombreCompleto()}`;
        }
        
        // El manejo del botón de logout se hace en el dashboard.html con el modal
        // No agregamos listener aquí para evitar duplicados
    }
});
