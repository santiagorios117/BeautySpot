import { useEffect, useState } from "react";
import { Api } from "../api.js";
import FormModal from "../components/FormModal.jsx";
import { useToast } from "../components/Toast.jsx";

const CAMPOS = [
  { name: "nombre", label: "Nombre", required: true },
  { name: "telefono", label: "Teléfono" },
  { name: "email", label: "Email", type: "email", required: true }
];

/** CRUD de clientes (solo ADMIN). */
export default function Clientes() {
  const toast = useToast();
  const [clientes, setClientes] = useState([]);
  const [modal, setModal] = useState(null);

  const cargar = () => Api.listarClientes().then(setClientes).catch((e) => toast(e.message, true));
  useEffect(() => { cargar(); }, []);

  const guardar = async (v) => {
    const payload = { nombre: v.nombre, telefono: v.telefono, email: v.email };
    if (modal.idCliente) {
      await Api.actualizarCliente(modal.idCliente, payload);
      toast("Cliente actualizado");
    } else {
      await Api.crearCliente(payload);
      toast("Cliente creado");
    }
    cargar();
  };

  const eliminar = async (id) => {
    if (!confirm("¿Eliminar este cliente?")) return;
    try {
      await Api.eliminarCliente(id);
      toast("Cliente eliminado");
      cargar();
    } catch (e) {
      toast(e.message, true);
    }
  };

  return (
    <section className="view">
      <div className="view-header">
        <h2>Clientes</h2>
        <button className="btn btn-primary" onClick={() => setModal({})}>+ Nuevo cliente</button>
      </div>
      <table className="data-table">
        <thead>
          <tr><th>Nombre</th><th>Teléfono</th><th>Email</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {clientes.map((c) => (
            <tr key={c.idCliente}>
              <td>{c.nombre}</td>
              <td>{c.telefono}</td>
              <td>{c.email}</td>
              <td>
                <button className="btn btn-secondary btn-small" onClick={() => setModal(c)}>Editar</button>
                <button className="btn btn-danger btn-small" onClick={() => eliminar(c.idCliente)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {modal && (
        <FormModal
          titulo={modal.idCliente ? "Editar cliente" : "Nuevo cliente"}
          campos={CAMPOS}
          inicial={modal}
          onGuardar={guardar}
          onCerrar={() => setModal(null)}
        />
      )}
    </section>
  );
}
