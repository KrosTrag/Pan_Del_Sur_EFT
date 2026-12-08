package com.pandelsur.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import com.pandelsur.model.Rol;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtUtil {

    private static final String EMISOR = "pan-del-sur";
    private static final Duration VIGENCIA = Duration.ofMinutes(15);

    private final SecretKey clave;

    public JwtUtil(@Value("${app.jwt.secret}") String secretoBase64) {
        this.clave = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secretoBase64));
    }

    public String generar(Long usuarioId, Rol rol) {
        Instant ahora = Instant.now();

        return Jwts.builder()
                .issuer(EMISOR)
                .subject(usuarioId.toString())
                .claim("rol", rol.name())
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plus(VIGENCIA)))
                .signWith(clave, Jwts.SIG.HS256)
                .compact();
    }

    public UsuarioAutenticado verificar(String token) {
        Claims datos = Jwts.parser()
                .verifyWith(clave)
                .requireIssuer(EMISOR)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        Long usuarioId = Long.valueOf(datos.getSubject());
        String nombreRol = datos.get("rol", String.class);

        if (usuarioId <= 0 || nombreRol == null || datos.getExpiration() == null) {
            throw new IllegalArgumentException("El token no contiene los datos requeridos.");
        }

        return new UsuarioAutenticado(usuarioId, Rol.valueOf(nombreRol));
    }

    public record UsuarioAutenticado(Long usuarioId, Rol rol) {
    }
}