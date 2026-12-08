package com.pandelsur.controller;

import java.time.LocalDate;

import com.pandelsur.service.ReporteVentasService;
import com.pandelsur.service.ReporteVentasService.ReporteVentas;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reportes/ventas")
public class ReporteVentasController {

    private final ReporteVentasService reporteVentasService;

    public ReporteVentasController(ReporteVentasService reporteVentasService) {
        this.reporteVentasService = reporteVentasService;
    }

    @GetMapping
    public ReporteVentas consultar(
            @RequestParam("desde") @DateTimeFormat(iso = ISO.DATE) LocalDate desde,
            @RequestParam("hasta") @DateTimeFormat(iso = ISO.DATE) LocalDate hasta) {
        return reporteVentasService.consultar(desde, hasta);
    }
}