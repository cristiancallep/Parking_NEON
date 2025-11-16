// Configuración de la API (usar variable global compartida para evitar errores de redeclaración)
window.API_BASE = window.API_BASE || 'http://localhost/ENTREGA1/backend/api';

// Elementos del formulario
const form = document.getElementById('salidaForm') || document.getElementById('registroSalidaForm');
const placaInput = document.getElementById('placa');
const montoInput = document.getElementById('monto');

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    // Primero verificar sesión
    const sesionValida = await verificarSesion();
    
    if (!sesionValida) {
        return; // La función verificarSesion() redirige si no hay sesión
    }
    
    // Si hay sesión, configurar el formulario
    if (form) {
        form.addEventListener('submit', registrarSalida);
    }
    
    // Formatear placa a mayúsculas
    if (placaInput) {
        placaInput.addEventListener('input', () => {
            placaInput.value = placaInput.value.toUpperCase();
        });
    }
    
    // Solo números y punto en el monto
    if (montoInput) {
        montoInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9.]/g, '');
        });
    }
});

// Función para registrar salida de vehículo
async function registrarSalida(e) {
    e.preventDefault();
    
    const placa = placaInput.value.trim();
    
    if (!placa) {
        alert('Por favor ingresa la placa del vehículo');
        return;
    }
    
    // Preparar datos para enviar
    const datos = {
        placa: placa,
        monto_pagado: montoInput?.value ? parseFloat(montoInput.value) : 0,
        metodo_pago: document.getElementById('metodoPago')?.value || 'efectivo'
    };
    
    // Desabilitar botón mientras se envía
    const submitBtn = form.querySelector('.btn-submit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Registrando salida...</span>';
    }
    
    try {
        const response = await fetch(`${API_BASE}/registrar-salida.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos),
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            // Salida registrada correctamente
            const mensajeExito = `¡Salida registrada correctamente!

Placa: ${resultado.placa}
Tiempo: ${resultado.horas_estacionado} horas
Tarifa: $${formatoMoneda(resultado.tarifa_por_hora)}/hora
Subtotal: $${formatoMoneda(resultado.subtotal)}
Descuento: $${formatoMoneda(resultado.descuento)}
TOTAL: $${formatoMoneda(resultado.monto_total)}
Método: ${resultado.metodo_pago}`;
            
            alert(mensajeExito);
            form.reset();
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 500);
        } else {
            // Error en el registro
            alert('Error: ' + resultado.message);
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<span>Registrar Salida</span>';
            }
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión. Verifica que el backend esté activo.');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Registrar Salida</span>';
        }
    }
}

// Función auxiliar para formatear moneda
function formatoMoneda(valor) {
    return new Intl.NumberFormat('es-CO', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(valor);
}
