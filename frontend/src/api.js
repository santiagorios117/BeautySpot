/**
 * Cliente HTTP para la API REST de BeautySpot (Spring Boot).
 * Autenticacion HTTP Basic: las credenciales se guardan en Base64 en
 * sessionStorage y se envian en el header Authorization.
 */
const API_BASE = "/api";

export const Auth = {
  KEY: "beautyspot_credentials",
  KEY_USER: "beautyspot_usuario",
  guardar(email, password, usuario) {
    sessionStorage.setItem(this.KEY, btoa(`${email}:${password}`));
    sessionStorage.setItem(this.KEY_USER, JSON.stringify(usuario));
  },
  limpiar() {
    sessionStorage.removeItem(this.KEY);
    sessionStorage.removeItem(this.KEY_USER);
  },
  header() {
    const cred = sessionStorage.getItem(this.KEY);
    return cred ? { Authorization: `Basic ${cred}` } : {};
  },
  usuario() {
    const raw = sessionStorage.getItem(this.KEY_USER);
    return raw ? JSON.parse(raw) : null;
  }
};

async function apiFetch(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...Auth.header() },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!res.ok) {
    throw new Error((data && (data.mensaje || data.message)) || `Error ${res.status}`);
  }
  return data;
}

export const Api = {
  // Auth
  registro: (p) => apiFetch("/auth/registro", { method: "POST", body: p }),
  me: () => apiFetch("/auth/me"),
  // Servicios
  listarServicios: () => apiFetch("/servicios"),
  crearServicio: (s) => apiFetch("/servicios", { method: "POST", body: s }),
  actualizarServicio: (id, s) => apiFetch(`/servicios/${id}`, { method: "PUT", body: s }),
  eliminarServicio: (id) => apiFetch(`/servicios/${id}`, { method: "DELETE" }),
  // Clientes
  listarClientes: () => apiFetch("/clientes"),
  miPerfilCliente: () => apiFetch("/clientes/mi-perfil"),
  crearCliente: (c) => apiFetch("/clientes", { method: "POST", body: c }),
  actualizarCliente: (id, c) => apiFetch(`/clientes/${id}`, { method: "PUT", body: c }),
  eliminarCliente: (id) => apiFetch(`/clientes/${id}`, { method: "DELETE" }),
  // Citas
  listarCitas: () => apiFetch("/citas"),
  misCitas: () => apiFetch("/citas/mis-citas"),
  crearCita: (c) => apiFetch("/citas", { method: "POST", body: c }),
  cambiarEstadoCita: (id, estado) => apiFetch(`/citas/${id}/estado`, { method: "PATCH", body: { estado } }),
  cancelarCita: (id) => apiFetch(`/citas/${id}/cancelar`, { method: "PATCH" }),
  eliminarCita: (id) => apiFetch(`/citas/${id}`, { method: "DELETE" }),
  // Estadisticas (ADMIN)
  estadisticas: () => apiFetch("/estadisticas"),
  // Usuarios
  listarUsuarios: () => apiFetch("/usuarios"),
  crearUsuario: (u) => apiFetch("/usuarios", { method: "POST", body: u }),
  actualizarUsuario: (id, u) => apiFetch(`/usuarios/${id}`, { method: "PUT", body: u }),
  eliminarUsuario: (id) => apiFetch(`/usuarios/${id}`, { method: "DELETE" })
};

export const formatoMoneda = (v) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);
