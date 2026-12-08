package com.pandelsur.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pandelsur.security.JwtAuthenticationFilter;
import com.pandelsur.security.JwtUtil;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                  JwtUtil jwtUtil,
                                                  ObjectMapper objectMapper) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(sesion ->
                        sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint((solicitud, respuesta, ex) ->
                                responderError(objectMapper, respuesta, HttpStatus.UNAUTHORIZED,
                                        "Debes iniciar sesión o renovar el token."))
                        .accessDeniedHandler((solicitud, respuesta, ex) ->
                                responderError(objectMapper, respuesta, HttpStatus.FORBIDDEN,
                                        "No tienes permiso para realizar esta operación.")))
                .authorizeHttpRequests(reglas -> reglas
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs", "/v3/api-docs/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/login",
                                "/api/v1/auth/renovar", "/api/v1/auth/logout").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/boletas/checkout")
                        .hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/productos",
                                "/api/v1/productos/**")
                        .hasAnyRole("ADMINISTRADOR", "VENDEDOR", "CLIENTE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/boletas",
                                "/api/v1/boletas/**")
                        .hasAnyRole("ADMINISTRADOR", "VENDEDOR")
                        .requestMatchers("/api/v1/usuarios", "/api/v1/usuarios/**",
                                "/api/v1/categorias", "/api/v1/categorias/**",
                                "/api/v1/productos", "/api/v1/productos/**",
                                "/api/v1/boletas", "/api/v1/boletas/**")
                        .hasRole("ADMINISTRADOR")
                        .requestMatchers(HttpMethod.GET, "/api/v1/reportes/ventas")
                        .hasRole("ADMINISTRADOR")
                        .anyRequest().denyAll())
                .addFilterBefore(new JwtAuthenticationFilter(jwtUtil),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private void responderError(ObjectMapper mapper, HttpServletResponse respuesta,
                                HttpStatus estado, String mensaje) throws IOException {
        respuesta.setStatus(estado.value());
        respuesta.setContentType(MediaType.APPLICATION_JSON_VALUE);
        respuesta.setCharacterEncoding(StandardCharsets.UTF_8.name());

        mapper.writeValue(respuesta.getOutputStream(),
                Map.of("codigo", estado.value(), "mensaje", mensaje));
    }
}