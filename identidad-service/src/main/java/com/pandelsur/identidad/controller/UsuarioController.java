package com.pandelsur.identidad.controller;

import java.net.URI;
import java.util.List;

import com.pandelsur.identidad.dto.UsuarioRequest;
import com.pandelsur.identidad.dto.UsuarioResponse;
import com.pandelsur.identidad.service.UsuarioService;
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
@RequestMapping("/api/v1/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscar(@PathVariable("id") Long id) {
        return usuarioService.buscar(id);
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> crear(
            @Valid @RequestBody UsuarioRequest solicitud) {
        UsuarioResponse usuario = usuarioService.crear(solicitud);
        URI ubicacion = URI.create("/api/v1/usuarios/" + usuario.id());

        return ResponseEntity.created(ubicacion).body(usuario);
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(
            @PathVariable("id") Long id,
            @Valid @RequestBody UsuarioRequest solicitud) {
        return usuarioService.actualizar(id, solicitud);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable("id") Long id) {
        usuarioService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}