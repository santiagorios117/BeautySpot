import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(() => {});

/** Muestra mensajes temporales (exito o error) en la esquina de la pantalla. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();

  const mostrar = useCallback((mensaje, esError = false) => {
    setToast({ mensaje, esError });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      {toast && <div className={`toast ${toast.esError ? "error" : ""}`}>{toast.mensaje}</div>}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
