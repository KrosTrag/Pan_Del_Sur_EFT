package com.pandelsur.controller;

import com.pandelsur.dto.DetalleBoletaResponse;
import com.pandelsur.service.BoletaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/boletas/{boletaId}/devoluciones")
public class DevolucionController {

    private final BoletaService boletaService;

    public DevolucionController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @PostMapping
    public DetalleBoletaResponse devolver(
            @PathVariable("boletaId") Long boletaId,
            @Valid @RequestBody DevolucionRequest solicitud) {
        return boletaService.registrarDevolucion(
                boletaId, solicitud.detalleId(), solicitud.cantidad());
    }

    public record DevolucionRequest(
            @NotNull(message = "El detalle es obligatorio.")
            @Positive(message = "El ID del detalle debe ser mayor que cero.")
            Long detalleId,

            @NotNull(message = "La cantidad a devolver es obligatoria.")
            @Positive(message = "La cantidad a devolver debe ser mayor que cero.")
            Integer cantidad
    ) {
    }
}