package com.pandelsur.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoriaRequest(
        @NotBlank(message = "El nombre de la categoría es obligatorio.")
        @Size(max = 80, message = "El nombre de la categoría debe tener como máximo 80 caracteres.")
        String nombre
) {
}