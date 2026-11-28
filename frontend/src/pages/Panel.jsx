import { useEffect, useState } from "react";
import { Api, formatoMoneda } from "../api.js";
import { useToast } from "../components/Toast.jsx";

const ETIQUETAS = {
  PENDIENTE: "Pendientes",
  CONFIRMADA: "Confirmadas",
  COMPLETADA: "Completadas",
  CANCELADA: "Canceladas"
};

/** RF-11: panel de estadisticas del administrador. */
export default function Panel() {
  const toast = useToast();
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    Api.estadisticas().then(setDatos).catch((e) => toast(e.message, true));
  }, []);

  if (!datos) return <p className="view-sub">Cargando indicadores...</p>;

  const maxEstado = Math.max(1, ...Object.values(datos.citasPorEstado));
  const maxServicio = Math.max(1, ...datos.serviciosTop.map((s) => s.cantidad));

  return (
    <section className="view">
      <div className="view-header">
        <div>
          <h2>Panel del negocio</h2>
          <p className="view-sub">Resumen en tiempo real de citas, clientes e ingresos</p>
        </div>
      </div>

      <div className="kpi-grid">
        <Kpi icono="📅" titulo="Citas registradas" valor={datos.totalCitas} />
        <Kpi icono="👥" titulo="Clientes" valor={datos.totalClientes} />
        <Kpi icono="💰" titulo="Ingresos realizados" valor={formatoMoneda(datos.ingresosRealizados)}
             nota="Citas completadas" destacado />
        <Kpi icono="📈" titulo="Ingresos proyectados" valor={formatoMoneda(datos.ingresosProyectados)}
             nota="Pendientes + confirmadas" />
        <Kpi icono="❌" titulo="Tasa de cancelación" valor={`${datos.tasaCancelacion}%`} />
        <Kpi icono="💅" titulo="Servicios activos" valor={datos.totalServicios} />
      </div>

      <div className="panel-grid">
        <div className="panel-card">
          <h3>Citas por estado</h3>
          {Object.entries(datos.citasPorEstado).map(([estado, cantidad]) => (
            <div key={estado} className="bar-row">
              <span className={`badge badge-${estado}`}>{ETIQUETAS[estado] || estado}</span>
              <div className="bar-track">
                <div className={`bar-fill bar-${estado}`} style={{ width: `${(cantidad / maxEstado) * 100}%` }} />
              </div>
              <strong>{cantidad}</strong>
            </div>
          ))}
        </div>

        <div className="panel-card">
          <h3>Servicios más solicitados</h3>
          {datos.serviciosTop.length === 0 && <p className="view-sub">Aún no hay datos.</p>}
          {datos.serviciosTop.map((s, i) => (
            <div key={s.nombre} className="bar-row">
              <span className="rank">{i + 1}</span>
              <div className="bar-info">
                <div className="bar-label">
                  <span>{s.nombre}</span>
                  <small>{s.cantidad} citas · {formatoMoneda(s.ingresos)}</small>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(s.cantidad / maxServicio) * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="panel-card panel-wide">
          <h3>Próximas citas</h3>
          {datos.proximasCitas.length === 0 && <p className="view-sub">No hay citas próximas.</p>}
          <ul className="agenda">
            {datos.proximasCitas.map((c) => (
              <li key={c.idCita}>
                <div className="agenda-fecha">
                  <strong>{c.fecha.slice(8, 10)}</strong>
                  <small>{nombreMes(c.fecha)}</small>
                </div>
                <div className="agenda-info">
                  <strong>{c.cliente?.nombre}</strong>
                  <small>{c.servicio?.nombre} · {c.hora.slice(0, 5)}</small>
                </div>
                <span className={`badge badge-${c.estado}`}>{c.estado}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Kpi({ icono, titulo, valor, nota, destacado }) {
  return (
    <div className={`kpi ${destacado ? "kpi-destacado" : ""}`}>
      <span className="kpi-icono">{icono}</span>
      <div>
        <small>{titulo}</small>
        <strong>{valor}</strong>
        {nota && <em>{nota}</em>}
      </div>
    </div>
  );
}

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const nombreMes = (fecha) => MESES[Number(fecha.slice(5, 7)) - 1];
