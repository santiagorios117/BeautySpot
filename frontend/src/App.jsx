import { useState } from "react";
import { Auth } from "./api.js";
import Login from "./pages/Login.jsx";
import Servicios from "./pages/Servicios.jsx";
import Clientes from "./pages/Clientes.jsx";
import Citas from "./pages/Citas.jsx";
import Usuarios from "./pages/Usuarios.jsx";
import Panel from "./pages/Panel.jsx";
import { ToastProvider } from "./components/Toast.jsx";

const VISTAS = [
  { id: "panel", label: "Panel", soloAdmin: true },
  { id: "servicios", label: "Servicios", soloAdmin: false },
  { id: "clientes", label: "Clientes", soloAdmin: true },
  { id: "citas", label: "Citas", soloAdmin: false },
  { id: "usuarios", label: "Usuarios", soloAdmin: true }
];

const iniciales = (nombre = "") =>
  nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

export default function App() {
  const [usuario, setUsuario] = useState(Auth.usuario());
  const vistaInicial = (u) => (u?.rol === "ADMIN" ? "panel" : "servicios");
  const [vista, setVista] = useState(vistaInicial(usuario));
  const esAdmin = usuario?.rol === "ADMIN";

  const entrar = (u) => {
    setUsuario(u);
    setVista(vistaInicial(u));
  };

  const salir = () => {
    Auth.limpiar();
    setUsuario(null);
    setVista("servicios");
  };

  return (
    <ToastProvider>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">✿</span>
          <span>Beauty<span className="accent">Spot</span></span>
        </div>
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
              <span className="avatar">{iniciales(usuario.nombre)}</span>
              <span className="session-info">
                {usuario.nombre}
                <small>{usuario.rol}</small>
              </span>
              <button className="btn btn-ghost" onClick={salir}>Salir</button>
            </div>
          </>
        )}
      </header>

      <main className="app">
        {!usuario && <Login onLogin={entrar} />}
        {usuario && vista === "panel" && esAdmin && <Panel />}
        {usuario && vista === "servicios" && <Servicios esAdmin={esAdmin} />}
        {usuario && vista === "clientes" && esAdmin && <Clientes />}
        {usuario && vista === "citas" && <Citas esAdmin={esAdmin} />}
        {usuario && vista === "usuarios" && esAdmin && <Usuarios />}
      </main>
    </ToastProvider>
  );
}
