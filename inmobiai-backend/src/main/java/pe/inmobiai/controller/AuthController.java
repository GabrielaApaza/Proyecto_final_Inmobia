package pe.inmobiai.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import pe.inmobiai.config.JwtService;
import pe.inmobiai.dto.AuthDtos;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.UsuarioRepository;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${inmobiai.staff.advisor-invite-code:}")
    private String advisorInviteCode;

    public AuthController(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthDtos.LoginRequest request) {
        if (request.email() == null || request.password() == null) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "Correo y contraseña requeridos."));
        }
        var usuario = usuarios.findByEmail(request.email().trim().toLowerCase()).orElse(null);
        if (usuario == null || !passwordEncoder.matches(request.password(), usuario.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Correo o contraseña incorrectos."));
        }
        return ResponseEntity.ok(authResponse(usuario));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthDtos.RegisterRequest request) {
        if (request.nombre() == null || request.nombre().isBlank()
                || request.email() == null || request.email().isBlank()
                || request.password() == null || request.password().length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "Completa los datos y usa una contraseña de al menos 6 caracteres."));
        }

        String email = request.email().trim().toLowerCase();
        if (usuarios.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("mensaje", "Ya existe una cuenta con ese correo."));
        }

        Usuario.Rol rol;
        try {
            rol = Usuario.Rol.valueOf(request.rol());
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "El rol solicitado no es válido."));
        }
        if (rol == Usuario.Rol.GERENTE || rol == Usuario.Rol.ADMINISTRADOR) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("mensaje", "Las cuentas de gerencia y administración deben ser creadas por un administrador."));
        }
        if (rol == Usuario.Rol.ASESOR) {
            if (advisorInviteCode == null || advisorInviteCode.isBlank()
                    || !advisorInviteCode.equals(request.codigoPersonal())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("mensaje", "El código de invitación del asesor no está configurado o no es válido."));
            }
        }

        if (rol == Usuario.Rol.ASESOR) {
            String numero = normalizarWhatsApp(request.whatsappNumero());
            if (numero == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("mensaje", "El asesor debe registrar su número de WhatsApp con código de país."));
            }
        }

        Usuario usuario = Usuario.builder()
                .nombre(request.nombre().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(request.password()))
                .rol(rol)
                .whatsappNumero(rol == Usuario.Rol.ASESOR ? normalizarWhatsApp(request.whatsappNumero()) : null)
                .whatsappActivo(rol == Usuario.Rol.ASESOR)
                .build();
        usuarios.save(usuario);
        return ResponseEntity.status(HttpStatus.CREATED).body(authResponse(usuario));
    }

    private AuthDtos.AuthResponse authResponse(Usuario usuario) {
        return new AuthDtos.AuthResponse(
                jwtService.generar(usuario),
                usuario.getId(),
                usuario.getNombre(),
                usuario.getEmail(),
                usuario.getRol().name(),
                usuario.getWhatsappNumero());
    }

    private String normalizarWhatsApp(String numero) {
        if (numero == null) return null;
        String digits = numero.replaceAll("[^0-9]", "");
        if (digits.length() == 9) digits = "51" + digits;
        if (digits.length() < 10 || digits.length() > 15) return null;
        return digits;
    }
}
