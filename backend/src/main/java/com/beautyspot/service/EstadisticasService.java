package com.beautyspot.service;

import com.beautyspot.dto.EstadisticasResponse;
import com.beautyspot.dto.EstadisticasResponse.ServicioTop;
import com.beautyspot.model.Cita;
import com.beautyspot.repository.CitaRepository;
import com.beautyspot.repository.ClienteRepository;
import com.beautyspot.repository.ServicioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** RF-11: indicadores del negocio para el panel del administrador. */
@Service
public class EstadisticasService {

    private static final List<String> ORDEN_ESTADOS =
            List.of(Cita.PENDIENTE, Cita.CONFIRMADA, Cita.COMPLETADA, Cita.CANCELADA);

    private final CitaRepository citaRepository;
    private final ClienteRepository clienteRepository;
    private final ServicioRepository servicioRepository;
    private final Clock reloj;

    public EstadisticasService(CitaRepository citaRepository,
                               ClienteRepository clienteRepository,
                               ServicioRepository servicioRepository,
                               Clock reloj) {
        this.citaRepository = citaRepository;
        this.clienteRepository = clienteRepository;
        this.servicioRepository = servicioRepository;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public EstadisticasResponse calcular() {
        // Citas por estado, siempre con los 4 estados (aunque tengan 0)
        Map<String, Long> porEstado = new LinkedHashMap<>();
        ORDEN_ESTADOS.forEach(e -> porEstado.put(e, 0L));
        for (Object[] fila : citaRepository.contarPorEstado()) {
            porEstado.put((String) fila[0], ((Number) fila[1]).longValue());
        }
        long total = porEstado.values().stream().mapToLong(Long::longValue).sum();
        double tasaCancelacion = total == 0 ? 0
                : Math.round(porEstado.get(Cita.CANCELADA) * 1000.0 / total) / 10.0;

        BigDecimal realizados = citaRepository.sumarIngresos(List.of(Cita.COMPLETADA));
        BigDecimal proyectados = citaRepository.sumarIngresos(List.of(Cita.PENDIENTE, Cita.CONFIRMADA));

        List<ServicioTop> top = citaRepository.serviciosMasSolicitados().stream()
                .limit(5)
                .map(f -> new ServicioTop((String) f[0], ((Number) f[1]).longValue(), (BigDecimal) f[2]))
                .toList();

        List<Cita> proximas = citaRepository.findTop5ByFechaGreaterThanEqualAndEstadoInOrderByFechaAscHoraAsc(
                LocalDate.now(reloj), List.of(Cita.PENDIENTE, Cita.CONFIRMADA));

        return new EstadisticasResponse(
                total,
                clienteRepository.count(),
                servicioRepository.count(),
                porEstado,
                realizados,
                proyectados,
                tasaCancelacion,
                top,
                proximas);
    }
}
