package com.pandelsur.controller;

import java.net.URI;
import java.util.List;

import com.pandelsur.dto.BoletaRequest;
import com.pandelsur.dto.BoletaResponse;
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
@RequestMapping("/api/v1/boletas")
public class BoletaController {

    private final BoletaService boletaService;

    public BoletaController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @GetMapping
    public List<BoletaResponse> listar() {
        return boletaService.listar();
    }

    @GetMapping("/{id}")
    public BoletaResponse buscar(@PathVariable("id") Long id) {
        return boletaService.buscar(id);
    }

    @PostMapping
    public ResponseEntity<BoletaResponse> crear(@Valid @RequestBody BoletaRequest solicitud) {
        BoletaResponse boleta = boletaService.crear(solicitud);
        URI ubicacion = URI.create("/api/v1/boletas/" + boleta.id());

        return ResponseEntity.created(ubicacion).body(boleta);
    }

    @PutMapping("/{id}")
    public BoletaResponse actualizar(@PathVariable("id") Long id,
                                     @Valid @RequestBody BoletaRequest.Actualizacion solicitud) {
        return boletaService.actualizar(id, solicitud);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable("id") Long id) {
        boletaService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}