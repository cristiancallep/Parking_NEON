// Elementos del formulario
const form = document.getElementById('entradaForm');
const placaInput = document.getElementById('placa');
const colorInput = document.getElementById('color');
const observacionesInput = document.getElementById('observaciones');
const tipoVehiculoInputs = document.querySelectorAll('input[name="tipoVehiculo"]');
const btnRegister = document.querySelector('.btn-register');

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Página cargada, verificando sesión...');
    
    // Primero verificar sesión
    const sesionValida = await verificarSesion();
    
    if (!sesionValida) {
        console.log('Sesión no válida, redirigiendo...');
        return; // La función verificarSesion() redirige si no hay sesión
    }
    
    console.log('Sesión válida, configurando formulario...');
    
    // Conectar botón de registro
    if (btnRegister) {
        btnRegister.addEventListener('click', (e) => {
            console.log('Botón de registro presionado');
            e.preventDefault();
            registrarEntrada();
        });
    } else {
        console.error('No se encontró botón de registro');
    }
    
    // Conectar evento submit al formulario (por si se envía con Enter)
    if (form) {
        form.addEventListener('submit', (e) => {
            console.log('Formulario enviado');
            e.preventDefault();
            registrarEntrada();
        });
    } else {
        console.error('No se encontró formulario');
    }
    
    // Formatear placa a mayúsculas
    if (placaInput) {
        placaInput.addEventListener('input', () => {
            placaInput.value = placaInput.value.toUpperCase();
        });
    }
    
    // Cargar tarifas y estado inicial del parqueadero
    cargarEstadoParqueadero();
});

// Función para registrar entrada de vehículo
async function registrarEntrada() {
    console.log('Iniciando registro de entrada...');
    
    // Validar que hay un formulario
    if (!form) {
        alert('Error: No se encontró el formulario');
        return;
    }
    
    // Validar tipo de vehículo
    const tipoVehiculoSeleccionado = Array.from(tipoVehiculoInputs).find(input => input.checked);
    if (!tipoVehiculoSeleccionado) {
        alert('Por favor selecciona un tipo de vehículo (Carro o Moto)');
        return;
    }
    
    // Validar placa
    const placa = placaInput.value.trim().toUpperCase();
    if (!placa) {
        alert('Por favor ingresa la placa del vehículo');
        placaInput.focus();
        return;
    }
    
    // Validar formato de placa (al menos 3 caracteres)
    if (placa.length < 3) {
        alert('La placa debe tener al menos 3 caracteres');
        placaInput.focus();
        return;
    }
    
    // Validar color
    const color = colorInput.value.trim();
    if (!color) {
        alert('Por favor selecciona un color');
        colorInput.focus();
        return;
    }
    
    console.log('Validación OK. Datos:', {
        placa: placa,
        tipo: tipoVehiculoSeleccionado.value,
        color: color
    });
    
    // Preparar datos para enviar
    const datos = {
        placa: placa,
        tipo_vehiculo: tipoVehiculoSeleccionado.value,
        color_vehiculo: color,
        observaciones: observacionesInput?.value || ''
    };
    
    // Desabilitar botón mientras se envía
    if (btnRegister) {
        btnRegister.disabled = true;
        btnRegister.innerHTML = '<span class="btn-text">Registrando entrada...</span>';
    }
    
    try {
        console.log('Enviando petición a:', `${window.API_BASE}/registrar-entrada.php`);

        const response = await fetch(`${window.API_BASE}/registrar-entrada.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos),
            credentials: 'include'
        });
        
        console.log('Respuesta recibida:', response.status);
        
        const resultado = await response.json();
        console.log('JSON parsificado:', resultado);
        
        if (resultado.success) {
            // Entrada registrada correctamente
            alert(`✓ ¡Entrada registrada correctamente!\n\nPlaca: ${resultado.placa}\nTipo: ${resultado.tipo_vehiculo}\nHora: ${resultado.hora_entrada}`);
            form.reset();
            
            // Limpiar selecciones
            tipoVehiculoInputs.forEach(input => input.checked = false);
            document.getElementById('carro').checked = true;
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            // Refrescar estado/tarifas en la vista (por si se queda en la misma página)
            cargarEstadoParqueadero();
        } else {
            // Error en el registro
            alert('❌ Error: ' + (resultado.message || 'Error desconocido'));
            console.error('Error en respuesta:', resultado);
            
            if (btnRegister) {
                btnRegister.disabled = false;
                btnRegister.innerHTML = '<span class="btn-text">Registrar Entrada</span><span class="btn-icon">✓</span>';
            }
        }
    } catch (error) {
        console.error('Error en fetch:', error);
        alert('❌ Error de conexión:\n' + error.message + '\n\nVerifica que el backend esté activo.');
        
        if (btnRegister) {
            btnRegister.disabled = false;
            btnRegister.innerHTML = '<span class="btn-text">Registrar Entrada</span><span class="btn-icon">✓</span>';
        }
    }
}

// Cargar tarifas y estado del parqueadero para mostrar en la vista
async function cargarEstadoParqueadero() {
    try {
        const res = await fetch(`${window.API_BASE}/estadisticas.php`, {
            method: 'GET',
            credentials: 'include'
        });
        if (!res.ok) {
            console.warn('No se pudo cargar estadisticas, status:', res.status);
            return;
        }
        const json = await res.json();
        if (!json.success || !json.estadisticas) {
            console.warn('Respuesta de estadisticas inválida', json);
            return;
        }
        const s = json.estadisticas;

        // Tarifas (primer y segundo .tariff-item .tariff-price)
        const tariffPrices = document.querySelectorAll('.tariff-item .tariff-price');
        if (tariffPrices.length > 0 && typeof s.tarifa_horaria_carro !== 'undefined') {
            tariffPrices[0].textContent = formatoMoneda(s.tarifa_horaria_carro, s.moneda) + '/hora';
        }
        if (tariffPrices.length > 1 && typeof s.tarifa_horaria_moto !== 'undefined') {
            tariffPrices[1].textContent = formatoMoneda(s.tarifa_horaria_moto, s.moneda) + '/hora';
        }

        // Estado del parqueadero (status-item .status-value)
        const statusValues = document.querySelectorAll('.status-item .status-value');
        if (statusValues.length >= 3) {
            // Mostrar ocupados/total
            statusValues[0].textContent = `${s.carros_adentro}/${s.total_cupos_carros}`;
            statusValues[1].textContent = `${s.motos_adentro}/${s.total_cupos_motos}`;
            statusValues[2].textContent = (s.cupos_carros_disponibles + s.cupos_motos_disponibles);
        }
    } catch (err) {
        console.error('Error cargando estado del parqueadero:', err);
    }
}

// Helper para formatear moneda
function formatoMoneda(valor, moneda = 'COP') {
    try {
        return new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(valor);
    } catch (e) {
        return valor;
    }
}
