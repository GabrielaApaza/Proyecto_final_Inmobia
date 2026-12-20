package pe.inmobiai.service;

import org.junit.jupiter.api.Test;
import pe.inmobiai.dto.SeguimientoDtos;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Consentimiento;
import pe.inmobiai.model.Conversacion;
import pe.inmobiai.model.MensajeConversacion;
import pe.inmobiai.model.Proyecto;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.ConsentimientoRepository;
import pe.inmobiai.repository.ConversacionRepository;
import pe.inmobiai.repository.MensajeConversacionRepository;
import pe.inmobiai.repository.ProyectoRepository;
import pe.inmobiai.repository.UsuarioRepository;

import java.util.List;
import java.util.ArrayList;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SeguimientoServiceTest {
    @Test
    void registersClientConsentAndFullConversationForAssignedAdvisor() {
        ClienteRepository clientes = mock(ClienteRepository.class);
        ProyectoRepository proyectos = mock(ProyectoRepository.class);
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        ConsentimientoRepository consentimientos = mock(ConsentimientoRepository.class);

        Proyecto proyecto = Proyecto.builder().id(3L).nombre("El Naranjal").build();
        Usuario asesor = Usuario.builder()
                .id(2L)
                .rol(Usuario.Rol.ASESOR)
                .whatsappActivo(true)
                .build();
        when(proyectos.findAll()).thenReturn(List.of(proyecto));
        when(usuarios.findAll()).thenReturn(List.of(asesor));
        when(clientes.save(any(Cliente.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(conversaciones.save(any(Conversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        List<MensajeConversacion> savedMessages = new ArrayList<>();
        when(mensajes.saveAll(anyList())).thenAnswer(invocation -> {
            savedMessages.addAll(invocation.getArgument(0));
            return savedMessages;
        });

        SeguimientoService service = new SeguimientoService(
                clientes, proyectos, usuarios, conversaciones, mensajes, consentimientos
        );
        SeguimientoDtos.SolicitudAsesor solicitud = new SeguimientoDtos.SolicitudAsesor(
                "Gabriela Demo",
                "987 654 321",
                "El Naranjal",
                true,
                List.of(
                        new SeguimientoDtos.Mensaje("usuario", "Busco un lote amplio."),
                        new SeguimientoDtos.Mensaje("asistente", "El Naranjal tiene lotes amplios.")
                )
        );

        SeguimientoDtos.SolicitudRegistrada resultado = service.registrar(solicitud);

        assertTrue(resultado.registrada());
        assertTrue(resultado.asesorAsignado());
        var clientCaptor = org.mockito.ArgumentCaptor.forClass(Cliente.class);
        verify(clientes).save(clientCaptor.capture());
        assertEquals("+51987654321", clientCaptor.getValue().getTelefono());
        assertEquals("El Naranjal", clientCaptor.getValue().getProyectoInteres().getNombre());
        assertEquals(asesor, clientCaptor.getValue().getAsesor());

        var consentCaptor = org.mockito.ArgumentCaptor.forClass(Consentimiento.class);
        verify(consentimientos).save(consentCaptor.capture());
        assertEquals("DATOS_PERSONALES", consentCaptor.getValue().getTipo());
        assertEquals(Boolean.TRUE, consentCaptor.getValue().getOtorgado());

        var conversationCaptor = org.mockito.ArgumentCaptor.forClass(Conversacion.class);
        verify(conversaciones).save(conversationCaptor.capture());
        assertEquals("CHAT_IA", conversationCaptor.getValue().getCanal());
        assertEquals("PENDIENTE", conversationCaptor.getValue().getEstado());
        assertEquals(asesor, conversationCaptor.getValue().getUsuario());

        verify(mensajes).saveAll(anyList());
        assertEquals(2, savedMessages.size());
        assertEquals("CLIENTE", savedMessages.get(0).getAutorTipo());
        assertEquals("IA", savedMessages.get(1).getAutorTipo());
    }

    @Test
    void recordsRequestWithoutClaimingAnAdvisorWasAssigned() {
        ClienteRepository clientes = mock(ClienteRepository.class);
        ProyectoRepository proyectos = mock(ProyectoRepository.class);
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        ConsentimientoRepository consentimientos = mock(ConsentimientoRepository.class);

        when(usuarios.findAll()).thenReturn(List.of());
        when(clientes.save(any(Cliente.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(conversaciones.save(any(Conversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(mensajes.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        SeguimientoService service = new SeguimientoService(
                clientes, proyectos, usuarios, conversaciones, mensajes, consentimientos
        );
        SeguimientoDtos.SolicitudAsesor solicitud = new SeguimientoDtos.SolicitudAsesor(
                "Cliente Demo",
                "+51 987 654 321",
                null,
                true,
                List.of(new SeguimientoDtos.Mensaje("usuario", "Quiero hablar con un asesor."))
        );

        SeguimientoDtos.SolicitudRegistrada resultado = service.registrar(solicitud);

        assertTrue(resultado.registrada());
        assertFalse(resultado.asesorAsignado());
        verify(consentimientos).save(any(Consentimiento.class));
    }
}
