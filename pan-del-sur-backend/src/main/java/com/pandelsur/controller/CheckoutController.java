package com.pandelsur.controller;

import java.util.List;

import com.pandelsur.dto.BoletaResponse;
import com.pandelsur.dto.DetalleBoletaRequest;
import com.pandelsur.service.BoletaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/boletas/checkout")
public class CheckoutController {

    private final BoletaService boletaService;

    public CheckoutController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @PostMapping
    public ResponseEntity<BoletaResponse> comprar(
            @Valid @RequestBody CheckoutRequest solicitud) {
        BoletaResponse boleta = boletaService.comprar(solicitud.detalles());
        return ResponseEntity.status(HttpStatus.CREATED).body(boleta);
    }

    public record CheckoutRequest(
            @NotEmpty(message = "Agrega al menos un producto al carrito.")
            List<@NotNull(message = "Cada detalle es obligatorio.")
                    @Valid DetalleBoletaRequest> detalles
    ) {
    }
}