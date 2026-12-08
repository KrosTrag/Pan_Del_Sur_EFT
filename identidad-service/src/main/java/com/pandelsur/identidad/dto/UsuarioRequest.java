package com.pandelsur.identidad.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.pandelsur.identidad.model.Rol;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UsuarioRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 50, message = "El nombre puede tener hasta 50 caracteres.")
        String nombre,

        @NotBlank(message = "El correo es obligatorio.")
        @Email(message = "El correo debe tener un formato válido.")
        @Size(max = 100, message = "El correo puede tener hasta 100 caracteres.")
        @Pattern(
                regexp = "(?i)^[^@\\s]+@(?:duoc\\.cl|profesor\\.duoc\\.cl|gmail\\.com)$",
                message = "Usa un correo de duoc.cl, profesor.duoc.cl o gmail.com.")
        String correo,

        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres.")
        String contrasena,

        @NotNull(message = "El rol es obligatorio.")
        Rol rol,

        @NotBlank(message = "El RUN es obligatorio.")
        @Pattern(
                regexp = "[1-9][0-9]{5,7}[0-9Kk]",
                message = "Ingresa un RUN de 7 a 9 caracteres, sin puntos ni guion.")
        String run,

        @NotBlank(message = "Los apellidos son obligatorios.")
        @Size(max = 100, message = "Los apellidos pueden tener hasta 100 caracteres.")
        String apellidos,

        @NotBlank(message = "La dirección es obligatoria.")
        @Size(max = 300, message = "La dirección puede tener hasta 300 caracteres.")
        String direccion,

        @NotBlank(message = "La región es obligatoria.")
        @Size(max = 100, message = "La región puede tener hasta 100 caracteres.")
        String region,

        @NotBlank(message = "La comuna es obligatoria.")
        @Size(max = 100, message = "La comuna puede tener hasta 100 caracteres.")
        String comuna
) {
    @JsonIgnore
    @AssertTrue(message = "El dígito verificador del RUN no es válido.")
    public boolean isDigitoVerificadorValido() {
        if (run == null || !run.matches("[1-9][0-9]{5,7}[0-9Kk]")) {
            return true;
        }

        int suma = 0;
        int factor = 2;

        for (int i = run.length() - 2; i >= 0; i--) {
            suma += (run.charAt(i) - '0') * factor;
            factor = factor == 7 ? 2 : factor + 1;
        }

        int resto = 11 - suma % 11;
        char esperado = switch (resto) {
            case 11 -> '0';
            case 10 -> 'K';
            default -> (char) ('0' + resto);
        };

        return esperado == Character.toUpperCase(run.charAt(run.length() - 1));
    }
}