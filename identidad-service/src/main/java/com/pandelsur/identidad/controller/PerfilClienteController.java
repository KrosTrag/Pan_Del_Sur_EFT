package com.pandelsur.identidad.controller;

import java.security.Principal;

import com.pandelsur.identidad.exception.ApiException;
import com.pandelsur.identidad.model.Rol;
import com.pandelsur.identidad.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/perfil")
public class PerfilClienteController {

    private final UsuarioRepository usuarioRepository;

    public PerfilClienteController(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public PerfilCliente consultar(Principal principal) {
        var usuario = usuarioRepository.findByCorreoIgnoreCase(principal.getName())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED, "La cuenta de la sesión ya no está disponible."));

        return new PerfilCliente(usuario.getId(), usuario.getNombre(), usuario.getRol());
    }

    public record PerfilCliente(Long id, String nombre, Rol rol) {
    }
}