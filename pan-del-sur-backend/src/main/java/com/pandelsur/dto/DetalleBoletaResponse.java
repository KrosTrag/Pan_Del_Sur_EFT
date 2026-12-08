package com.pandelsur.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DetalleBoletaResponse(
        Long id,
        Long productoId,
        String codigoProducto,
        String nombreProducto,
        Integer cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal,
        int cantidadDevuelta,
        LocalDateTime fechaDevolucion
) {
}