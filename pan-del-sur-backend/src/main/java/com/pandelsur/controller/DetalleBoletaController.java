package com.pandelsur.controller;

import java.net.URI;
import java.util.List;

import com.pandelsur.dto.DetalleBoletaRequest;
import com.pandelsur.dto.DetalleBoletaResponse;
import com.pandelsur.service.BoletaService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/boletas/{boletaId}/detalles")
public class DetalleBoletaController {

    private final BoletaService boletaService;

    public DetalleBoletaController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @GetMapping
    public List<DetalleBoletaResponse> listar(@PathVariable("boletaId") Long boletaId) {
        return boletaService.listarDetalles(boletaId);
    }

    @GetMapping("/{detalleId}")
    public DetalleBoletaResponse buscar(@PathVariable("boletaId") Long boletaId,
                                       @PathVariable("detalleId") Long detalleId) {
        return boletaService.buscarDetalle(boletaId, detalleId);
    }

    @PostMapping
    public ResponseEntity<DetalleBoletaResponse> crear(
            @PathVariable("boletaId") Long boletaId,
            @Valid @RequestBody DetalleBoletaRequest solicitud) {
        DetalleBoletaResponse detalle = boletaService.agregarDetalle(boletaId, solicitud);
        URI ubicacion = URI.create("/api/v1/boletas/" + boletaId + "/detalles/" + detalle.id());

        return ResponseEntity.created(ubicacion).body(detalle);
    }

    @PutMapping("/{detalleId}")
    public DetalleBoletaResponse actualizar(@PathVariable("boletaId") Long boletaId,
                                            @PathVariable("detalleId") Long detalleId,
                                            @Valid @RequestBody DetalleBoletaRequest solicitud) {
        return boletaService.actualizarDetalle(boletaId, detalleId, solicitud);
    }

    @DeleteMapping("/{detalleId}")
    public ResponseEntity<Void> eliminar(@PathVariable("boletaId") Long boletaId,
                                        @PathVariable("detalleId") Long detalleId) {
        boletaService.eliminarDetalle(boletaId, detalleId);
        return ResponseEntity.noContent().build();
    }
}