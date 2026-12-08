package com.pandelsur.identidad.service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

import com.pandelsur.identidad.dto.UsuarioRequest;
import com.pandelsur.identidad.dto.UsuarioResponse;
import com.pandelsur.identidad.exception.ApiException;
import com.pandelsur.identidad.model.Usuario;
import com.pandelsur.identidad.repository.UsuarioRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository,
                          PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UsuarioResponse> listar() {
        return usuarioRepository.findAll(Sort.by("nombre").and(Sort.by("id"))).stream()
                .map(this::convertir)
                .toList();
    }

    public UsuarioResponse buscar(Long id) {
        return convertir(buscarEntidad(id));
    }

    @Transactional
    public UsuarioResponse crear(UsuarioRequest solicitud) {
        String correo = normalizarCorreo(solicitud.correo());

        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo.");
        }

        Usuario usuario = new Usuario();
        aplicarDatos(usuario, solicitud, correo);
        usuario.setContrasenaHash(generarHash(solicitud.contrasena()));

        return convertir(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioRequest solicitud) {
        Usuario usuario = buscarEntidad(id);
        String correo = normalizarCorreo(solicitud.correo());

        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo.");
        }

        aplicarDatos(usuario, solicitud, correo);

        if (solicitud.contrasena() != null) {
            usuario.setContrasenaHash(generarHash(solicitud.contrasena()));
        }

        return convertir(usuarioRepository.save(usuario));
    }

    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = buscarEntidad(id);

        try {
            usuarioRepository.delete(usuario);
            usuarioRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "No se puede eliminar un usuario asociado a una boleta.");
        }
    }

    private Usuario buscarEntidad(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Usuario no encontrado."));
    }

    private void aplicarDatos(Usuario usuario, UsuarioRequest solicitud, String correo) {
        usuario.setNombre(solicitud.nombre().strip());
        usuario.actualizarPerfil(
                solicitud.run().toUpperCase(Locale.ROOT),
                solicitud.apellidos().strip(),
                solicitud.direccion().strip(),
                solicitud.region().strip(),
                solicitud.comuna().strip());
        usuario.setCorreo(correo);
        usuario.setRol(solicitud.rol());
    }

    private String normalizarCorreo(String correo) {
        return correo.strip().toLowerCase(Locale.ROOT);
    }

    private String generarHash(String contrasena) {
        if (contrasena == null || contrasena.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña es obligatoria.");
        }

        if (contrasena.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La contraseña debe tener al menos 8 caracteres.");
        }

        if (contrasena.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La contraseña supera el máximo de 72 bytes.");
        }

        return passwordEncoder.encode(contrasena);
    }

    private UsuarioResponse convertir(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getCorreo(),
                usuario.getRol(),
                usuario.getRun(),
                usuario.getApellidos(),
                usuario.getDireccion(),
                usuario.getRegion(),
                usuario.getComuna()
        );
    }
}