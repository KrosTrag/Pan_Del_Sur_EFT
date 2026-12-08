package com.pandelsur.identidad.controller;

import java.time.Duration;

import com.pandelsur.identidad.dto.AuthResponse;
import com.pandelsur.identidad.dto.LoginRequest;
import com.pandelsur.identidad.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = "/api/v1/auth", headers = "X-PanDelSur-Session=1")
public class AuthController {

    private static final String COOKIE = "pan_del_sur_refresh";

    private final AuthService authService;
    private final boolean cookieSegura;

    public AuthController(AuthService authService,
                          @Value("${app.auth.cookie-secure}") boolean cookieSegura) {
        this.authService = authService;
        this.cookieSegura = cookieSegura;
    }

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AuthResponse> iniciar(@Valid @RequestBody LoginRequest solicitud) {
        return responder(authService.iniciar(solicitud));
    }

    @PostMapping("/renovar")
    public ResponseEntity<AuthResponse> renovar(
            @CookieValue(name = COOKIE, required = false) String credencial) {
        return responder(authService.renovar(credencial));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> cerrar(
            @CookieValue(name = COOKIE, required = false) String credencial) {
        authService.cerrar(credencial);

        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, crearCookie("", Duration.ZERO).toString())
                .cacheControl(CacheControl.noStore())
                .build();
    }

    private ResponseEntity<AuthResponse> responder(AuthService.ResultadoSesion resultado) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE,
                        crearCookie(resultado.credencial(), resultado.vigencia()).toString())
                .cacheControl(CacheControl.noStore())
                .body(resultado.respuesta());
    }

    private ResponseCookie crearCookie(String valor, Duration vigencia) {
        Duration duracion = vigencia.isNegative() ? Duration.ZERO : vigencia;

        return ResponseCookie.from(COOKIE, valor)
                .httpOnly(true)
                .secure(cookieSegura)
                .sameSite("Strict")
                .path("/api/v1/auth")
                .maxAge(duracion)
                .build();
    }
}