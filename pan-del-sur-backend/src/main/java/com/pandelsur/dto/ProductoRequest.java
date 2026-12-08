package com.pandelsur.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record ProductoRequest(
        @NotBlank(message = "El código del producto es obligatorio.")
        @Size(max = 20, message = "El código debe tener como máximo 20 caracteres.")
        String codigo,

        @NotBlank(message = "El nombre del producto es obligatorio.")
        @Size(max = 120, message = "El nombre debe tener como máximo 120 caracteres.")
        String nombre,

        @NotNull(message = "La categoría es obligatoria.")
        @Positive(message = "El ID de la categoría debe ser mayor que cero.")
        Long categoriaId,

        @NotNull(message = "El tiempo de producción es obligatorio.")
        @Positive(message = "El tiempo de producción debe ser mayor que cero.")
        Integer tiempoProduccionMinutos,

        @NotNull(message = "El precio es obligatorio.")
        @Positive(message = "El precio debe ser mayor que cero.")
        @Digits(integer = 12, fraction = 0, message = "El precio debe ser un entero de hasta 12 dígitos.")
        BigDecimal precio,

        @NotNull(message = "El stock es obligatorio.")
        @Min(value = 0, message = "El stock debe ser mayor o igual a cero.")
        Integer stock
) {
}