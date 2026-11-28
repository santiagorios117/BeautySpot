package com.beautyspot.service;

import com.beautyspot.dto.EstadisticasResponse;
import com.beautyspot.model.Cita;
import com.beautyspot.repository.CitaRepository;
import com.beautyspot.repository.ClienteRepository;
import com.beautyspot.repository.ServicioRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;

/** Pruebas del calculo de indicadores del panel (RF-11). */
@ExtendWith(MockitoExtension.class)
class EstadisticasServiceTest {

    @Mock private CitaRepository citaRepository;
    @Mock private ClienteRepository clienteRepository;
    @Mock private ServicioRepository servicioRepository;

    @Test
    @DisplayName("calcula totales, tasa de cancelación e incluye los 4 estados")
    void calculaIndicadores() {
        Clock reloj = Clock.fixed(Instant.parse("2026-12-01T15:00:00Z"), ZoneId.of("America/Bogota"));
        EstadisticasService service =
                new EstadisticasService(citaRepository, clienteRepository, servicioRepository, reloj);

        when(citaRepository.contarPorEstado()).thenReturn(List.of(
                new Object[]{Cita.PENDIENTE, 2L},
                new Object[]{Cita.COMPLETADA, 1L},
                new Object[]{Cita.CANCELADA, 1L}));
        when(citaRepository.sumarIngresos(List.of(Cita.COMPLETADA))).thenReturn(new BigDecimal("80000"));
        when(citaRepository.sumarIngresos(List.of(Cita.PENDIENTE, Cita.CONFIRMADA))).thenReturn(new BigDecimal("130000"));
        when(citaRepository.serviciosMasSolicitados()).thenReturn(List.<Object[]>of(
                new Object[]{"Facial", 2L, new BigDecimal("160000")}));
        when(citaRepository.findTop5ByFechaGreaterThanEqualAndEstadoInOrderByFechaAscHoraAsc(any(), anyList()))
                .thenReturn(List.of());
        when(clienteRepository.count()).thenReturn(3L);
        when(servicioRepository.count()).thenReturn(4L);

        EstadisticasResponse r = service.calcular();

        assertThat(r.totalCitas()).isEqualTo(4);
        assertThat(r.citasPorEstado()).containsEntry(Cita.CONFIRMADA, 0L).hasSize(4);
        assertThat(r.tasaCancelacion()).isEqualTo(25.0);
        assertThat(r.ingresosRealizados()).isEqualByComparingTo("80000");
        assertThat(r.ingresosProyectados()).isEqualByComparingTo("130000");
        assertThat(r.serviciosTop()).hasSize(1);
        assertThat(r.serviciosTop().get(0).nombre()).isEqualTo("Facial");
    }
}
