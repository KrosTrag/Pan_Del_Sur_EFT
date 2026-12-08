package com.pandelsur.service;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.pandelsur.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class ReporteVentasService {

    private static final String SQL_TOTALES = """
            SELECT
                (
                    SELECT COALESCE(SUM(b.total), 0)
                    FROM boleta b
                    WHERE b.fecha_emision >= :inicio
                      AND b.fecha_emision < :finExclusivo
                ) AS ventas_brutas,
                (
                    SELECT COALESCE(SUM(d.cantidad_devuelta * d.precio_unitario), 0)
                    FROM detalle_boleta d
                    WHERE d.fecha_devolucion >= :inicio
                      AND d.fecha_devolucion < :finExclusivo
                ) AS devoluciones
            """;

    private final JdbcClient jdbc;

    public ReporteVentasService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public ReporteVentas consultar(LocalDate desde, LocalDate hasta) {
        if (hasta.isBefore(desde)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La fecha hasta debe ser igual o posterior a la fecha desde.");
        }

        return jdbc.sql(SQL_TOTALES)
                .param("inicio", desde.atStartOfDay())
                .param("finExclusivo", hasta.plusDays(1).atStartOfDay())
                .query((fila, numeroFila) -> {
                    BigDecimal brutas = fila.getBigDecimal("ventas_brutas");
                    BigDecimal devoluciones = fila.getBigDecimal("devoluciones");

                    return new ReporteVentas(
                            desde, hasta, brutas, devoluciones, brutas.subtract(devoluciones));
                })
                .single();
    }

    public record ReporteVentas(
            LocalDate desde,
            LocalDate hasta,
            BigDecimal ventasBrutas,
            BigDecimal devoluciones,
            BigDecimal ventasNetas
    ) {
    }
}