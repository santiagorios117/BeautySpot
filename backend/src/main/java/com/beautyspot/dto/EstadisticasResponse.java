package com.beautyspot.dto;

import com.beautyspot.model.Cita;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Datos del panel de estadisticas del administrador (RF-11).
 *
 * @param totalCitas           numero total de citas registradas
 * @param totalClientes        numero de clientes
 * @param totalServicios       numero de servicios en el catalogo
 * @param citasPorEstado       cantidad de citas por estado (PENDIENTE, CONFIRMADA, ...)
 * @param ingresosRealizados   suma de precios de las citas COMPLETADAS
 * @param ingresosProyectados  suma de precios de las citas PENDIENTES y CONFIRMADAS
 * @param tasaCancelacion      porcentaje de citas canceladas (0 - 100)
 * @param serviciosTop         servicios mas solicitados
 * @param proximasCitas        proximas 5 citas activas
 */
public record EstadisticasResponse(
        long totalCitas,
        long totalClientes,
        long totalServicios,
        Map<String, Long> citasPorEstado,
        BigDecimal ingresosRealizados,
        BigDecimal ingresosProyectados,
        double tasaCancelacion,
        List<ServicioTop> serviciosTop,
        List<Cita> proximasCitas
) {
    public record ServicioTop(String nombre, long cantidad, BigDecimal ingresos) {}
}
