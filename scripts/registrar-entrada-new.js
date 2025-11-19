// Configuración de API
window.API_BASE = window.API_BASE || '../backend/api';

// Elementos del formulario (se inicializarán en DOMContentLoaded)
let form, placaInput, colorInput, observacionesInput, tipoVehiculoInputs, btnRegister;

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
    
    // Inicializar elementos del formulario
    form = document.getElementById('entradaForm');
    placaInput = document.getElementById('placa');
    colorInput = document.getElementById('color');
    observacionesInput = document.getElementById('observaciones');
    tipoVehiculoInputs = document.querySelectorAll('input[name="tipoVehiculo"]');
    btnRegister = document.querySelector('.btn-register');
    
    console.log('Elementos encontrados:', {
        form: !!form,
        placaInput: !!placaInput,
        colorInput: !!colorInput,
        btnRegister: !!btnRegister
    });
    
    // Conectar botón de registro
    if (btnRegister) {
        btnRegister.addEventListener('click', (e) => {
            console.log('Botón de registro presionado');
            e.preventDefault();
            e.stopPropagation();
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
            e.stopPropagation();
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
        
        // Personalizar mensaje de validación
        placaInput.addEventListener('invalid', (e) => {
            e.preventDefault();
            if (placaInput.validity.valueMissing) {
                placaInput.setCustomValidity('Por favor ingresa la placa del vehículo');
            } else if (placaInput.validity.patternMismatch) {
                placaInput.setCustomValidity('Formato inválido. Carros: ABC123 | Motos: ABC12A');
            }
        });
        
        placaInput.addEventListener('input', () => {
            placaInput.setCustomValidity('');
        });
    }
    
    // Actualizar fecha y hora actual en tiempo real
    actualizarFechaHora();
    setInterval(actualizarFechaHora, 1000); // Actualizar cada segundo
    
    // Mostrar nombre del operador
    actualizarInfoOperador();
    
    // Cargar tarifas y estado inicial del parqueadero
    cargarEstadoParqueadero();
});

// Función para actualizar fecha y hora
function actualizarFechaHora() {
    const ahora = new Date();
    
    // Actualizar fecha
    const opciones = { day: 'numeric', month: 'long', year: 'numeric' };
    const fechaFormateada = ahora.toLocaleDateString('es-CO', opciones);
    const elemFecha = document.querySelector('.entry-info .info-item:nth-child(1) .info-value');
    if (elemFecha) {
        elemFecha.textContent = fechaFormateada;
    }
    
    // Actualizar hora
    const horaFormateada = ahora.toLocaleTimeString('es-CO', { hour12: false });
    const elemHora = document.querySelector('.entry-info .info-item:nth-child(2) .info-value');
    if (elemHora) {
        elemHora.textContent = horaFormateada;
    }
}

// Función para actualizar información del operador
function actualizarInfoOperador() {
    if (usuarioActual) {
        const elemOperador = document.querySelector('.entry-info .info-item:nth-child(3) .info-value');
        if (elemOperador) {
            elemOperador.textContent = `${usuarioActual.nombre} ${usuarioActual.apellidos}`;
        }
    }
}

// Función para registrar entrada de vehículo
async function registrarEntrada() {
    console.log('Iniciando registro de entrada...');
    
    // Validar que hay un formulario
    if (!form) {
        mostrarError('No se encontró el formulario');
        return;
    }
    
    // Validar tipo de vehículo
    const tipoVehiculoSeleccionado = Array.from(tipoVehiculoInputs).find(input => input.checked);
    if (!tipoVehiculoSeleccionado) {
        mostrarError('Por favor selecciona un tipo de vehículo (Carro o Moto)');
        return;
    }
    
    // Validar placa
    const placa = placaInput.value.trim().toUpperCase();
    if (!placa) {
        mostrarError('Por favor ingresa la placa del vehículo');
        placaInput.focus();
        return;
    }
    
    // Validar formato de placa según tipo de vehículo
    // Carros: 3 letras + 3 números (ABC123)
    // Motos: 3 letras + 2 números + 1 letra (CRI73G)
    const regexCarro = /^[A-Z]{3}[0-9]{3}$/;
    const regexMoto = /^[A-Z]{3}[0-9]{2}[A-Z]$/;
    
    if (!regexCarro.test(placa) && !regexMoto.test(placa)) {
        mostrarError('Formato de placa inválido.\n\nCarros: ABC123 (3 letras + 3 números)\nMotos: ABC12A (3 letras + 2 números + 1 letra)');
        placaInput.focus();
        return;
    }
    
    // Validar color
    const color = colorInput.value.trim();
    if (!color) {
        mostrarError('Por favor selecciona un color');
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
    
    // Mostrar modal de confirmación
    mostrarModalConfirmacion(datos);
}

// Mostrar modal de confirmación
function mostrarModalConfirmacion(datos) {
    console.log('Mostrando modal de confirmación con datos:', datos);
    const modal = document.getElementById('confirmModal');
    console.log('Modal encontrado:', !!modal);
    
    if (!modal) {
        console.error('Modal de confirmación no encontrado');
        return;
    }
    
    // Actualizar datos en el modal
    const detalles = modal.querySelectorAll('.detail-value');
    console.log('Detalles encontrados:', detalles.length);
    if (detalles.length >= 4) {
        // Actualizar tipo de vehículo
        detalles[0].innerHTML = `
            ${datos.tipo_vehiculo === 'carro' ? 
                '<svg class="modal-icon" viewBox="0 0 485.209 485.208" fill="currentColor"><g><path d="M13.125,252.186c-21.101,21.107-10.299,0-10.794,37.289c-0.425,32.348,19.43,32.945,24.714,32.536c-1.036-3.971-1.649-8.119-1.649-12.411c0-27.113,22.059-49.179,49.175-49.179c27.112,0,49.173,22.065,49.173,49.179c0,4.316-0.609,8.488-1.663,12.476c73.386,0.052,175.445-0.141,251.794-1.307c-0.838-3.595-1.326-7.321-1.326-11.169c0-27.113,22.057-49.179,49.171-49.179c27.118,0,49.18,22.065,49.18,49.179c0,2.737-0.285,5.398-0.714,8.02c5.458-0.489,8.788-1.034,9.546-1.64c9.814-7.851,5.887-56.917-7.366-67.212c-13.248-10.299-5.891-15.701-6.371-34.839c-0.269-10.315-8.784-24.988-16.591-36.377c6.211-1.805,12.291-3.903,18.102-6.889c0.733-0.375,1.187-0.886,1.699-1.365l0,0c2.408-2.238,2.641-5.328,1.41-8.022c-0.028-0.11-0.084-0.21-0.128-0.323c-0.137-0.279-0.261-0.555-0.437-0.824c-1.135-2.36-3.242-4.294-6.517-4.592c-9.445-0.848-18.751-1.176-27.844-4.136c-1.046-0.336-1.987-0.378-2.893-0.329l-0.161-0.449c0,0-71.144-18.152-160.93-16.188c-89.799,1.961-92.247,55.926-169.771,61.328C24.414,201.164,13.125,252.186,13.125,252.186z"/><path d="M74.57,268.264c-22.822,0-41.324,18.506-41.324,41.328c0,4.309,0.848,8.38,2.074,12.291c5.258,16.779,20.736,29.034,39.259,29.034c18.45,0,33.889-12.167,39.203-28.857c1.264-3.956,2.128-8.096,2.128-12.468C115.901,286.77,97.399,268.264,74.57,268.264z"/><path d="M421.728,268.264c-22.813,0-41.32,18.506-41.32,41.328c0,3.855,0.697,7.506,1.679,11.049c4.854,17.424,20.667,30.28,39.642,30.28c19.865,0,36.432-14.026,40.403-32.705c0.589-2.781,0.926-5.654,0.926-8.616C463.057,286.77,444.55,268.264,421.728,268.264z"/></g></svg>' : 
                '<svg class="modal-icon" viewBox="0 0 467.168 467.168" fill="currentColor"><g><path d="M76.849,210.531C34.406,210.531,0,244.937,0,287.388c0,42.438,34.406,76.847,76.849,76.847c30.989,0,57.635-18.387,69.789-44.819l18.258,14.078c0,0,134.168,0.958,141.538-3.206c0,0-16.65-45.469,4.484-64.688c2.225-2.024,5.021-4.332,8.096-6.777c-3.543,8.829-5.534,18.45-5.534,28.558c0,42.446,34.403,76.846,76.846,76.846c42.443,0,76.843-34.415,76.843-76.846c0-42.451-34.408-76.849-76.843-76.849c-0.697,0-1.362,0.088-2.056,0.102c5.551-3.603,9.093-5.865,9.093-5.865l-5.763-5.127c0,0,16.651-3.837,12.816-12.167c-3.848-8.33-44.19-58.28-44.19-58.28s7.146-15.373-7.634-26.261l-7.098,15.371c0,0-18.093-12.489-25.295-10.084c-7.205,2.398-18.005,3.603-21.379,8.884l-3.358,3.124c0,0-0.95,5.528,4.561,13.693c0,0,55.482,17.05,58.119,29.537c0,0,3.848,7.933-12.728,9.844l-3.354,4.328l-8.896,0.479l-16.082-36.748c0,0-15.381,4.082-23.299,10.323l1.201,6.24c0,0-64.599-43.943-125.362,21.137c0,0-44.909,12.966-76.37-26.897c0,0-0.479-12.968-76.367-10.565l5.286,5.524c0,0-5.286,0.479-7.444,3.841c-2.158,3.358,1.2,6.961,18.494,6.961c0,0,39.153,44.668,69.17,42.032l42.743,20.656l18.975,32.42c0,0,0.034,2.785,0.23,7.045c-4.404,0.938-9.341,1.979-14.579,3.09C139.605,232.602,110.832,210.531,76.849,210.531z"/></g></svg>'}
            ${datos.tipo_vehiculo === 'carro' ? 'Carro' : 'Moto'}
        `;
        detalles[1].textContent = datos.placa;
        detalles[2].textContent = datos.color_vehiculo;
        
        // Actualizar fecha/hora
        const ahora = new Date();
        const fechaHora = ahora.toLocaleString('es-CO', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        detalles[3].textContent = fechaHora;
    }
    
    // Mostrar modal con animación
    modal.classList.add('show');
    
    console.log('Modal mostrado');
    
    // Configurar botones del modal
    const btnCancel = modal.querySelector('.btn-cancel');
    const btnConfirm = modal.querySelector('.btn-confirm');
    
    console.log('Botones encontrados:', { cancel: !!btnCancel, confirm: !!btnConfirm });
    
    btnCancel.onclick = () => {
        console.log('Cancelando modal');
        modal.classList.remove('show');
    };
    
    btnConfirm.onclick = () => {
        console.log('Confirmando registro');
        modal.classList.remove('show');
        enviarRegistro(datos);
    };
}

// Enviar registro al backend
async function enviarRegistro(datos) {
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
            mostrarModalExito(resultado);
            form.reset();
            
            // Limpiar selecciones
            tipoVehiculoInputs.forEach(input => input.checked = false);
            document.getElementById('carro').checked = true;
            
            // Refrescar estado/tarifas en la vista
            cargarEstadoParqueadero();
        } else {
            // Error en el registro
            mostrarError(resultado.message || 'Error desconocido');
            console.error('Error en respuesta:', resultado);
            
            if (btnRegister) {
                btnRegister.disabled = false;
                btnRegister.innerHTML = '<span class="btn-text">Registrar Entrada</span><span class="btn-icon">✓</span>';
            }
        }
    } catch (error) {
        console.error('Error en fetch:', error);
        mostrarError('Error de conexión: ' + error.message + '\n\nVerifica que el backend esté activo.');
        
        if (btnRegister) {
            btnRegister.disabled = false;
            btnRegister.innerHTML = '<span class="btn-text">Registrar Entrada</span><span class="btn-icon">✓</span>';
        }
    }
}

// Mostrar modal de éxito
function mostrarModalExito(resultado) {
    console.log('Mostrando modal de éxito');
    const modal = document.getElementById('successModal');
    if (!modal) {
        console.error('Modal de éxito no encontrado');
        return;
    }
    
    // Generar número de ticket
    const ticketId = 'TK' + new Date().getFullYear() + 
                     String(new Date().getMonth() + 1).padStart(2, '0') + 
                     String(new Date().getDate()).padStart(2, '0') + 
                     String(resultado.id_entrada).padStart(5, '0');
    
    // Actualizar textos
    const ticketInfo = modal.querySelector('.ticket-info');
    if (ticketInfo) {
        ticketInfo.innerHTML = `
            <p><strong>Ticket #:</strong> ${ticketId}</p>
            <p><strong>Placa:</strong> ${resultado.placa}</p>
            <p><strong>Tipo:</strong> ${resultado.tipo_vehiculo}</p>
            <p><strong>Hora de entrada:</strong> ${resultado.fecha_entrada} - ${resultado.hora_entrada}</p>
        `;
    }
    
    // Mostrar modal con animación
    modal.classList.add('show');
    
    // Configurar botones
    const btnPrint = modal.querySelector('.btn-print');
    const btnNew = modal.querySelector('.btn-confirm');
    
    if (btnPrint) {
        btnPrint.onclick = () => {
            // Cambiar el título del documento para la impresión
            const tituloOriginal = document.title;
            const ahora = new Date();
            const fecha = ahora.toLocaleDateString('es-CO').replace(/\//g, '-');
            const hora = ahora.toLocaleTimeString('es-CO', { hour12: false }).replace(/:/g, '-');
            
            document.title = `${resultado.placa}_${fecha}_${hora}`;
            
            // Imprimir
            window.print();
            
            // Restaurar el título original después de imprimir
            setTimeout(() => {
                document.title = tituloOriginal;
            }, 1000);
        };
    }
    
    if (btnNew) {
        btnNew.onclick = () => {
            modal.classList.remove('show');
            
            if (btnRegister) {
                btnRegister.disabled = false;
                btnRegister.innerHTML = '<span class="btn-text">Registrar Entrada</span><span class="btn-icon">✓</span>';
            }
        };
    }
}

// Función auxiliar para mostrar errores
function mostrarError(mensaje) {
    console.log('=== MOSTRANDO ERROR ===');
    console.log('Mensaje:', mensaje);
    
    const modal = document.getElementById('errorModal');
    console.log('Modal encontrado:', !!modal);
    
    if (!modal) {
        console.error('Modal de error no encontrado en el DOM');
        // Fallback: mostrar alert si el modal no existe
        alert('Error: ' + mensaje);
        return;
    }
    
    // Actualizar mensaje de error
    const errorMessage = modal.querySelector('.error-message');
    console.log('Error message element:', !!errorMessage);
    
    if (errorMessage) {
        errorMessage.textContent = mensaje;
        console.log('Mensaje actualizado a:', errorMessage.textContent);
    }
    
    // Mostrar modal con animación
    console.log('Mostrando modal...');
    modal.classList.add('show');
    console.log('Modal classList:', modal.classList);
    
    // Configurar botón
    const btnConfirm = modal.querySelector('.btn-confirm');
    console.log('Botón confirmar encontrado:', !!btnConfirm);
    
    if (btnConfirm) {
        btnConfirm.onclick = () => {
            console.log('Cerrando modal de error');
            modal.classList.remove('show');
        };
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

        // Actualizar tarifas en el selector de vehículos
        const vehiclePrices = document.querySelectorAll('.vehicle-option .vehicle-price');
        if (vehiclePrices.length > 0 && typeof s.tarifa_horaria_carro !== 'undefined') {
            vehiclePrices[0].textContent = formatoMoneda(s.tarifa_horaria_carro, s.moneda) + '/hora';
        }
        if (vehiclePrices.length > 1 && typeof s.tarifa_horaria_moto !== 'undefined') {
            vehiclePrices[1].textContent = formatoMoneda(s.tarifa_horaria_moto, s.moneda) + '/hora';
        }

        // Tarifas en la sidebar (segundo .tariff-item .tariff-price)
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
            // Mostrar disponibles/total
            statusValues[0].textContent = `${s.cupos_carros_disponibles}/${s.total_cupos_carros}`;
            statusValues[1].textContent = `${s.cupos_motos_disponibles}/${s.total_cupos_motos}`;
            statusValues[2].textContent = (s.cupos_carros_disponibles + s.cupos_motos_disponibles);
            
            // Agregar clase de alerta si quedan pocos cupos
            const totalDisponible = s.cupos_carros_disponibles + s.cupos_motos_disponibles;
            if (totalDisponible < 10) {
                statusValues[2].classList.add('low-capacity');
            } else {
                statusValues[2].classList.remove('low-capacity');
            }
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
