// Configuración de la API
window.API_BASE = window.API_BASE || '../backend/api';

// Variables globales
let configuracionActual = null;

// Elementos del DOM
const btnGuardar = document.getElementById('btnGuardar');

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar sesión
    const sesionValida = await verificarSesion();
    
    if (!sesionValida) {
        return;
    }
    
    // Cargar configuración actual
    await cargarConfiguracion();
    
    // Configurar botón de guardar
    if (btnGuardar) {
        btnGuardar.addEventListener('click', mostrarModalConfirmacion);
    }
    
    // Configurar modales
    configurarModales();
});

// Función para cargar configuración
async function cargarConfiguracion() {
    try {
        const response = await fetch(`${API_BASE}/obtener-configuracion.php`, {
            method: 'GET',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            configuracionActual = resultado.configuracion;
            
            // Llenar formulario con datos actuales
            document.getElementById('tarifaCarro').value = configuracionActual.tarifa_horaria_carro;
            document.getElementById('tarifaMinimaCarro').value = configuracionActual.tarifa_minima_carro;
            document.getElementById('tarifaMoto').value = configuracionActual.tarifa_horaria_moto;
            document.getElementById('tarifaMinimaMoto').value = configuracionActual.tarifa_minima_moto;
            document.getElementById('cuposCarro').value = configuracionActual.capacidad_carros;
            document.getElementById('cuposMoto').value = configuracionActual.capacidad_motos;
            
            // Mostrar ocupación actual
            document.getElementById('ocupadosCarro').textContent = resultado.ocupacion.carros_activos;
            document.getElementById('ocupadosMoto').textContent = resultado.ocupacion.motos_activas;
        } else {
            mostrarError(resultado.message || 'Error al cargar la configuración');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al cargar la configuración');
    }
}

// Función para mostrar modal de confirmación
function mostrarModalConfirmacion() {
    // Validar campos
    const tarifaCarro = parseFloat(document.getElementById('tarifaCarro').value);
    const tarifaMinimaCarro = parseFloat(document.getElementById('tarifaMinimaCarro').value);
    const tarifaMoto = parseFloat(document.getElementById('tarifaMoto').value);
    const tarifaMinimaMoto = parseFloat(document.getElementById('tarifaMinimaMoto').value);
    const cuposCarro = parseInt(document.getElementById('cuposCarro').value);
    const cuposMoto = parseInt(document.getElementById('cuposMoto').value);
    
    if (!tarifaCarro || !tarifaMinimaCarro || !tarifaMoto || !tarifaMinimaMoto || !cuposCarro || !cuposMoto) {
        mostrarError('Todos los campos son obligatorios');
        return;
    }
    
    if (tarifaCarro <= 0 || tarifaMoto <= 0 || cuposCarro <= 0 || cuposMoto <= 0) {
        mostrarError('Los valores deben ser mayores a cero');
        return;
    }
    
    // Validar que cupos no sean menores a los ocupados actuales
    const ocupadosCarro = parseInt(document.getElementById('ocupadosCarro').textContent);
    const ocupadosMoto = parseInt(document.getElementById('ocupadosMoto').textContent);
    
    if (cuposCarro < ocupadosCarro) {
        mostrarError(`No puedes reducir los cupos de carros a ${cuposCarro} porque actualmente hay ${ocupadosCarro} carros estacionados`);
        return;
    }
    
    if (cuposMoto < ocupadosMoto) {
        mostrarError(`No puedes reducir los cupos de motos a ${cuposMoto} porque actualmente hay ${ocupadosMoto} motos estacionadas`);
        return;
    }
    
    // Mostrar modal de confirmación
    const modal = document.getElementById('confirmModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// Función para guardar configuración
async function guardarConfiguracion() {
    // Deshabilitar botón
    if (btnGuardar) {
        btnGuardar.disabled = true;
        btnGuardar.querySelector('.btn-text').textContent = 'Guardando...';
    }
    
    try {
        const datos = {
            tarifa_horaria_carro: parseFloat(document.getElementById('tarifaCarro').value),
            tarifa_minima_carro: parseFloat(document.getElementById('tarifaMinimaCarro').value),
            tarifa_horaria_moto: parseFloat(document.getElementById('tarifaMoto').value),
            tarifa_minima_moto: parseFloat(document.getElementById('tarifaMinimaMoto').value),
            capacidad_carros: parseInt(document.getElementById('cuposCarro').value),
            capacidad_motos: parseInt(document.getElementById('cuposMoto').value)
        };
        
        const response = await fetch(`${API_BASE}/actualizar-configuracion.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos),
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            mostrarExito();
        } else {
            mostrarError(resultado.message || 'Error al guardar la configuración');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al guardar la configuración');
    } finally {
        // Rehabilitar botón
        if (btnGuardar) {
            btnGuardar.disabled = false;
            btnGuardar.querySelector('.btn-text').textContent = 'Guardar Cambios';
        }
    }
}

// Función para mostrar modal de éxito
function mostrarExito() {
    const modal = document.getElementById('successModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// Función para mostrar modal de error
function mostrarError(mensaje) {
    document.getElementById('errorMessage').textContent = mensaje;
    
    const modal = document.getElementById('errorModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// Función para configurar modales
function configurarModales() {
    // Modal de confirmación
    document.getElementById('cancelConfirm').onclick = () => {
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('show');
        document.body.style.overflow = '';
    };
    
    document.getElementById('confirmSave').onclick = () => {
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('show');
        document.body.style.overflow = '';
        guardarConfiguracion();
    };
    
    // Modal de éxito
    document.getElementById('closeSuccess').onclick = () => {
        const modal = document.getElementById('successModal');
        modal.classList.remove('show');
        document.body.style.overflow = '';
        window.location.href = 'dashboard.html';
    };
    
    // Modal de error
    document.getElementById('closeError').onclick = () => {
        const modal = document.getElementById('errorModal');
        modal.classList.remove('show');
        document.body.style.overflow = '';
    };
}
