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
        <h2>Catálogo de servicios</h2>
        {esAdmin && <button className="btn btn-primary" onClick={() => setModal({})}>+ Nuevo servicio</button>}
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Nombre</th><th>Descripción</th><th>Duración</th><th>Precio</th>
            {esAdmin && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {servicios.map((s) => (
            <tr key={s.idServicio}>
              <td>{s.nombre}</td>
              <td>{s.descripcion}</td>
              <td>{s.duracionMin} min</td>
              <td>{formatoMoneda(s.precio)}</td>
              {esAdmin && (
                <td>
                  <button className="btn btn-secondary btn-small" onClick={() => setModal(s)}>Editar</button>
                  <button className="btn btn-danger btn-small" onClick={() => eliminar(s.idServicio)}>Eliminar</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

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
