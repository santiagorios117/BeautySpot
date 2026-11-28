import { useState } from "react";
import { Api, Auth } from "../api.js";
import { useToast } from "../components/Toast.jsx";

/** RF-01 (registro) y RF-02 (inicio de sesion). */
export default function Login({ onLogin }) {
  const toast = useToast();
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
      setMsgRegistro({ texto: "Cuenta creada. Ya puedes iniciar sesión.", error: false });
      setRegistro({ nombre: "", email: "", telefono: "", password: "" });
    } catch (err) {
      setMsgRegistro({ texto: err.message, error: true });
    }
  };

  const campoLogin = (k) => (e) => setLogin({ ...login, [k]: e.target.value });
  const campoReg = (k) => (e) => setRegistro({ ...registro, [k]: e.target.value });

  return (
    <section className="view">
      <div className="auth-grid">
        <form className="card" onSubmit={entrar}>
          <h2>Iniciar sesión</h2>
          <label>Email
            <input type="email" required placeholder="admin@beautyspot.com" value={login.email} onChange={campoLogin("email")} />
          </label>
          <label>Contraseña
            <input type="password" required placeholder="admin123" value={login.password} onChange={campoLogin("password")} />
          </label>
          <button className="btn btn-primary" type="submit">Entrar</button>
          <p className="hint">
            Admin demo: admin@beautyspot.com / admin123<br />
            Cliente demo: camila.torres@mail.com / cliente123
          </p>
          <p className="error">{errorLogin}</p>
        </form>

        <form className="card" onSubmit={registrar}>
          <h2>Crear cuenta (cliente)</h2>
          <label>Nombre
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
          <button className="btn btn-secondary" type="submit">Registrarme</button>
          <p className="msg" style={msgRegistro.error ? { color: "#c0392b" } : undefined}>{msgRegistro.texto}</p>
        </form>
      </div>
    </section>
  );
}
