package com.pandelsur.dto;

import java.math.BigDecimal;

public record ProductoResponse(
        Long id,
        String codigo,
        String nombre,
        CategoriaResponse categoria,
        Integer tiempoProduccionMinutos,
        BigDecimal precio,
        Integer stock
) {
}