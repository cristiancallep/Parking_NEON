// Configuración de la API (usar variable global compartida para evitar errores de redeclaración)
window.API_BASE = window.API_BASE || 'http://localhost/ENTREGA1/backend/api';

// Variables globales
let usuarioActual = null;
let estadisticasActuales = {};

// Verificar sesión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    // Primero verificar sesión
    const sesionValida = await verificarSesion();
    
    if (!sesionValida) {
        return; // La función verificarSesion() redirige si no hay sesión
    }
    
    // Si hay sesión, cargar estadísticas
    await cargarEstadisticas();
    
    // Actualizar estadísticas cada 30 segundos
    setInterval(cargarEstadisticas, 30000);
    
    // Cargar vehículos activos
    await cargarVehiculosActivos();
    
    // Actualizar vehículos cada 20 segundos
    setInterval(cargarVehiculosActivos, 20000);
});

// Función para cargar estadísticas
async function cargarEstadisticas() {
    try {
        console.log('Cargando estadísticas...');
        const stats = await obtenerEstadisticas();
        
        if (stats) {
            estadisticasActuales = stats;
            console.log('Estadísticas recibidas:', stats);
            actualizarUI(stats);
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
        vehicleItem.innerHTML = `
            <div class="vehicle-info">
                <div class="vehicle-plate">Placa: ${vehiculo.placa}</div>
                <div class="vehicle-type">Tipo: ${vehiculo.tipo_vehiculo}</div>
                <div class="vehicle-time">Entrada: ${vehiculo.fecha_entrada} ${vehiculo.hora_entrada}</div>
            </div>
            <button class="btn-ver" onclick="verDetalleVehiculo(${vehiculo.id}, '${vehiculo.placa}')">Ver</button>
        `;
        listContainer.appendChild(vehicleItem);
    });
}

// Función para ver detalle de un vehículo (opcional)
function verDetalleVehiculo(id, placa) {
    alert(`Vehículo: ${placa}\n\nDetalles disponibles en próximas actualizaciones`);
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
