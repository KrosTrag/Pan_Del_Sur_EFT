package com.pandelsur.identidad.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import com.pandelsur.identidad.dto.AuthResponse;
import com.pandelsur.identidad.dto.LoginRequest;
import com.pandelsur.identidad.dto.UsuarioResponse;
import com.pandelsur.identidad.exception.ApiException;
import com.pandelsur.identidad.model.SesionRenovacion;
import com.pandelsur.identidad.model.Usuario;
import com.pandelsur.identidad.repository.SesionRenovacionRepository;
import com.pandelsur.identidad.repository.UsuarioRepository;
import com.pandelsur.identidad.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Duration VIGENCIA_SESION = Duration.ofDays(7);

    private final UsuarioRepository usuarioRepository;
    private final SesionRenovacionRepository sesionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final SecureRandom aleatorio = new SecureRandom();
    private final String hashDeComparacion;

    public AuthService(UsuarioRepository usuarioRepository,
                       SesionRenovacionRepository sesionRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.usuarioRepository = usuarioRepository;
        this.sesionRepository = sesionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.hashDeComparacion = passwordEncoder.encode(generarCredencial());
    }

    @Transactional
    public ResultadoSesion iniciar(LoginRequest solicitud) {
        if (solicitud.contrasena().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw credencialesInvalidas();
        }

        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(solicitud.correo().strip())
                .orElse(null);
        String hash = usuario == null ? hashDeComparacion : usuario.getContrasenaHash();
        boolean coincide = passwordEncoder.matches(solicitud.contrasena(), hash);

        if (usuario == null || !coincide) {
            throw credencialesInvalidas();
        }

        SesionRenovacion sesion = new SesionRenovacion();
        sesion.setUsuario(usuario);
        sesion.setVenceEn(Instant.now().plus(VIGENCIA_SESION));

        return emitir(sesion);
    }

    @Transactional
    public ResultadoSesion renovar(String credencial) {
        if (credencial == null || credencial.isBlank()) {
            throw sesionInvalida();
        }

        SesionRenovacion sesion = sesionRepository.buscarParaActualizar(calcularHash(credencial))
                .filter(registro -> registro.getVenceEn().isAfter(Instant.now()))
                .orElseThrow(this::sesionInvalida);

        return emitir(sesion);
    }

    @Transactional
    public void cerrar(String credencial) {
        if (credencial != null && !credencial.isBlank()) {
            sesionRepository.buscarParaActualizar(calcularHash(credencial))
                    .ifPresent(sesionRepository::delete);
        }
    }

    private ResultadoSesion emitir(SesionRenovacion sesion) {
        String credencial = generarCredencial();
        sesion.setTokenHash(calcularHash(credencial));
        sesionRepository.save(sesion);

        Usuario usuario = sesion.getUsuario();
        var datosUsuario = new UsuarioResponse(
                usuario.getId(), usuario.getNombre(), usuario.getCorreo(), usuario.getRol());

        String token = jwtUtil.generar(usuario.getId(), usuario.getRol());
        var respuesta = new AuthResponse(token, datosUsuario);
        Duration restante = Duration.between(Instant.now(), sesion.getVenceEn());

        return new ResultadoSesion(respuesta, credencial, restante);
    }

    private String generarCredencial() {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String calcularHash(String credencial) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(credencial.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 no está disponible.", ex);
        }
    }

    private ApiException credencialesInvalidas() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
    }

    private ApiException sesionInvalida() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "La sesión expiró o no es válida.");
    }

    public record ResultadoSesion(
            AuthResponse respuesta,
            String credencial,
            Duration vigencia
    ) {
    }
}