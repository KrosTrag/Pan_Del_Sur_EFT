package com.pandelsur.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record DetalleBoletaRequest(
        @NotNull(message = "El producto es obligatorio.")
        @Positive(message = "El ID del producto debe ser mayor que cero.")
        Long productoId,

        @NotNull(message = "La cantidad es obligatoria.")
        @Positive(message = "La cantidad debe ser mayor que cero.")
        Integer cantidad
) {
}