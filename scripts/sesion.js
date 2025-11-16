// Configuración de la API (definida una vez globalmente para evitar redeclaraciones)
window.API_BASE = window.API_BASE || 'http://localhost/ENTREGA1/backend/api';

// Variable global para almacenar datos del usuario
let usuarioActual = null;

// Función para verificar si hay sesión activa
async function verificarSesion() {
    try {
        const response = await fetch(`${API_BASE}/verificar-sesion.php`, {
            method: 'GET',
            credentials: 'include' // Importante: enviar cookies de sesión
        });
        
        const resultado = await response.json();
        
        if (resultado.logged_in) {
            usuarioActual = resultado.usuario;
            return true;
        } else {
            // No hay sesión activa, redirigir a login
            window.location.href = 'login.html';
            return false;
        }
    } catch (error) {
        console.error('Error al verificar sesión:', error);
        window.location.href = 'login.html';
        return false;
    }
}

// Función para cerrar sesión
async function cerrarSesion() {
    if (!confirm('¿Estás seguro de que deseas cerrar sesión?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/logout.php`, {
            method: 'POST',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            // Sesión cerrada, redirigir a login
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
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
        const response = await fetch(`${API_BASE}/estadisticas.php`, {
            method: 'GET',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            return resultado.estadisticas;
        } else {
            console.error('Error al obtener estadísticas:', resultado.message);
            return null;
        }
    } catch (error) {
        console.error('Error:', error);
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
        
        // Manejar click en botón de logout
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', cerrarSesion);
        }
    }
});
