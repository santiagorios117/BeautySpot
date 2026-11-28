import { useEffect, useState } from "react";
import { Api } from "../api.js";
import FormModal from "../components/FormModal.jsx";
import { useToast } from "../components/Toast.jsx";

const ROLES = [
  { value: "CLIENTE", label: "CLIENTE" },
  { value: "ADMIN", label: "ADMIN" }
];

/** CRUD de usuarios del sistema (solo ADMIN). */
export default function Usuarios() {
  const toast = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [modal, setModal] = useState(null);

  const cargar = () => Api.listarUsuarios().then(setUsuarios).catch((e) => toast(e.message, true));
  useEffect(() => { cargar(); }, []);

  const editando = !!modal?.idUsuario;
  const campos = [
    { name: "nombre", label: "Nombre", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    // Al editar, la contrasena es opcional: si se deja vacia se conserva la actual
    { name: "password", label: editando ? "Nueva contraseña (opcional)" : "Contraseña", type: "password", required: !editando },
    { name: "rol", label: "Rol", options: ROLES }
  ];

  const guardar = async (v) => {
    const payload = { nombre: v.nombre, email: v.email, password: v.password, rol: v.rol };
    if (editando) {
      await Api.actualizarUsuario(modal.idUsuario, payload);
      toast("Usuario actualizado");
    } else {
      await Api.crearUsuario(payload);
      toast("Usuario creado");
    }
    cargar();
  };

  const eliminar = async (id) => {
    if (!confirm("¿Eliminar este usuario?")) return;
    try {
      await Api.eliminarUsuario(id);
      toast("Usuario eliminado");
      cargar();
    } catch (e) {
      toast(e.message, true);
    }
  };

  return (
    <section className="view">
      <div className="view-header">
        <div>
          <h2>Usuarios del sistema</h2>
          <p className="view-sub">Cuentas de acceso y sus roles</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})}>+ Nuevo usuario</button>
      </div>
      <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.idUsuario}>
              <td className="cell-strong">{u.nombre}</td>
              <td>{u.email}</td>
              <td><span className={`badge badge-${u.rol}`}>{u.rol}</span></td>
              <td>
                <button className="btn btn-secondary btn-small" onClick={() => setModal({ ...u, password: "" })}>Editar</button>
                <button className="btn btn-danger btn-small" onClick={() => eliminar(u.idUsuario)}>Eliminar</button>
              </td>
            </tr>
          ))}
          {usuarios.length === 0 && <tr><td colSpan={4} className="empty">No hay usuarios.</td></tr>}
        </tbody>
      </table>
      </div>

      {modal && (
        <FormModal
          titulo={editando ? "Editar usuario" : "Nuevo usuario"}
          campos={campos}
          inicial={modal}
          onGuardar={guardar}
          onCerrar={() => setModal(null)}
        />
      )}
    </section>
  );
}
