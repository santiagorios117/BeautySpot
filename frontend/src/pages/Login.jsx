import { useState } from "react";
import { Api, Auth } from "../api.js";
import { useToast } from "../components/Toast.jsx";

const DEMOS = {
  admin: { email: "admin@beautyspot.com", password: "admin123" },
  cliente: { email: "camila.torres@mail.com", password: "cliente123" }
};

/** RF-01 (registro) y RF-02 (inicio de sesion). */
export default function Login({ onLogin }) {
  const toast = useToast();
  const [tab, setTab] = useState("login");
  const [login, setLogin] = useState({ email: "", password: "" });
  const [errorLogin, setErrorLogin] = useState("");
  const [registro, setRegistro] = useState({ nombre: "", email: "", telefono: "", password: "" });
  const [msgRegistro, setMsgRegistro] = useState({ texto: "", error: false });

  const entrar = async (e) => {
    e.preventDefault();
    setErrorLogin("");
    // Credenciales temporales para que /auth/me pueda validarlas
    Auth.guardar(login.email.trim(), login.password, null);
    try {
      const usuario = await Api.me();
      Auth.guardar(login.email.trim(), login.password, usuario);
      onLogin(usuario);
      toast(`Bienvenido, ${usuario.nombre}`);
    } catch {
      Auth.limpiar();
      setErrorLogin("Credenciales inválidas");
    }
  };

  const registrar = async (e) => {
    e.preventDefault();
    try {
      await Api.registro({ ...registro, nombre: registro.nombre.trim(), email: registro.email.trim() });
      setMsgRegistro({ texto: "", error: false });
      setLogin({ email: registro.email.trim(), password: "" });
      setRegistro({ nombre: "", email: "", telefono: "", password: "" });
      setTab("login");
      toast("Cuenta creada. Ya puedes iniciar sesión.");
    } catch (err) {
      setMsgRegistro({ texto: err.message, error: true });
    }
  };

  const campoLogin = (k) => (e) => setLogin({ ...login, [k]: e.target.value });
  const campoReg = (k) => (e) => setRegistro({ ...registro, [k]: e.target.value });

  return (
    <section className="view">
      <div className="auth-layout">
        <div className="hero">
          <div>
            <span className="hero-tag">Spa &amp; Salón de belleza</span>
            <h1>Tu momento de bienestar, a un clic.</h1>
            <p>
              Reserva tus tratamientos favoritos, consulta tu historial de citas y
              déjate consentir por nuestros especialistas.
            </p>
          </div>
          <ul className="hero-features">
            <li><span>💅</span> Manicure, faciales, masajes y más</li>
            <li><span>📅</span> Agenda y cancela tus citas en línea</li>
            <li><span>✨</span> Historial de tus visitas siempre disponible</li>
          </ul>
        </div>

        <div className="auth-panel">
          <div className="tabs">
            <button className={`tab ${tab === "login" ? "active" : ""}`} onClick={() => setTab("login")}>
              Iniciar sesión
            </button>
            <button className={`tab ${tab === "registro" ? "active" : ""}`} onClick={() => setTab("registro")}>
              Crear cuenta
            </button>
          </div>

          {tab === "login" ? (
            <form className="form" onSubmit={entrar}>
              <h2>¡Hola de nuevo!</h2>
              <label>Email
                <input type="email" required placeholder="tucorreo@mail.com" value={login.email} onChange={campoLogin("email")} />
              </label>
              <label>Contraseña
                <input type="password" required placeholder="••••••••" value={login.password} onChange={campoLogin("password")} />
              </label>
              <p className="error">{errorLogin}</p>
              <button className="btn btn-primary btn-block" type="submit">Entrar</button>
              <div className="demo-box">
                Cuentas de prueba:{" "}
                <button type="button" onClick={() => setLogin(DEMOS.admin)}>Administrador</button>
                {" · "}
                <button type="button" onClick={() => setLogin(DEMOS.cliente)}>Cliente</button>
                <br />
                admin@beautyspot.com / admin123 — camila.torres@mail.com / cliente123
              </div>
            </form>
          ) : (
            <form className="form" onSubmit={registrar}>
              <h2>Únete a BeautySpot</h2>
              <label>Nombre completo
                <input required value={registro.nombre} onChange={campoReg("nombre")} />
              </label>
              <label>Email
                <input type="email" required value={registro.email} onChange={campoReg("email")} />
              </label>
              <label>Teléfono
                <input value={registro.telefono} onChange={campoReg("telefono")} />
              </label>
              <label>Contraseña
                <input type="password" required minLength={4} value={registro.password} onChange={campoReg("password")} />
              </label>
              <p className={msgRegistro.error ? "error" : "msg"}>{msgRegistro.texto}</p>
              <button className="btn btn-primary btn-block" type="submit">Registrarme</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
