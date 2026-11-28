import { useState } from "react";
import { Auth } from "./api.js";
import Login from "./pages/Login.jsx";
import Servicios from "./pages/Servicios.jsx";
import Clientes from "./pages/Clientes.jsx";
import Citas from "./pages/Citas.jsx";
import Usuarios from "./pages/Usuarios.jsx";
import { ToastProvider } from "./components/Toast.jsx";

const VISTAS = [
  { id: "servicios", label: "Servicios", soloAdmin: false },
  { id: "clientes", label: "Clientes", soloAdmin: true },
  { id: "citas", label: "Citas", soloAdmin: false },
  { id: "usuarios", label: "Usuarios", soloAdmin: true }
];

export default function App() {
  const [usuario, setUsuario] = useState(Auth.usuario());
  const [vista, setVista] = useState("servicios");
  const esAdmin = usuario?.rol === "ADMIN";

  const salir = () => {
    Auth.limpiar();
    setUsuario(null);
    setVista("servicios");
  };

  return (
    <ToastProvider>
      <header className="topbar">
        <div className="brand">BeautySpot</div>
        {usuario && (
          <>
            <nav className="nav">
              {VISTAS.filter((v) => !v.soloAdmin || esAdmin).map((v) => (
                <button
                  key={v.id}
                  className={`nav-btn ${vista === v.id ? "active" : ""}`}
                  onClick={() => setVista(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </nav>
            <div className="session-box">
              <span>{usuario.nombre} ({usuario.rol})</span>
              <button className="btn btn-ghost" onClick={salir}>Salir</button>
            </div>
          </>
        )}
      </header>

      <main className="app">
        {!usuario && <Login onLogin={setUsuario} />}
        {usuario && vista === "servicios" && <Servicios esAdmin={esAdmin} />}
        {usuario && vista === "clientes" && esAdmin && <Clientes />}
        {usuario && vista === "citas" && <Citas esAdmin={esAdmin} />}
        {usuario && vista === "usuarios" && esAdmin && <Usuarios />}
      </main>
    </ToastProvider>
  );
}
