import { useState } from "react";
import { useToast } from "./Toast.jsx";

/**
 * Modal de formulario generico, reutilizado por los 4 CRUD.
 * campos: [{ name, label, type?, required?, options?: [{value,label}], min?, step? }]
 */
export default function FormModal({ titulo, campos, inicial = {}, onGuardar, onCerrar }) {
  const toast = useToast();
  const [valores, setValores] = useState(() => {
    const v = {};
    campos.forEach((c) => {
      v[c.name] = inicial[c.name] ?? (c.options ? String(c.options[0]?.value ?? "") : "");
    });
    return v;
  });
  const [guardando, setGuardando] = useState(false);

  const cambiar = (e) => setValores({ ...valores, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await onGuardar(valores);
      onCerrar();
    } catch (err) {
      toast(err.message, true);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>{titulo}</h3>
        <form onSubmit={enviar}>
          {campos.map((c) => (
            <label key={c.name}>
              {c.label}
              {c.options ? (
                <select name={c.name} value={valores[c.name]} onChange={cambiar} required={c.required}>
                  {c.options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  name={c.name}
                  type={c.type || "text"}
                  value={valores[c.name]}
                  onChange={cambiar}
                  required={c.required}
                  min={c.min}
                  max={c.max}
                  step={c.step}
                />
              )}
            </label>
          ))}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost-dark" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
