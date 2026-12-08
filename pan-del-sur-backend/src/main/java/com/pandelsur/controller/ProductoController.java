package com.pandelsur.controller;

import java.net.URI;
import java.util.List;

import com.pandelsur.dto.ProductoRequest;
import com.pandelsur.dto.ProductoResponse;
import com.pandelsur.service.ProductoService;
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
@RequestMapping("/api/v1/productos")
public class ProductoController {

    private final ProductoService productoService;

    public ProductoController(ProductoService productoService) {
        this.productoService = productoService;
    }

    @GetMapping
    public List<ProductoResponse> listar() {
        return productoService.listar();
    }

    @GetMapping("/{id}")
    public ProductoResponse buscar(@PathVariable("id") Long id) {
        return productoService.buscar(id);
    }

    @PostMapping
    public ResponseEntity<ProductoResponse> crear(
            @Valid @RequestBody ProductoRequest solicitud) {
        ProductoResponse producto = productoService.crear(solicitud);
        URI ubicacion = URI.create("/api/v1/productos/" + producto.id());

        return ResponseEntity.created(ubicacion).body(producto);
    }

    @PutMapping("/{id}")
    public ProductoResponse actualizar(
            @PathVariable("id") Long id,
            @Valid @RequestBody ProductoRequest solicitud) {
        return productoService.actualizar(id, solicitud);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable("id") Long id) {
        productoService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}