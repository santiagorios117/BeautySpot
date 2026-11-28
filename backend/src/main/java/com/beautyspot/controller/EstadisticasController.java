package com.beautyspot.controller;

import com.beautyspot.dto.EstadisticasResponse;
import com.beautyspot.service.EstadisticasService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** RF-11: panel de estadisticas (solo ADMIN). */
@RestController
@RequestMapping("/api/estadisticas")
@PreAuthorize("hasRole('ADMIN')")
public class EstadisticasController {

    private final EstadisticasService estadisticasService;

    public EstadisticasController(EstadisticasService estadisticasService) {
        this.estadisticasService = estadisticasService;
    }

    @GetMapping
    public EstadisticasResponse obtener() {
        return estadisticasService.calcular();
    }
}
