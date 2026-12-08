package com.pandelsur.identidad.config;

import java.util.Map;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.parameters.Parameter;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SwaggerConfig {

    private static final String ESQUEMA_JWT = "bearerAuth";
    private static final String CABECERA_SESION = "X-PanDelSur-Session";

    @Bean
    public OpenAPI panDelSurOpenApi() {
        SecurityScheme esquema = new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .description("Pega el token de acceso devuelto por el login.");

        return new OpenAPI()
                .info(new Info()
                        .title("Pan del Sur API")
                        .version("v1")
                        .description("API versionada en /api/v1 para catálogo, usuarios, "
                                + "boletas, detalles y sesiones. "
                                + "El acceso a cada recurso depende del rol del usuario."))
                .components(new Components().addSecuritySchemes(ESQUEMA_JWT, esquema));
    }

    @Bean
    public OpenApiCustomizer documentarRutasPanDelSur() {
        Map<String, String> etiquetas = Map.of(
                "auth", "Autenticación",
                "usuarios", "Usuarios",
                "categorias", "Categorías",
                "productos", "Productos",
                "boletas", "Boletas"
        );

        return api -> api.getPaths().forEach((ruta, item) -> {
            if (!ruta.startsWith("/api/v1/")) {
                return;
            }

            String recurso = ruta.split("/")[3];
            boolean esSesion = recurso.equals("auth");
            String etiqueta = ruta.contains("/detalles")
                    ? "Detalles de boleta"
                    : etiquetas.getOrDefault(recurso, recurso);

            item.readOperationsMap().forEach((metodo, operacion) -> {
                operacion.setTags(java.util.List.of(etiqueta));

                if (esSesion) {
                    documentarCabeceraSesion(operacion);
                    operacion.getResponses().addApiResponse("401", new ApiResponse()
                            .description("Credenciales incorrectas o sesión inválida."));
                } else {
                    operacion.addSecurityItem(new SecurityRequirement().addList(ESQUEMA_JWT));
                    operacion.getResponses().addApiResponse("401", new ApiResponse()
                            .description("Token de acceso ausente, inválido o vencido."));
                    operacion.getResponses().addApiResponse("403", new ApiResponse()
                            .description("El rol del usuario no tiene permiso para esta operación."));
                }

                documentarRespuestaExitosa(ruta, metodo, operacion);
            });
        });
    }

    private void documentarCabeceraSesion(Operation operacion) {
        Parameter cabecera = null;

        if (operacion.getParameters() != null) {
            cabecera = operacion.getParameters().stream()
                    .filter(parametro -> CABECERA_SESION.equalsIgnoreCase(parametro.getName())
                            && "header".equals(parametro.getIn()))
                    .findFirst()
                    .orElse(null);
        }

        if (cabecera == null) {
            cabecera = new Parameter().name(CABECERA_SESION).in("header");
            operacion.addParametersItem(cabecera);
        }

        cabecera.required(true)
                .description("Escribe 1 para ejecutar esta operación de sesión.")
                .schema(new StringSchema())
                .example("1");
    }

    private void documentarRespuestaExitosa(String ruta, PathItem.HttpMethod metodo,
                                             Operation operacion) {
        var respuestas = operacion.getResponses();

        if (metodo == PathItem.HttpMethod.DELETE || ruta.equals("/api/v1/auth/logout")) {
            respuestas.remove("200");
            respuestas.addApiResponse("204", new ApiResponse()
                    .description("Operación exitosa, sin cuerpo de respuesta."));
            return;
        }

        if (metodo == PathItem.HttpMethod.POST && !ruta.startsWith("/api/v1/auth/")) {
            ApiResponse creada = respuestas.get("201");

            if (creada == null) {
                creada = respuestas.get("200");
            }

            respuestas.remove("200");
            respuestas.addApiResponse("201",
                    (creada == null ? new ApiResponse() : creada)
                            .description("Recurso creado correctamente."));
        }
    }
}