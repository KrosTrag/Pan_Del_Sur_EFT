package com.pandelsur.identidad.security;

import java.io.IOException;
import java.util.List;

import com.pandelsur.identidad.repository.UsuarioRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UsuarioRepository usuarioRepository;

    public JwtAuthenticationFilter(JwtUtil jwtUtil, UsuarioRepository usuarioRepository) {
        this.jwtUtil = jwtUtil;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest solicitud,
                                    HttpServletResponse respuesta,
                                    FilterChain cadena)
            throws ServletException, IOException {
        String cabecera = solicitud.getHeader(HttpHeaders.AUTHORIZATION);

        if (cabecera != null && cabecera.startsWith("Bearer ")) {
            Long usuarioId = leerUsuarioId(cabecera.substring(7));

            if (usuarioId != null) {
                usuarioRepository.findById(usuarioId).ifPresent(usuario -> {
                    var permiso = new SimpleGrantedAuthority("ROLE_" + usuario.getRol().name());
                    var autenticacion = UsernamePasswordAuthenticationToken.authenticated(
                            usuario.getCorreo(), null, List.of(permiso));

                    var contexto = SecurityContextHolder.createEmptyContext();
                    contexto.setAuthentication(autenticacion);
                    SecurityContextHolder.setContext(contexto);
                });
            }
        }

        cadena.doFilter(solicitud, respuesta);
    }

    private Long leerUsuarioId(String token) {
        try {
            return jwtUtil.obtenerUsuarioId(token);
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }
}