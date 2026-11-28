import { useEffect, useState } from "react";
import { Api } from "../api.js";
import FormModal from "../components/FormModal.jsx";
import { useToast } from "../components/Toast.jsx";

const ESTADOS = ["PENDIENTE", "CONFIRMADA", "COMPLETADA", "CANCELADA"];

// Fecha de hoy en formato YYYY-MM-DD (hora local)
const hoy = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** RF-04 (agendar), RF-05 (historial), RF-06 (cancelar), RF-08 (gestion ADMIN). */
export default function Citas({ esAdmin }) {
  const toast = useToast();
  const [citas, setCitas] = useState([]);
  const [campos, setCampos] = useState(null); // campos del modal "Agendar cita"

  const cargar = () =>
    (esAdmin ? Api.listarCitas() : Api.misCitas()).then(setCitas).catch((e) => toast(e.message, true));
  useEffect(() => { cargar(); }, [esAdmin]);

  const abrirNueva = async () => {
    try {
      const servicios = await Api.listarServicios();
      const lista = [];
      if (esAdmin) {
        const clientes = await Api.listarClientes();
        lista.push({
          name: "idCliente", label: "Cliente", required: true,
          options: clientes.map((c) => ({ value: c.idCliente, label: c.nombre }))
        });
      }
      lista.push(
        { name: "idServicio", label: "Servicio", required: true,
          options: servicios.map((s) => ({ value: s.idServicio, label: s.nombre })) },
        { name: "fecha", label: "Fecha", type: "date", required: true, min: hoy() },
        { name: "hora", label: "Hora (horario 08:00 - 19:00)", type: "time", required: true,
          min: "08:00", max: "19:00", step: 900 }
      );
      setCampos(lista);
    } catch (e) {
      toast(e.message, true);
    }
  };

  const agendar = async (v) => {
    // Si agenda un cliente, el backend asigna la cita a su propio perfil
    await Api.crearCita({
      fecha: v.fecha,
      hora: v.hora,
      cliente: v.idCliente ? { idCliente: Number(v.idCliente) } : null,
      servicio: { idServicio: Number(v.idServicio) }
    });
    toast("Cita agendada");
    cargar();
  };

  const accion = async (fn, mensaje) => {
    try {
      await fn();
      toast(mensaje);
      cargar();
    } catch (e) {
      toast(e.message, true);
    }
  };

  const cancelar = (id) => {
    if (confirm("¿Cancelar esta cita?")) accion(() => Api.cancelarCita(id), "Cita cancelada");
  };
  const cambiarEstado = (id, estado) =>
    accion(() => Api.cambiarEstadoCita(id, estado), `Estado cambiado a ${estado}`);
  const eliminar = (id) => {
    if (confirm("¿Eliminar esta cita definitivamente?")) accion(() => Api.eliminarCita(id), "Cita eliminada");
  };

  return (
    <section className="view">
      <div className="view-header">
        <div>
          <h2>{esAdmin ? "Agenda de citas" : "Mis citas"}</h2>
          <p className="view-sub">{esAdmin ? "Gestiona el estado de todas las reservas" : "Tu historial de reservas"}</p>
        </div>
        <button className="btn btn-primary" onClick={abrirNueva}>+ Agendar cita</button>
      </div>
      <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr><th>Fecha</th><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {citas.map((c) => (
            <tr key={c.idCita}>
              <td>{c.fecha}</td>
              <td>{c.hora}</td>
              <td className="cell-strong">{c.cliente?.nombre}</td>
              <td>{c.servicio?.nombre}</td>
              <td>
                {esAdmin ? (
                  <select value={c.estado} onChange={(e) => cambiarEstado(c.idCita, e.target.value)}>
                    {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                ) : (
                  <span className={`badge badge-${c.estado}`}>{c.estado}</span>
                )}
              </td>
              <td>
                {c.estado !== "CANCELADA" && c.estado !== "COMPLETADA" && (
                  <button className="btn btn-danger btn-small" onClick={() => cancelar(c.idCita)}>Cancelar</button>
                )}
                {esAdmin && (
                  <button className="btn btn-ghost-dark btn-small" onClick={() => eliminar(c.idCita)}>Eliminar</button>
                )}
              </td>
            </tr>
          ))}
          {citas.length === 0 && <tr><td colSpan={6} className="empty">No hay citas todavía. ¡Agenda la primera!</td></tr>}
        </tbody>
      </table>
      </div>

      {campos && (
        <FormModal titulo="Agendar cita" campos={campos} onGuardar={agendar} onCerrar={() => setCampos(null)} />
      )}
    </section>
  );
}
