package com.pandelsur.service;

import com.pandelsur.exception.ApiException;
import com.pandelsur.model.Rol;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class IdentidadClient {

    private final RestClient clienteHttp;
    private final HttpServletRequest solicitud;

    public IdentidadClient(
            RestClient.Builder builder,
            HttpServletRequest solicitud,
            @Value("${app.identidad.url:http://127.0.0.1:8081}") String urlIdentidad) {
        var fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(2000);
        fabrica.setReadTimeout(3000);

        this.clienteHttp = builder.baseUrl(urlIdentidad)
                .requestFactory(fabrica)
                .build();
        this.solicitud = solicitud;
    }

    public Cliente buscarCliente(Long id) {
        Cliente cliente = consultar("/api/v1/usuarios/{id}", id);

        if (!id.equals(cliente.id())) {
            throw respuestaInvalida();
        }

        return cliente;
    }

    public Cliente obtenerClienteActual() {
        return consultar("/api/v1/perfil");
    }

    private Cliente consultar(String ruta, Object... parametros) {
        String autorizacion = solicitud.getHeader(HttpHeaders.AUTHORIZATION);

        if (autorizacion == null || !autorizacion.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión.");
        }

        Cliente cliente;

        try {
            cliente = clienteHttp.get()
                    .uri(ruta, parametros)
                    .header(HttpHeaders.AUTHORIZATION, autorizacion)
                    .retrieve()
                    .body(Cliente.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Cliente no encontrado.");
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión nuevamente.");
        } catch (HttpClientErrorException.Forbidden ex) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Tu cuenta no tiene permiso para consultar este cliente.");
        } catch (RestClientException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "No se pudo consultar el cliente en Identidad.");
        }

        if (cliente == null || cliente.id() == null || cliente.id() <= 0
                || cliente.nombre() == null || cliente.nombre().isBlank()
                || cliente.rol() == null) {
            throw respuestaInvalida();
        }

        if (cliente.rol() != Rol.CLIENTE) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La boleta debe estar asociada a un usuario con rol CLIENTE.");
        }

        return cliente;
    }

    private ApiException respuestaInvalida() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Identidad devolvió datos incompletos del cliente.");
    }

    public record Cliente(Long id, String nombre, Rol rol) {
    }
}