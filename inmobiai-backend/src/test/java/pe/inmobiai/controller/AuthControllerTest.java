package pe.inmobiai.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import pe.inmobiai.config.JwtService;
import pe.inmobiai.dto.AuthDtos;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.UsuarioRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthControllerTest {
    private UsuarioRepository usuarios;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthController controller;

    @BeforeEach
    void setUp() {
        usuarios = mock(UsuarioRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        controller = new AuthController(usuarios, passwordEncoder, jwtService);
    }

    @Test
    void publicRegistrationCannotCreateManagerAccounts() {
        ReflectionTestUtils.setField(controller, "advisorInviteCode", "private-invite");

        var response = controller.register(new AuthDtos.RegisterRequest(
                "Manager", "manager@example.com", "password1", "GERENTE", "private-invite", null
        ));

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        verify(usuarios, never()).save(any(Usuario.class));
    }

    @Test
    void advisorRegistrationFailsWhenInviteCodeIsNotConfigured() {
        when(usuarios.findByEmail("ana@example.com")).thenReturn(Optional.empty());

        var response = controller.register(new AuthDtos.RegisterRequest(
                "Ana", "ana@example.com", "password1", "ASESOR", "anything", "+51 987 654 321"
        ));

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        verify(usuarios, never()).save(any(Usuario.class));
    }

    @Test
    void advisorRegistrationUsesConfiguredInviteAndNormalizesWhatsAppNumber() {
        ReflectionTestUtils.setField(controller, "advisorInviteCode", "private-invite");
        when(usuarios.findByEmail("ana@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("password1")).thenReturn("encoded");
        when(jwtService.generar(any(Usuario.class))).thenReturn("signed-jwt");
        when(usuarios.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = controller.register(new AuthDtos.RegisterRequest(
                "Ana", "ana@example.com", "password1", "ASESOR", "private-invite", "+51 987 654 321"
        ));

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        verify(usuarios).save(org.mockito.ArgumentMatchers.argThat(usuario ->
                usuario.getRol() == Usuario.Rol.ASESOR
                        && "51987654321".equals(usuario.getWhatsappNumero())
                        && Boolean.TRUE.equals(usuario.getWhatsappActivo())
        ));
    }
}
