package pe.inmobiai.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.UsuarioRepository;
import pe.inmobiai.service.IAClientService;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ClienteControllerTest {
    private ClienteRepository clientes;
    private UsuarioRepository usuarios;
    private ClienteController controller;

    @BeforeEach
    void setUp() {
        clientes = mock(ClienteRepository.class);
        usuarios = mock(UsuarioRepository.class);
        controller = new ClienteController(clientes, usuarios, mock(IAClientService.class));
    }

    @Test
    void advisorListsOnlyClientsAssignedToTheirAccount() {
        Authentication advisorAuth = authentication("ana@example.com", "ROLE_ASESOR");
        when(clientes.findByAsesor_EmailIgnoreCase("ana@example.com")).thenReturn(List.of());

        assertEquals(List.of(), controller.listar(advisorAuth));

        verify(clientes).findByAsesor_EmailIgnoreCase("ana@example.com");
        verify(clientes, never()).findAll();
    }

    @Test
    void advisorCannotOpenAnotherAdvisorsClient() {
        Authentication advisorAuth = authentication("ana@example.com", "ROLE_ASESOR");
        Cliente client = Cliente.builder()
                .asesor(Usuario.builder().email("otro@example.com").build())
                .build();
        when(clientes.findById(8L)).thenReturn(Optional.of(client));

        var response = controller.obtener(8L, advisorAuth);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
    }

    @Test
    void advisorCreatedClientIsAssignedToAuthenticatedAdvisor() {
        Authentication advisorAuth = authentication("ana@example.com", "ROLE_ASESOR");
        Usuario advisor = Usuario.builder().email("ana@example.com").rol(Usuario.Rol.ASESOR).build();
        Cliente client = Cliente.builder()
                .asesor(Usuario.builder().email("otro@example.com").build())
                .build();
        when(usuarios.findByEmail("ana@example.com")).thenReturn(Optional.of(advisor));
        when(clientes.save(any(Cliente.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Cliente created = controller.crear(client, advisorAuth);

        assertSame(advisor, created.getAsesor());
        verify(clientes).save(any(Cliente.class));
    }

    private Authentication authentication(String email, String role) {
        return new UsernamePasswordAuthenticationToken(
                email,
                "",
                List.of(new SimpleGrantedAuthority(role))
        );
    }
}
