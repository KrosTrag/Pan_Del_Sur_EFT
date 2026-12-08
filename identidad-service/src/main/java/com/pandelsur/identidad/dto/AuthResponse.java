package com.pandelsur.identidad.dto;

public record AuthResponse(
        String token,
        UsuarioResponse usuario
) {
}