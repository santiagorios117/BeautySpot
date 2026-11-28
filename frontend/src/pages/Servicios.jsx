import { useEffect, useState } from "react";
import { Api, formatoMoneda } from "../api.js";
import FormModal from "../components/FormModal.jsx";
import { useToast } from "../components/Toast.jsx";

const CAMPOS = [
  { name: "nombre", label: "Nombre", required: true },
  { name: "descripcion", label: "Descripción" },
  { name: "duracionMin", label: "Duración (minutos)", type: "number", min: 1, required: true },
  { name: "precio", label: "Precio (COP)", type: "number", min: 0, step: 1000, required: true }
];

const aPayload = (v) => ({
  nombre: v.nombre,
  descripcion: v.descripcion,
  duracionMin: Number(v.duracionMin),
  precio: Number(v.precio)
});

// Icono segun palabras clave del nombre del servicio
const ICONOS = [
  ["manicure", "💅"], ["pedicure", "🦶"], ["uña", "💅"],
  ["facial", "🧖‍♀️"], ["masaje", "💆‍♀️"], ["depila", "🌸"],
  ["cabello", "💇‍♀️"], ["corte", "✂️"], ["maquillaje", "💄"], ["ceja", "👁️"]
];
const icono = (nombre = "") => {
  const n = nombre.toLowerCase();
  return (ICONOS.find(([k]) => n.includes(k)) || [null, "✨"])[1];
};

/** RF-03 (ver catalogo) y RF-07 (CRUD de servicios, solo ADMIN). */
export default function Servicios({ esAdmin }) {
  const toast = useToast();
  const [servicios, setServicios] = useState([]);
  const [modal, setModal] = useState(null); // null | {} (nuevo) | servicio (editar)

  const cargar = () => Api.listarServicios().then(setServicios).catch((e) => toast(e.message, true));
  useEffect(() => { cargar(); }, []);

  const guardar = async (v) => {
    if (modal.idServicio) {
      await Api.actualizarServicio(modal.idServicio, aPayload(v));
      toast("Servicio actualizado");
    } else {
      await Api.crearServicio(aPayload(v));
      toast("Servicio creado");
    }
    cargar();
  };

  const eliminar = async (id) => {
    if (!confirm("¿Eliminar este servicio?")) return;
    try {
      await Api.eliminarServicio(id);
      toast("Servicio eliminado");
      cargar();
    } catch (e) {
      toast(e.message, true);
    }
  };

  return (
    <section className="view">
      <div className="view-header">
        <div>
          <h2>Nuestros servicios</h2>
          <p className="view-sub">Tratamientos pensados para tu bienestar</p>
        </div>
        {esAdmin && <button className="btn btn-primary" onClick={() => setModal({})}>+ Nuevo servicio</button>}
      </div>

      <div className="service-grid">
        {servicios.map((s) => (
          <article key={s.idServicio} className="service-card">
            <div className="service-icon">{icono(s.nombre)}</div>
            <h3>{s.nombre}</h3>
            <p>{s.descripcion}</p>
            <div className="service-meta">
              <span className="chip">⏱ {s.duracionMin} min</span>
              <span className="price">{formatoMoneda(s.precio)}</span>
            </div>
            {esAdmin && (
              <div className="service-actions">
                <button className="btn btn-secondary btn-small" onClick={() => setModal(s)}>Editar</button>
                <button className="btn btn-danger btn-small" onClick={() => eliminar(s.idServicio)}>Eliminar</button>
              </div>
            )}
          </article>
        ))}
        {servicios.length === 0 && <p className="view-sub">Aún no hay servicios registrados.</p>}
      </div>

      {modal && (
        <FormModal
          titulo={modal.idServicio ? "Editar servicio" : "Nuevo servicio"}
          campos={CAMPOS}
          inicial={modal}
          onGuardar={guardar}
          onCerrar={() => setModal(null)}
        />
      )}
    </section>
  );
}
