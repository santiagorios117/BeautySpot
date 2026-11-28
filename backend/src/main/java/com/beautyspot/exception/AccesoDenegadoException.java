package com.beautyspot.exception;

/** Se lanza cuando un usuario intenta operar sobre datos que no le pertenecen (HTTP 403). */
public class AccesoDenegadoException extends RuntimeException {
    public AccesoDenegadoException(String mensaje) {
        super(mensaje);
    }
}
