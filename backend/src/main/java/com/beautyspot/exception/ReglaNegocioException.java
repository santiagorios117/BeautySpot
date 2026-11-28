package com.beautyspot.exception;

/** Se lanza cuando una operacion viola una regla del negocio (HTTP 409). */
public class ReglaNegocioException extends RuntimeException {
    public ReglaNegocioException(String mensaje) {
        super(mensaje);
    }
}
