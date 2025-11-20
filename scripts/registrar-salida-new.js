// Configuración de la API
window.API_BASE = window.API_BASE || '../backend/api';

// Variables globales
let vehiculoActual = null;
let calculoActual = null;

// Elementos del DOM
const searchForm = document.querySelector('.search-form');
const searchInput = document.getElementById('searchPlaca');
const vehicleSection = document.querySelector('.vehicle-section');
const paymentSection = document.querySelector('.payment-section');
const btnProcessPayment = document.querySelector('.btn-process');
const montoRecibidoInput = document.getElementById('montoRecibido');
const cambioValue = document.querySelector('.change-value');

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar sesión
    const sesionValida = await verificarSesion();
    
    if (!sesionValida) {
        return;
    }
    
    // Ocultar secciones hasta que se busque un vehículo
    if (vehicleSection) vehicleSection.style.display = 'none';
    if (paymentSection) paymentSection.style.display = 'none';
    
    // Configurar formulario de búsqueda
    if (searchForm) {
        searchForm.addEventListener('submit', buscarVehiculo);
    }
    
    // Formatear placa a mayúsculas y sin guiones
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.toUpperCase().replace(/-/g, '');
        });
    }
    
    // Configurar método de pago
    const paymentRadios = document.querySelectorAll('input[name="metodoPago"]');
    paymentRadios.forEach(radio => {
        radio.addEventListener('change', cambiarMetodoPago);
    });
    
    // Configurar monto recibido
    if (montoRecibidoInput) {
        montoRecibidoInput.addEventListener('input', calcularCambio);
    }
    
    // Configurar botón de procesar pago
    if (btnProcessPayment) {
        btnProcessPayment.addEventListener('click', mostrarModalConfirmacion);
    }
    
    // Verificar si viene placa por URL (desde dashboard)
    const urlParams = new URLSearchParams(window.location.search);
    const placaParam = urlParams.get('placa');
    if (placaParam && searchInput) {
        searchInput.value = placaParam.toUpperCase().replace(/-/g, '');
        // Buscar automáticamente
        setTimeout(() => {
            buscarVehiculo({ preventDefault: () => {} });
        }, 500);
    }
    
    // Actualizar footer con datos reales
    actualizarFooter();
});

// Función para actualizar footer con datos reales
async function actualizarFooter() {
    // Esperar a que usuarioActual esté disponible
    let intentos = 0;
    while (!window.usuarioActual && intentos < 20) {
        await new Promise(resolve => setTimeout(resolve, 100));
        intentos++;
    }
    
    const ahora = new Date();
    
    // Formatear fecha en español colombiano
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 
                   'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const dia = ahora.getDate();
    const mes = meses[ahora.getMonth()];
    const año = ahora.getFullYear();
    const fechaFormateada = `${dia} de ${mes}, ${año}`;
    
    // Formatear hora
    const horaFormateada = ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    // Actualizar elementos del DOM
    const footerInfo = document.querySelector('.process-info');
    if (footerInfo) {
        const infoRows = footerInfo.querySelectorAll('.info-text strong');
        if (infoRows[0] && window.usuarioActual) {
            const nombreCompleto = `${window.usuarioActual.nombre} ${window.usuarioActual.apellidos}`;
            infoRows[0].textContent = nombreCompleto;
        }
        if (infoRows[1]) infoRows[1].textContent = fechaFormateada;
        if (infoRows[2]) infoRows[2].textContent = horaFormateada;
    }
    
    // Actualizar cada segundo para la hora
    setInterval(() => {
        const ahora = new Date();
        const horaActualizada = ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const infoRows = document.querySelectorAll('.info-text strong');
        if (infoRows[2]) infoRows[2].textContent = horaActualizada;
    }, 1000);
}

// Función para buscar vehículo
async function buscarVehiculo(e) {
    e.preventDefault();
    
    const placa = searchInput.value.trim();
    
    if (!placa) {
        mostrarError('Por favor ingresa una placa');
        return;
    }
    
    // Mostrar loading
    const btnSearch = searchForm.querySelector('.btn-search');
    const originalContent = btnSearch.innerHTML;
    btnSearch.disabled = true;
    btnSearch.innerHTML = '<span>Buscando...</span>';
    
    try {
        const response = await fetch(`${API_BASE}/buscar-vehiculo.php?placa=${encodeURIComponent(placa)}`, {
            method: 'GET',
            credentials: 'include'
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            vehiculoActual = resultado.vehiculo;
            calculoActual = resultado.calculo;
            
            mostrarInformacionVehiculo();
            mostrarCalculoPago();
            
            // Mostrar secciones
            if (vehicleSection) vehicleSection.style.display = 'block';
            if (paymentSection) paymentSection.style.display = 'block';
            
            // Scroll suave
            vehicleSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            mostrarError(resultado.message);
            ocultarSecciones();
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al buscar el vehículo');
        ocultarSecciones();
    } finally {
        btnSearch.disabled = false;
        btnSearch.innerHTML = originalContent;
    }
}

// Función para mostrar información del vehículo
function mostrarInformacionVehiculo() {
    // Actualizar placa
    const placaElements = document.querySelectorAll('.detail-value');
    if (placaElements[0]) {
        placaElements[0].textContent = vehiculoActual.placa;
    }
    
    // Actualizar tipo
    if (placaElements[1]) {
        placaElements[1].textContent = vehiculoActual.tipo_vehiculo.charAt(0).toUpperCase() + vehiculoActual.tipo_vehiculo.slice(1);
    }
    
    // Actualizar icono del vehículo
    const iconContainer = document.querySelector('.vehicle-icon-container');
    if (iconContainer) {
        const iconPath = vehiculoActual.tipo_vehiculo.toLowerCase() === 'carro' 
            ? '../assets/car-icon.svg' 
            : '../assets/motorcycle-icon.svg';
        iconContainer.innerHTML = `<img src="${iconPath}" alt="${vehiculoActual.tipo_vehiculo}" class="vehicle-icon" style="width: 80px; height: 80px;">`;
    }
    
    // Actualizar tiempos
    const timeCards = document.querySelectorAll('.time-card');
    if (timeCards[0]) {
        timeCards[0].querySelector('.time-value').textContent = vehiculoActual.hora_entrada;
    }
    if (timeCards[1]) {
        // Mostrar hora de salida actual (del cálculo)
        const horaSalida = vehiculoActual.hora_salida;
        // Convertir de 24h a formato legible
        const [hora, minuto] = horaSalida.split(':');
        const horaNum = parseInt(hora);
        const periodo = horaNum >= 12 ? 'PM' : 'AM';
        const hora12 = horaNum === 0 ? 12 : (horaNum > 12 ? horaNum - 12 : horaNum);
        timeCards[1].querySelector('.time-value').textContent = `${hora12}:${minuto} ${periodo}`;
    }
    if (timeCards[2]) {
        timeCards[2].querySelector('.time-value').textContent = calculoActual.tiempo_formato;
    }
    
    // Actualizar status
    const statusBadge = document.querySelector('.vehicle-status');
    if (statusBadge) {
        statusBadge.textContent = 'Encontrado';
        statusBadge.classList.add('status-found');
    }
}

// Función para mostrar cálculo de pago
function mostrarCalculoPago() {
    const calcRows = document.querySelectorAll('.calc-row');
    
    // Tiempo estacionado
    if (calcRows[0]) {
        calcRows[0].querySelector('.calc-value').textContent = calculoActual.tiempo_formato;
    }
    
    // Tarifa por hora
    if (calcRows[1]) {
        calcRows[1].querySelector('.calc-value').textContent = formatoMoneda(calculoActual.tarifa_por_hora, calculoActual.moneda);
    }
    
    // Subtotal
    if (calcRows[2]) {
        calcRows[2].querySelector('.calc-value').textContent = formatoMoneda(calculoActual.subtotal, calculoActual.moneda);
    }
    
    // Descuento
    if (calcRows[3]) {
        const descuentoText = calculoActual.descuento > 0 
            ? `-${formatoMoneda(calculoActual.descuento, calculoActual.moneda)}`
            : formatoMoneda(0, calculoActual.moneda);
        calcRows[3].querySelector('.calc-value').textContent = descuentoText;
    }
    
    // Total
    const totalAmount = document.querySelector('.total-amount');
    if (totalAmount) {
        totalAmount.textContent = formatoMoneda(calculoActual.monto_total, calculoActual.moneda);
    }
    
    // Configurar monto recibido (múltiplos de 50)
    if (montoRecibidoInput) {
        montoRecibidoInput.min = calculoActual.monto_total;
        montoRecibidoInput.step = 50;
        montoRecibidoInput.value = calculoActual.monto_total;
        montoRecibidoInput.placeholder = formatoMoneda(calculoActual.monto_total, calculoActual.moneda);
    }
    
    calcularCambio();
}

// Función para cambiar método de pago
function cambiarMetodoPago(e) {
    const cashDetails = document.getElementById('cashDetails');
    if (cashDetails) {
        cashDetails.style.display = e.target.value === 'efectivo' ? 'block' : 'none';
    }
}

// Función para calcular cambio
function calcularCambio() {
    if (!calculoActual || !montoRecibidoInput || !cambioValue) return;
    
    const montoRecibido = parseFloat(montoRecibidoInput.value) || 0;
    const cambio = Math.max(0, montoRecibido - calculoActual.monto_total);
    
    cambioValue.textContent = formatoMoneda(cambio, calculoActual.moneda);
}

// Función para ocultar secciones
function ocultarSecciones() {
    if (vehicleSection) vehicleSection.style.display = 'none';
    if (paymentSection) paymentSection.style.display = 'none';
}

// Función para mostrar modal de confirmación
function mostrarModalConfirmacion() {
    if (!vehiculoActual || !calculoActual) {
        mostrarError('No hay vehículo seleccionado');
        return;
    }
    
    const metodoPago = document.querySelector('input[name="metodoPago"]:checked').value;
    const montoRecibido = parseFloat(montoRecibidoInput?.value) || calculoActual.monto_total;
    const cambio = Math.max(0, montoRecibido - calculoActual.monto_total);
    
    // Llenar modal con datos
    document.getElementById('confirmPlaca').textContent = vehiculoActual.placa;
    document.getElementById('confirmTipo').textContent = vehiculoActual.tipo_vehiculo.charAt(0).toUpperCase() + vehiculoActual.tipo_vehiculo.slice(1);
    document.getElementById('confirmTiempo').textContent = calculoActual.tiempo_formato;
    document.getElementById('confirmTotal').textContent = formatoMoneda(calculoActual.monto_total, calculoActual.moneda);
    document.getElementById('confirmMetodo').textContent = metodoPago.toUpperCase();
    
    // Mostrar detalles de efectivo si aplica
    const cashDetails = document.getElementById('confirmCashDetails');
    if (metodoPago === 'efectivo') {
        document.getElementById('confirmRecibido').textContent = formatoMoneda(montoRecibido, calculoActual.moneda);
        document.getElementById('confirmCambio').textContent = formatoMoneda(cambio, calculoActual.moneda);
        cashDetails.style.display = 'block';
    } else {
        cashDetails.style.display = 'none';
    }
    
    // Mostrar modal
    const modal = document.getElementById('confirmModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Configurar listeners
    document.getElementById('cancelConfirm').onclick = () => {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    };
    
    document.getElementById('confirmProcesar').onclick = () => {
        modal.classList.remove('show');
        document.body.style.overflow = '';
        procesarPago(metodoPago, montoRecibido);
    };
}

// Función para procesar el pago
async function procesarPago(metodoPago, montoRecibido) {
    // Deshabilitar botón
    if (btnProcessPayment) {
        btnProcessPayment.disabled = true;
        btnProcessPayment.querySelector('.btn-text').textContent = 'Procesando...';
    }
    
    try {
        const datos = {
            id_entrada: vehiculoActual.id_entrada,
            metodo_pago: metodoPago,
            monto_recibido: montoRecibido,
            observaciones: ''
        };
        
        const response = await fetch(`${API_BASE}/registrar-salida.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos),
            credentials: 'include'
        });
        
        // Verificar si la respuesta es JSON válida
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const textoRespuesta = await response.text();
            console.error('=== RESPUESTA NO-JSON DEL SERVIDOR ===');
            console.error(textoRespuesta);
            console.error('=== FIN DE RESPUESTA ===');
            mostrarError('Error del servidor. Revisa la consola para más detalles.');
            throw new Error('El servidor no devolvió JSON válido');
        }
        
        const resultado = await response.json();
        
        if (resultado.success) {
            mostrarExito(resultado.pago);
        } else {
            mostrarError(resultado.message);
            // Rehabilitar botón
            if (btnProcessPayment) {
                btnProcessPayment.disabled = false;
                btnProcessPayment.querySelector('.btn-text').textContent = 'Procesar Pago';
            }
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al procesar el pago');
        // Rehabilitar botón
        if (btnProcessPayment) {
            btnProcessPayment.disabled = false;
            btnProcessPayment.querySelector('.btn-text').textContent = 'Procesar Pago';
        }
    }
}

// Función para mostrar éxito
function mostrarExito(pago) {
    // Llenar modal con datos
    document.getElementById('successTicket').textContent = `#${pago.id_pago}`;
    document.getElementById('successPlaca').textContent = pago.placa;
    document.getElementById('successTotal').textContent = formatoMoneda(pago.monto_total, calculoActual.moneda);
    
    // Mostrar modal
    const modal = document.getElementById('successModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Guardar pago para imprimir
    window.pagoActual = pago;
    
    // Configurar listeners
    document.getElementById('printReceipt').onclick = () => {
        imprimirRecibo(pago);
    };
    
    document.getElementById('closeSuccess').onclick = () => {
        modal.classList.remove('show');
        document.body.style.overflow = '';
        window.location.href = 'dashboard.html';
    };
}

// Función para imprimir recibo
function imprimirRecibo(pago) {
    // Crear nombre de archivo con placa y fecha
    const fechaSalida = pago.fecha_salida.replace(/-/g, '');
    const nombreArchivo = `Recibo_${pago.placa}_${fechaSalida}_${pago.id_pago}`;
    
    // Crear iframe oculto para imprimir sin abrir ventana
    let iframe = document.getElementById('printIframe');
    if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'printIframe';
        iframe.style.position = 'absolute';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = 'none';
        document.body.appendChild(iframe);
    }
    
    const contenidoRecibo = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${nombreArchivo}</title>
    <style>
        @media print { @page { size: 80mm 150mm; margin: 0; } }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Courier New', monospace; font-size: 11px; padding: 10mm; width: 80mm; }
        .header { text-align: center; margin-bottom: 5mm; border-bottom: 1px dashed #000; padding-bottom: 3mm; }
        .logo { font-weight: bold; font-size: 14px; margin-bottom: 2mm; }
        .info { margin: 3mm 0; }
        .row { display: flex; justify-content: space-between; margin: 2mm 0; }
        .label { font-weight: bold; }
        .total { font-size: 13px; font-weight: bold; margin-top: 3mm; padding-top: 3mm; border-top: 1px dashed #000; }
        .footer { text-align: center; margin-top: 5mm; padding-top: 3mm; border-top: 1px dashed #000; font-size: 10px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">PARKING NEON™</div>
        <div>RECIBO DE PAGO</div>
        <div>Ticket #${pago.id_pago}</div>
    </div>
    <div class="info">
        <div class="row"><span class="label">Placa:</span><span>${pago.placa}</span></div>
        <div class="row"><span class="label">Tipo:</span><span>${pago.tipo_vehiculo.toUpperCase()}</span></div>
        <div class="row"><span class="label">Entrada:</span><span>${pago.fecha_entrada} ${pago.hora_entrada}</span></div>
        <div class="row"><span class="label">Salida:</span><span>${pago.fecha_salida} ${pago.hora_salida}</span></div>
        <div class="row"><span class="label">Tiempo:</span><span>${pago.horas_estacionado}h</span></div>
        <div class="row"><span class="label">Tarifa/hora:</span><span>${formatoMoneda(pago.tarifa_por_hora, calculoActual.moneda)}</span></div>
        <div class="row"><span class="label">Subtotal:</span><span>${formatoMoneda(pago.subtotal, calculoActual.moneda)}</span></div>
        ${pago.descuento > 0 ? `<div class="row"><span class="label">Descuento:</span><span>-${formatoMoneda(pago.descuento, calculoActual.moneda)}</span></div>` : ''}
    </div>
    <div class="total">
        <div class="row"><span class="label">TOTAL:</span><span>${formatoMoneda(pago.monto_total, calculoActual.moneda)}</span></div>
        <div class="row"><span class="label">Método:</span><span>${pago.metodo_pago.toUpperCase()}</span></div>
        ${pago.metodo_pago === 'efectivo' && pago.monto_recibido > 0 ? `
        <div class="row"><span class="label">Recibido:</span><span>${formatoMoneda(pago.monto_recibido, calculoActual.moneda)}</span></div>
        <div class="row"><span class="label">Cambio:</span><span>${formatoMoneda(pago.cambio, calculoActual.moneda)}</span></div>
        ` : ''}
    </div>
    <div class="footer">
        <div>¡Gracias por su visita!</div>
        <div>${new Date().toLocaleString('es-CO')}</div>
    </div>
</body>
</html>
    `;
    
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(contenidoRecibo);
    doc.close();
    
    // Guardar título original y cambiarlo temporalmente
    const tituloOriginal = document.title;
    document.title = nombreArchivo;
    
    // Esperar a que cargue y luego imprimir
    iframe.contentWindow.focus();
    setTimeout(() => {
        iframe.contentWindow.print();
        // Restaurar título después de un momento
        setTimeout(() => {
            document.title = tituloOriginal;
        }, 500);
    }, 250);
}

// Función para mostrar error
function mostrarError(mensaje) {
    document.getElementById('errorMessage').textContent = mensaje;
    
    const modal = document.getElementById('errorModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    document.getElementById('closeError').onclick = () => {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    };
}

// Función auxiliar para formatear moneda
function formatoMoneda(valor, moneda = 'COP') {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: moneda,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(valor);
}
