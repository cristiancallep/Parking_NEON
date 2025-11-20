// Configuración de la API (usar variable global compartida para evitar errores de redeclaración)
window.API_BASE = window.API_BASE || '../backend/api';

// Variables globales (usuarioActual ya está declarada en sesion.js)
let estadisticasActuales = {};

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Dashboard cargado, iniciando...');
    
    // Primero verificar sesión
    const sesionValida = await verificarSesion();
    console.log('Sesión válida:', sesionValida);
    
    if (!sesionValida) {
        console.log('No hay sesión válida, redirigiendo...');
        return; // La función verificarSesion() redirige si no hay sesión
    }
    
    // Si hay sesión, cargar estadísticas
    console.log('Cargando estadísticas...');
    await cargarEstadisticas();
    
    // Actualizar estadísticas cada 30 segundos
    setInterval(cargarEstadisticas, 30000);
    
    // Cargar vehículos activos
    console.log('Cargando vehículos...');
    await cargarVehiculosActivos();
    
    // Actualizar vehículos cada 20 segundos
    setInterval(cargarVehiculosActivos, 20000);
});

// Función para cargar estadísticas
async function cargarEstadisticas() {
    try {
        console.log('Intentando cargar estadísticas desde:', `${window.API_BASE}/estadisticas.php`);
        const stats = await obtenerEstadisticas();
        
        console.log('Estadísticas recibidas:', stats);
        
        if (stats) {
            estadisticasActuales = stats;
            actualizarUI(stats);
        } else {
            console.error('No se recibieron estadísticas');
        }
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

// Función para actualizar la UI con las estadísticas
function actualizarUI(stats) {
    // Actualizar tarjetas de estadísticas
    const statCards = document.querySelectorAll('.stat-card');
    if (statCards.length >= 3) {
        // Tarjeta 1: Cupos disponibles
        const cuposDisponibles = stats.cupos_carros_disponibles + stats.cupos_motos_disponibles;
        statCards[0].querySelector('.stat-number').textContent = cuposDisponibles;
        // Tarjeta 2: Vehículos actuales
        const vehiculosActuales = stats.carros_adentro + stats.motos_adentro;
        statCards[1].querySelector('.stat-number').textContent = vehiculosActuales;
        // Tarjeta 3: Ingresos del día
        statCards[2].querySelector('.stat-number').textContent = formatoMoneda(stats.ingresos_hoy, stats.moneda);
    }

    // Actualizar tarifas y cupos en la barra lateral si existen
    // Tarifas
    const tarifaCarro = document.querySelector('.tariff-item .tariff-price');
    const tarifaMoto = document.querySelectorAll('.tariff-item .tariff-price')[1];
    if (tarifaCarro && typeof stats.tarifa_horaria_carro !== 'undefined') {
        tarifaCarro.textContent = formatoMoneda(stats.tarifa_horaria_carro, stats.moneda) + '/hora';
    }
    if (tarifaMoto && typeof stats.tarifa_horaria_moto !== 'undefined') {
        tarifaMoto.textContent = formatoMoneda(stats.tarifa_horaria_moto, stats.moneda) + '/hora';
    }

    // Cupos en la barra lateral
    const cuposCarros = document.querySelector('.status-item .status-value');
    const cuposMotos = document.querySelectorAll('.status-item .status-value')[1];
    const totalDisponible = document.querySelectorAll('.status-item .status-value')[2];
    if (cuposCarros) {
        // Mostrar ocupados/total (consistente con diseño actual)
        cuposCarros.textContent = `${stats.carros_adentro}/${stats.total_cupos_carros}`;
    }
    if (cuposMotos) {
        cuposMotos.textContent = `${stats.motos_adentro}/${stats.total_cupos_motos}`;
    }
    if (totalDisponible) {
        const total = stats.cupos_carros_disponibles + stats.cupos_motos_disponibles;
        totalDisponible.textContent = total;
    }
}

// Función para cargar vehículos activos
async function cargarVehiculosActivos() {
    try {
        const vehiculos = await obtenerVehiculos('activos');
        
        if (vehiculos && vehiculos.length > 0) {
            actualizarListaVehiculos(vehiculos);
        } else {
            // No hay vehículos activos
            const listContainer = document.querySelector('.vehicles-list');
            if (listContainer) {
                listContainer.innerHTML = '<p style="padding: 20px; text-align: center; color: #999;">No hay vehículos actualmente</p>';
            }
        }
    } catch (error) {
        console.error('Error al cargar vehículos:', error);
    }
}

// Función para actualizar la lista de vehículos en la UI
function actualizarListaVehiculos(vehiculos) {
    const listContainer = document.querySelector('.vehicles-list');
    
    if (!listContainer) return;
    
    // Limpiar contenido actual
    listContainer.innerHTML = '';
    
    // Agregar cada vehículo
    vehiculos.forEach(vehiculo => {
        const vehicleItem = document.createElement('div');
        vehicleItem.className = 'vehicle-item';
        
        // Determinar clase y ruta del SVG para el tipo de vehículo
        const tipoClase = vehiculo.tipo_vehiculo.toLowerCase() === 'carro' ? 'tipo-carro' : 'tipo-moto';
        const tipoIconPath = vehiculo.tipo_vehiculo.toLowerCase() === 'carro' 
            ? '../assets/car-icon.svg'
            : '../assets/motorcycle-icon.svg';
        const tipoTexto = vehiculo.tipo_vehiculo.toLowerCase() === 'carro' ? 'Carro' : 'Moto';
        
        vehicleItem.innerHTML = `
            <div class="vehicle-info">
                <div class="vehicle-plate">${vehiculo.placa}</div>
                <div class="vehicle-details">
                    <span class="vehicle-type ${tipoClase}">
                        <img src="${tipoIconPath}" alt="${tipoTexto}" class="vehicle-icon">
                        ${tipoTexto}
                    </span>
                    ${vehiculo.color_vehiculo ? `<span class="vehicle-color">• ${vehiculo.color_vehiculo}</span>` : ''}
                </div>
                <div class="vehicle-time">
                    <svg class="time-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/>
                    </svg>
                    ${vehiculo.fecha_entrada} 
                    <svg class="time-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>
                    </svg>
                    ${vehiculo.hora_entrada}
                </div>
                ${vehiculo.observaciones ? `
                    <div class="vehicle-obs">
                        <svg class="obs-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
                        </svg>
                        ${vehiculo.observaciones}
                    </div>
                ` : ''}
            </div>
            <button class="btn-ver-salida" onclick="registrarSalida('${vehiculo.placa}')">
                Registrar Salida
            </button>
        `;
        listContainer.appendChild(vehicleItem);
    });
}

// Función para registrar salida de un vehículo
function registrarSalida(placa) {
    // Redirigir a la página de registrar salida con la placa pre-cargada
    window.location.href = `registrar-salida.html?placa=${encodeURIComponent(placa)}`;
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
