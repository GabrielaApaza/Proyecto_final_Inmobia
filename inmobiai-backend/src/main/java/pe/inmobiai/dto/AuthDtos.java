package pe.inmobiai.dto;

public class AuthDtos {
    public record LoginRequest(String email, String password) {}

    public record RegisterRequest(
            String nombre,
            String email,
            String password,
            String rol,
            String codigoPersonal,
            String whatsappNumero
    ) {}

    public record AuthResponse(
            String token,
            Long id,
            String nombre,
            String email,
            String rol,
            String whatsappNumero
    ) {}
}
