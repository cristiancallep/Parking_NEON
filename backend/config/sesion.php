<?php
// Este archivo inicia la sesión y debe incluirse en TODAS las páginas que necesiten verificar si el usuario está logged in

// Iniciar sesión
session_start();

// Función para verificar si el usuario está logueado
function verificarSesion() {
    if (!isset($_SESSION['usuario_id'])) {
        // No hay sesión activa
        return false;
    }
    return true;
}

// Función para obtener el ID del usuario de la sesión
function obtenerUsuarioId() {
    return $_SESSION['usuario_id'] ?? null;
}

// Función para obtener los datos del usuario de la sesión
function obtenerUsuario() {
    if (!verificarSesion()) {
        return null;
    }
    
    return [
        'id' => $_SESSION['usuario_id'],
        'nombre' => $_SESSION['usuario_nombre'] ?? '',
        'apellidos' => $_SESSION['usuario_apellidos'] ?? '',
        'email' => $_SESSION['usuario_email'] ?? ''
    ];
}

// Función para cerrar sesión
function cerrarSesion() {
    session_destroy();
    return true;
}
?>
