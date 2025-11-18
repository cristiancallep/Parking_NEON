// Elementos del DOM
console.log('Login.js cargado correctamente');

const form = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const togglePasswordBtn = document.getElementById('togglePassword');
const rememberCheckbox = document.getElementById('remember');

console.log('Formulario encontrado:', form);

// Prevenir cualquier submit automático
if (form) {
    form.onsubmit = function(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    };
}

// Toggle mostrar/ocultar contraseña (guarded, con manejo de <img> y fallback)
if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;

        const imgIcon = togglePasswordBtn.querySelector('img');
        if (imgIcon) {
            imgIcon.src = type === 'password' ? '../assets/eye-icon.svg' : '../assets/eye-closed.svg';
            imgIcon.alt = type === 'password' ? 'Ver contraseña' : 'Ocultar contraseña';
        } else {
            // fallback emoji
            togglePasswordBtn.textContent = type === 'password' ? '👁️' : '🙈';
        }
    });
}

// Funciones de validación
function showError(input, message) {
    const errorElement = document.getElementById(`${input.id}-error`);
    errorElement.textContent = message;
    errorElement.classList.add('show');
    input.classList.add('error');
    input.classList.remove('valid');
}

function clearError(input) {
    const errorElement = document.getElementById(`${input.id}-error`);
    errorElement.textContent = '';
    errorElement.classList.remove('show');
    input.classList.remove('error');
    if (input.value.trim() !== '') {
        input.classList.add('valid');
    }
}

function validateEmail() {
    const email = emailInput.value.trim();
    
    if (email === '') {
        showError(emailInput, 'El correo electrónico es obligatorio');
        return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showError(emailInput, 'Ingresa un correo electrónico válido');
        return false;
    }
    
    clearError(emailInput);
    return true;
}

function validatePassword() {
    const password = passwordInput.value;
    
    if (password === '') {
        showError(passwordInput, 'La contraseña es obligatoria');
        return false;
    }
    
    if (password.length < 5) {
        showError(passwordInput, 'La contraseña es incorrecta');
        return false;
    }
    
    clearError(passwordInput);
    return true;
}

// Validación en tiempo real (blur events)
emailInput.addEventListener('blur', validateEmail);
passwordInput.addEventListener('blur', validatePassword);

// Limpiar errores al escribir
emailInput.addEventListener('input', () => {
    if (emailInput.classList.contains('error')) {
        clearError(emailInput);
    }
});

passwordInput.addEventListener('input', () => {
    if (passwordInput.classList.contains('error')) {
        clearError(passwordInput);
    }
});

// Formatear email automáticamente
emailInput.addEventListener('input', () => {
    emailInput.value = emailInput.value.toLowerCase().trim();
});

// Prevenir espacios en el email
emailInput.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
        e.preventDefault();
    }
});

// Manejo del envío del formulario - REMOVER el listener anterior si existe
form.removeEventListener('submit', handleSubmit);

function handleSubmit(e) {
    console.log('Submit event triggered');
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    
    // Ejecutar todas las validaciones
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();
    
    console.log('Validaciones:', { isEmailValid, isPasswordValid });
    
    // Si todas las validaciones pasan
    if (isEmailValid && isPasswordValid) {
        // Recopilar datos del formulario
        const formData = {
                email: emailInput.value.trim(),
                password: passwordInput.value,
                remember: rememberCheckbox ? rememberCheckbox.checked : false
            };
        
        console.log('Formulario válido. Datos:', formData);
        
        // Aquí harías la petición al servidor
        loginUser(formData);
    } else {
        console.log('Formulario inválido');
        // Scroll al primer error
        const firstError = form.querySelector('.error');
        if (firstError) {
            firstError.focus();
        }
    }
    
    return false;
}

form.addEventListener('submit', handleSubmit);

// Función simulada de login
function loginUser(data) {
    const submitBtn = form.querySelector('.btn-submit');
    
    // Deshabilitar botón y mostrar estado de carga
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Iniciando sesión...</span>';
    
    // URL del backend PHP (ruta relativa, funciona en cualquier servidor)
    const apiUrl = '../backend/api/login.php';
    
    // Preparar los datos
    const datosParaEnviar = {
        email: data.email,
        contrasena: data.password
    };
    
    // Enviar la solicitud al servidor
    fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(datosParaEnviar),
        credentials: 'include' // Importante para que se envíen las cookies de sesión
    })
    .then(response => {
        console.log('Response status:', response.status);
        return response.json();
    })
    .then(resultado => {
        console.log('Resultado del servidor:', resultado);
        if (resultado.success) {
            // Login exitoso - la sesión está guardada en el servidor
            console.log('Login exitoso:', resultado);
            
            // Guardar o limpiar "recordarme" si está activado
            if (data.remember) {
                localStorage.setItem('rememberUser', data.email);
            } else {
                localStorage.removeItem('rememberUser');
            }
            
            // Redirigir al dashboard INMEDIATAMENTE
            console.log('Redirigiendo a dashboard...');
            console.log('URL actual:', window.location.href);
            console.log('Nueva URL:', window.location.href.replace('login.html', 'dashboard.html'));
            
            // Usar una redirección absoluta
            const newUrl = window.location.href.replace('login.html', 'dashboard.html');
            console.log('Ejecutando redirección a:', newUrl);
            window.location.href = newUrl;
        } else {
            // Error en el login
            showError(emailInput, resultado.message || 'Error al iniciar sesión');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Iniciar Sesión</span>';
        }
    })
    .catch(error => {
        // Error de conexión
        console.error('Error:', error);
        showError(emailInput, 'Error de conexión. Verifica que el backend esté activo.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Iniciar Sesión</span>';
    })
    .finally(() => {
        // Asegurarse de que el botón no quede bloqueado
        if (submitBtn.disabled && submitBtn.innerHTML.includes('Iniciando')) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Iniciar Sesión</span>';
        }
    });
}

// Cargar email guardado si existe
window.addEventListener('DOMContentLoaded', () => {
    const savedEmail = localStorage.getItem('rememberUser');
    if (savedEmail) {
        emailInput.value = savedEmail;
        if (rememberCheckbox) rememberCheckbox.checked = true;
    }
});

// Manejo de tecla Enter - este listener es redundante, los formularios ya manejan Enter
// form.addEventListener('keypress', (e) => {
//     if (e.key === 'Enter') {
//         e.preventDefault();
//         form.dispatchEvent(new Event('submit'));
//     }
// });