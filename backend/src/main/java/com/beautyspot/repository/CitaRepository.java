package com.beautyspot.repository;

import com.beautyspot.model.Cita;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface CitaRepository extends JpaRepository<Cita, Long> {
    List<Cita> findByCliente_IdCliente(Long idCliente);
    List<Cita> findByCliente_Usuario_Email(String email);

    /** Citas de un dia en ciertos estados (para detectar cruces de horario) */
    List<Cita> findByFechaAndEstadoIn(LocalDate fecha, List<String> estados);

    // ---------------- Consultas para el panel de estadisticas ----------------

    /** Cantidad de citas agrupadas por estado: [estado, cantidad] */
    @Query("select c.estado, count(c) from Cita c group by c.estado")
    List<Object[]> contarPorEstado();

    /** Suma de precios de los servicios de las citas en los estados indicados */
    @Query("select coalesce(sum(c.servicio.precio), 0) from Cita c where c.estado in :estados")
    BigDecimal sumarIngresos(@Param("estados") List<String> estados);

    /** Servicios mas solicitados (sin contar cancelaciones): [nombre, cantidad, ingresos] */
    @Query("select s.nombre, count(c), sum(s.precio) from Cita c join c.servicio s " +
           "where c.estado <> 'CANCELADA' group by s.nombre order by count(c) desc")
    List<Object[]> serviciosMasSolicitados();

    /** Proximas citas activas a partir de una fecha */
    List<Cita> findTop5ByFechaGreaterThanEqualAndEstadoInOrderByFechaAscHoraAsc(LocalDate desde, List<String> estados);
}
