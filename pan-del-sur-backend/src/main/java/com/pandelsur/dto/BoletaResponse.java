package com.pandelsur.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BoletaResponse(
        Long id,
        Long clienteId,
        String nombreCliente,
        LocalDateTime fechaEmision,
        BigDecimal total,
        List<DetalleBoletaResponse> detalles
) {
}