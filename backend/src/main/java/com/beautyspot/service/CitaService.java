package com.beautyspot.service;

import com.beautyspot.exception.AccesoDenegadoException;
import com.beautyspot.exception.RecursoNoEncontradoException;
import com.beautyspot.exception.ReglaNegocioException;
import com.beautyspot.model.Cita;
import com.beautyspot.model.Cliente;
import com.beautyspot.model.Servicio;
import com.beautyspot.repository.CitaRepository;
import com.beautyspot.repository.ClienteRepository;
import com.beautyspot.repository.ServicioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Logica de negocio de las citas.
 *
 * Reglas implementadas (RF-10):
 *  - No se agendan citas en fechas/horas pasadas.
 *  - La cita debe empezar y terminar dentro del horario del spa (08:00 - 19:00).
 *  - No se permiten dos citas activas (PENDIENTE/CONFIRMADA) que se crucen en
 *    el tiempo, teniendo en cuenta la duracion del servicio.
 *  - Un cliente solo puede agendar, ver y cancelar sus propias citas.
 *  - Solo se cancelan citas PENDIENTE o CONFIRMADA que aun no han ocurrido.
 */
@Service
public class CitaService {

    public static final LocalTime HORA_APERTURA = LocalTime.of(8, 0);
    public static final LocalTime HORA_CIERRE = LocalTime.of(19, 0);
    public static final Set<String> ESTADOS_VALIDOS =
            Set.of(Cita.PENDIENTE, Cita.CONFIRMADA, Cita.CANCELADA, Cita.COMPLETADA);
    private static final List<String> ESTADOS_ACTIVOS = List.of(Cita.PENDIENTE, Cita.CONFIRMADA);

    private final CitaRepository citaRepository;
    private final ClienteRepository clienteRepository;
    private final ServicioRepository servicioRepository;
    private final Clock reloj;

    public CitaService(CitaRepository citaRepository,
                       ClienteRepository clienteRepository,
                       ServicioRepository servicioRepository,
                       Clock reloj) {
        this.citaRepository = citaRepository;
        this.clienteRepository = clienteRepository;
        this.servicioRepository = servicioRepository;
        this.reloj = reloj;
    }

    public List<Cita> listar() {
        return citaRepository.findAll();
    }

    /** RF-05: historial de citas de un cliente autenticado por su email */
    public List<Cita> listarPorEmailUsuario(String email) {
        return citaRepository.findByCliente_Usuario_Email(email);
    }

    public Cita obtener(Long id) {
        return citaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Cita no encontrada con id " + id));
    }

    /** Obtiene una cita verificando que el usuario tenga permiso para verla. */
    public Cita obtener(Long id, String emailUsuario, boolean esAdmin) {
        Cita cita = obtener(id);
        verificarPropietario(cita, emailUsuario, esAdmin);
        return cita;
    }

    /**
     * RF-04: agendar una cita.
     * Si quien agenda es un CLIENTE, la cita siempre queda a su nombre,
     * sin importar el cliente que venga en la peticion.
     */
    @Transactional
    public Cita crear(Cita cita, String emailUsuario, boolean esAdmin) {
        Cliente cliente;
        if (esAdmin) {
            if (cita.getCliente() == null || cita.getCliente().getIdCliente() == null) {
                throw new ReglaNegocioException("Debe indicar el cliente de la cita");
            }
            cliente = clienteRepository.findById(cita.getCliente().getIdCliente())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Cliente no encontrado"));
        } else {
            cliente = clienteRepository.findByUsuario_Email(emailUsuario)
                    .orElseThrow(() -> new RecursoNoEncontradoException(
                            "No existe un perfil de cliente para el usuario " + emailUsuario));
        }

        Servicio servicio = buscarServicio(cita.getServicio());
        validarHorario(cita.getFecha(), cita.getHora(), servicio, null);

        cita.setCliente(cliente);
        cita.setServicio(servicio);
        cita.setEstado(Cita.PENDIENTE);
        return citaRepository.save(cita);
    }

    /** RF-08: el administrador cambia el estado de una cita. */
    @Transactional
    public Cita actualizarEstado(Long id, String estado) {
        if (estado == null || !ESTADOS_VALIDOS.contains(estado)) {
            throw new ReglaNegocioException("Estado no valido: " + estado);
        }
        Cita cita = obtener(id);
        if (ESTADOS_ACTIVOS.contains(estado) && !ESTADOS_ACTIVOS.contains(cita.getEstado())) {
            // Reactivar una cita cancelada/completada: no debe chocar con otra
            validarSinCruces(cita.getFecha(), cita.getHora(), cita.getServicio(), cita.getIdCita());
        }
        cita.setEstado(estado);
        return citaRepository.save(cita);
    }

    /** RF-08: el administrador reprograma una cita (fecha, hora o servicio). */
    @Transactional
    public Cita actualizar(Long id, Cita datos) {
        Cita existente = obtener(id);
        Servicio servicio = existente.getServicio();
        if (datos.getServicio() != null && datos.getServicio().getIdServicio() != null) {
            servicio = buscarServicio(datos.getServicio());
        }
        validarHorario(datos.getFecha(), datos.getHora(), servicio, existente.getIdCita());

        existente.setFecha(datos.getFecha());
        existente.setHora(datos.getHora());
        existente.setServicio(servicio);
        if (datos.getEstado() != null) {
            if (!ESTADOS_VALIDOS.contains(datos.getEstado())) {
                throw new ReglaNegocioException("Estado no valido: " + datos.getEstado());
            }
            existente.setEstado(datos.getEstado());
        }
        return citaRepository.save(existente);
    }

    /** RF-06: cancelar una cita (cambia el estado en lugar de borrar el registro). */
    @Transactional
    public Cita cancelar(Long id, String emailUsuario, boolean esAdmin) {
        Cita cita = obtener(id);
        verificarPropietario(cita, emailUsuario, esAdmin);

        if (!ESTADOS_ACTIVOS.contains(cita.getEstado())) {
            throw new ReglaNegocioException("Solo se pueden cancelar citas pendientes o confirmadas");
        }
        if (!esAdmin && inicio(cita.getFecha(), cita.getHora()).isBefore(LocalDateTime.now(reloj))) {
            throw new ReglaNegocioException("No se puede cancelar una cita que ya pasó");
        }
        cita.setEstado(Cita.CANCELADA);
        return citaRepository.save(cita);
    }

    @Transactional
    public void eliminar(Long id) {
        if (!citaRepository.existsById(id)) {
            throw new RecursoNoEncontradoException("Cita no encontrada con id " + id);
        }
        citaRepository.deleteById(id);
    }

    // ------------------------------------------------------------------
    // Reglas de negocio
    // ------------------------------------------------------------------

    private Servicio buscarServicio(Servicio servicio) {
        if (servicio == null || servicio.getIdServicio() == null) {
            throw new ReglaNegocioException("Debe indicar el servicio de la cita");
        }
        return servicioRepository.findById(servicio.getIdServicio())
                .orElseThrow(() -> new RecursoNoEncontradoException("Servicio no encontrado"));
    }

    /** Valida fecha futura, horario de atencion y que no haya cruces. */
    void validarHorario(LocalDate fecha, LocalTime hora, Servicio servicio, Long idCitaExcluida) {
        if (fecha == null || hora == null) {
            throw new ReglaNegocioException("La fecha y la hora son obligatorias");
        }
        if (inicio(fecha, hora).isBefore(LocalDateTime.now(reloj))) {
            throw new ReglaNegocioException("No se pueden agendar citas en una fecha u hora pasada");
        }
        LocalTime fin = hora.plusMinutes(servicio.getDuracionMin());
        if (hora.isBefore(HORA_APERTURA) || fin.isAfter(HORA_CIERRE) || fin.isBefore(hora)) {
            throw new ReglaNegocioException(String.format(
                    "La cita debe estar dentro del horario de atención (%s - %s). " +
                    "El servicio dura %d minutos.", HORA_APERTURA, HORA_CIERRE, servicio.getDuracionMin()));
        }
        validarSinCruces(fecha, hora, servicio, idCitaExcluida);
    }

    /** Dos intervalos [ini1, fin1) y [ini2, fin2) se cruzan si ini1 < fin2 y ini2 < fin1. */
    void validarSinCruces(LocalDate fecha, LocalTime hora, Servicio servicio, Long idCitaExcluida) {
        LocalTime fin = hora.plusMinutes(servicio.getDuracionMin());
        List<Cita> delDia = citaRepository.findByFechaAndEstadoIn(fecha, ESTADOS_ACTIVOS);
        for (Cita otra : delDia) {
            if (Objects.equals(otra.getIdCita(), idCitaExcluida)) continue;
            LocalTime otraIni = otra.getHora();
            LocalTime otraFin = otraIni.plusMinutes(otra.getServicio().getDuracionMin());
            if (hora.isBefore(otraFin) && otraIni.isBefore(fin)) {
                throw new ReglaNegocioException(String.format(
                        "Ese horario no está disponible: ya hay una cita de %s a %s (%s)",
                        otraIni, otraFin, otra.getServicio().getNombre()));
            }
        }
    }

    private void verificarPropietario(Cita cita, String emailUsuario, boolean esAdmin) {
        if (esAdmin) return;
        Cliente cliente = cita.getCliente();
        boolean esSuya = cliente != null && cliente.getUsuario() != null
                && cliente.getUsuario().getEmail().equalsIgnoreCase(emailUsuario);
        if (!esSuya) {
            throw new AccesoDenegadoException("No tiene permiso sobre esta cita");
        }
    }

    private static LocalDateTime inicio(LocalDate fecha, LocalTime hora) {
        return LocalDateTime.of(fecha, hora);
    }
}
