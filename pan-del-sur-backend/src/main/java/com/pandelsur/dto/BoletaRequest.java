package com.pandelsur.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BoletaRequest(
        @NotNull(message = "El cliente es obligatorio.")
        @Positive(message = "El ID del cliente debe ser mayor que cero.")
        Long clienteId,

        @NotEmpty(message = "La boleta debe tener al menos un detalle.")
        List<@NotNull(message = "Cada detalle debe contener un producto y una cantidad.")
                @Valid DetalleBoletaRequest> detalles
) {
    public record Actualizacion(
            @NotNull(message = "El cliente es obligatorio.")
            @Positive(message = "El ID del cliente debe ser mayor que cero.")
            Long clienteId
    ) {
    }
}