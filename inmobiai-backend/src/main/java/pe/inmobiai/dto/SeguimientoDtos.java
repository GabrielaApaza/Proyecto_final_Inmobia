package pe.inmobiai.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class SeguimientoDtos {
    private SeguimientoDtos() {}

    public record SolicitudAsesor(
            @NotBlank @Size(max = 120) String nombre,
            @NotBlank
            @Pattern(regexp = "^(?:\\+?51\\s*)?9(?:[\\s-]?\\d){8}$")
            String telefono,
            @Size(max = 120) String proyecto,
            @AssertTrue boolean consentimiento,
            @NotEmpty @Size(max = 100) List<@Valid Mensaje> mensajes
    ) {}

    public record Mensaje(
            @NotBlank @Pattern(regexp = "usuario|asistente") String rol,
            @NotBlank @Size(max = 5000) String contenido
    ) {}

    public record SolicitudRegistrada(boolean registrada, boolean asesorAsignado) {}
}
