package com.pandelsur.identidad.dto;

import com.pandelsur.identidad.model.Rol;

public record UsuarioResponse(
        Long id,
        String nombre,
        String correo,
        Rol rol,
        String run,
        String apellidos,
        String direccion,
        String region,
        String comuna
) {
    public UsuarioResponse(Long id, String nombre, String correo, Rol rol) {
        this(id, nombre, correo, rol, null, null, null, null, null);
    }
}