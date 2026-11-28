package com.beautyspot.service;

import com.beautyspot.exception.AccesoDenegadoException;
import com.beautyspot.exception.ReglaNegocioException;
import com.beautyspot.model.Cita;
import com.beautyspot.model.Cliente;
import com.beautyspot.model.Servicio;
import com.beautyspot.model.Usuario;
import com.beautyspot.repository.CitaRepository;
import com.beautyspot.repository.ClienteRepository;
import com.beautyspot.repository.ServicioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Pruebas unitarias de las reglas de negocio de las citas (RF-10).
 * Los repositorios se simulan con Mockito y el reloj se fija en
 * el 1 de diciembre de 2026 a las 10:00 (hora de Colombia).
 */
@ExtendWith(MockitoExtension.class)
class CitaServiceTest {

    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    private static final LocalDate HOY = LocalDate.of(2026, 12, 1);
    private static final LocalDate MANANA = HOY.plusDays(1);

    @Mock private CitaRepository citaRepository;
    @Mock private ClienteRepository clienteRepository;
    @Mock private ServicioRepository servicioRepository;

    private CitaService service;
    private Servicio masaje;      // dura 60 minutos
    private Cliente camila;
    private Cliente laura;

    @BeforeEach
    void setUp() {
        Clock reloj = Clock.fixed(ZonedDateTime.of(HOY, LocalTime.of(10, 0), BOGOTA).toInstant(), BOGOTA);
        service = new CitaService(citaRepository, clienteRepository, servicioRepository, reloj);

        masaje = new Servicio("Masaje relajante", "50 min", 60, new BigDecimal("95000"));
        masaje.setIdServicio(1L);

        camila = cliente(1L, "Camila", "camila@mail.com");
        laura = cliente(2L, "Laura", "laura@mail.com");

        lenient().when(servicioRepository.findById(1L)).thenReturn(Optional.of(masaje));
        lenient().when(clienteRepository.findByUsuario_Email("camila@mail.com")).thenReturn(Optional.of(camila));
        lenient().when(citaRepository.save(any(Cita.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Nested
    @DisplayName("Al agendar una cita")
    class Agendar {

        @Test
        @DisplayName("una cita válida queda PENDIENTE y a nombre del cliente")
        void citaValida() {
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of());

            Cita creada = service.crear(nuevaCita(MANANA, LocalTime.of(10, 0)), "camila@mail.com", false);

            assertThat(creada.getEstado()).isEqualTo(Cita.PENDIENTE);
            assertThat(creada.getCliente()).isEqualTo(camila);
            assertThat(creada.getServicio()).isEqualTo(masaje);
        }

        @Test
        @DisplayName("rechaza una fecha pasada")
        void fechaPasada() {
            assertThatThrownBy(() -> service.crear(nuevaCita(HOY.minusDays(1), LocalTime.of(10, 0)), "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class)
                    .hasMessageContaining("pasada");
            verify(citaRepository, never()).save(any());
        }

        @Test
        @DisplayName("rechaza una hora de hoy que ya pasó")
        void horaPasadaHoy() {
            assertThatThrownBy(() -> service.crear(nuevaCita(HOY, LocalTime.of(9, 0)), "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class);
        }

        @Test
        @DisplayName("rechaza una cita antes de la hora de apertura")
        void antesDeAbrir() {
            assertThatThrownBy(() -> service.crear(nuevaCita(MANANA, LocalTime.of(7, 30)), "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class)
                    .hasMessageContaining("horario");
        }

        @Test
        @DisplayName("rechaza una cita que terminaría después del cierre")
        void terminaDespuesDelCierre() {
            // 18:30 + 60 min = 19:30 > 19:00
            assertThatThrownBy(() -> service.crear(nuevaCita(MANANA, LocalTime.of(18, 30)), "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class)
                    .hasMessageContaining("horario");
        }

        @Test
        @DisplayName("acepta una cita que termina justo a la hora de cierre")
        void terminaJustoAlCierre() {
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of());
            Cita creada = service.crear(nuevaCita(MANANA, LocalTime.of(18, 0)), "camila@mail.com", false);
            assertThat(creada.getHora()).isEqualTo(LocalTime.of(18, 0));
        }

        @Test
        @DisplayName("rechaza una cita que se cruza con otra activa")
        void cruceDeHorario() {
            // Ya existe un masaje de 10:00 a 11:00; se pide 10:30
            Cita existente = citaExistente(10L, laura, MANANA, LocalTime.of(10, 0), Cita.CONFIRMADA);
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of(existente));

            assertThatThrownBy(() -> service.crear(nuevaCita(MANANA, LocalTime.of(10, 30)), "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class)
                    .hasMessageContaining("no está disponible");
        }

        @Test
        @DisplayName("acepta una cita que empieza justo cuando termina otra")
        void citaConsecutiva() {
            Cita existente = citaExistente(10L, laura, MANANA, LocalTime.of(10, 0), Cita.CONFIRMADA);
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of(existente));

            Cita creada = service.crear(nuevaCita(MANANA, LocalTime.of(11, 0)), "camila@mail.com", false);
            assertThat(creada.getHora()).isEqualTo(LocalTime.of(11, 0));
        }

        @Test
        @DisplayName("un cliente no puede agendar a nombre de otro cliente")
        void clienteNoAgendaParaOtro() {
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of());
            Cita pedida = nuevaCita(MANANA, LocalTime.of(10, 0));
            pedida.setCliente(laura); // intenta agendar para Laura

            Cita creada = service.crear(pedida, "camila@mail.com", false);

            assertThat(creada.getCliente()).isEqualTo(camila);
        }

        @Test
        @DisplayName("el administrador puede agendar para cualquier cliente")
        void adminAgendaParaCliente() {
            when(clienteRepository.findById(2L)).thenReturn(Optional.of(laura));
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of());
            Cita pedida = nuevaCita(MANANA, LocalTime.of(10, 0));
            pedida.setCliente(laura);

            Cita creada = service.crear(pedida, "admin@beautyspot.com", true);

            assertThat(creada.getCliente()).isEqualTo(laura);
        }
    }

    @Nested
    @DisplayName("Al cancelar una cita")
    class Cancelar {

        @Test
        @DisplayName("el cliente cancela su propia cita futura")
        void cancelaPropia() {
            Cita cita = citaExistente(5L, camila, MANANA, LocalTime.of(10, 0), Cita.PENDIENTE);
            when(citaRepository.findById(5L)).thenReturn(Optional.of(cita));

            Cita resultado = service.cancelar(5L, "camila@mail.com", false);

            assertThat(resultado.getEstado()).isEqualTo(Cita.CANCELADA);
        }

        @Test
        @DisplayName("un cliente no puede cancelar la cita de otro")
        void noCancelaAjena() {
            Cita cita = citaExistente(5L, laura, MANANA, LocalTime.of(10, 0), Cita.PENDIENTE);
            when(citaRepository.findById(5L)).thenReturn(Optional.of(cita));

            assertThatThrownBy(() -> service.cancelar(5L, "camila@mail.com", false))
                    .isInstanceOf(AccesoDenegadoException.class);
            verify(citaRepository, never()).save(any());
        }

        @Test
        @DisplayName("no se puede cancelar una cita completada")
        void noCancelaCompletada() {
            Cita cita = citaExistente(5L, camila, MANANA, LocalTime.of(10, 0), Cita.COMPLETADA);
            when(citaRepository.findById(5L)).thenReturn(Optional.of(cita));

            assertThatThrownBy(() -> service.cancelar(5L, "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class);
        }

        @Test
        @DisplayName("el cliente no puede cancelar una cita que ya pasó")
        void noCancelaPasada() {
            Cita cita = citaExistente(5L, camila, HOY.minusDays(2), LocalTime.of(10, 0), Cita.CONFIRMADA);
            when(citaRepository.findById(5L)).thenReturn(Optional.of(cita));

            assertThatThrownBy(() -> service.cancelar(5L, "camila@mail.com", false))
                    .isInstanceOf(ReglaNegocioException.class)
                    .hasMessageContaining("ya pasó");
        }
    }

    @Nested
    @DisplayName("Al cambiar el estado")
    class CambiarEstado {

        @Test
        @DisplayName("rechaza un estado que no existe")
        void estadoInvalido() {
            assertThatThrownBy(() -> service.actualizarEstado(5L, "EN_PROCESO"))
                    .isInstanceOf(ReglaNegocioException.class);
        }

        @Test
        @DisplayName("no permite reactivar una cita si su horario ya está ocupado")
        void reactivarConCruce() {
            Cita cancelada = citaExistente(5L, camila, MANANA, LocalTime.of(10, 0), Cita.CANCELADA);
            Cita otra = citaExistente(6L, laura, MANANA, LocalTime.of(10, 30), Cita.PENDIENTE);
            when(citaRepository.findById(5L)).thenReturn(Optional.of(cancelada));
            when(citaRepository.findByFechaAndEstadoIn(eq(MANANA), anyList())).thenReturn(List.of(otra));

            assertThatThrownBy(() -> service.actualizarEstado(5L, Cita.CONFIRMADA))
                    .isInstanceOf(ReglaNegocioException.class);
        }
    }

    // ------------------------------------------------------------------

    private Cita nuevaCita(LocalDate fecha, LocalTime hora) {
        Cita cita = new Cita();
        cita.setFecha(fecha);
        cita.setHora(hora);
        Servicio ref = new Servicio();
        ref.setIdServicio(1L);
        cita.setServicio(ref);
        return cita;
    }

    private Cita citaExistente(Long id, Cliente cliente, LocalDate fecha, LocalTime hora, String estado) {
        Cita cita = new Cita();
        cita.setIdCita(id);
        cita.setCliente(cliente);
        cita.setServicio(masaje);
        cita.setFecha(fecha);
        cita.setHora(hora);
        cita.setEstado(estado);
        return cita;
    }

    private static Cliente cliente(Long id, String nombre, String email) {
        Usuario usuario = new Usuario(nombre, email, "x", "CLIENTE");
        Cliente cliente = new Cliente(nombre, "300", email, usuario);
        cliente.setIdCliente(id);
        return cliente;
    }
}
