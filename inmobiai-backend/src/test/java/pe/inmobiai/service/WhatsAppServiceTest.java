package pe.inmobiai.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Conversacion;
import pe.inmobiai.model.MensajeConversacion;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.ConversacionRepository;
import pe.inmobiai.repository.MensajeConversacionRepository;
import pe.inmobiai.repository.UsuarioRepository;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WhatsAppServiceTest {
    @Test
    void verifiesMetaWebhookSignatureAndFailsClosedWithoutSecret() throws Exception {
        WhatsAppService service = new WhatsAppService(
                mock(ClienteRepository.class),
                mock(UsuarioRepository.class),
                mock(ConversacionRepository.class),
                mock(MensajeConversacionRepository.class)
        );
        ReflectionTestUtils.setField(service, "metaAppSecret", "test-app-secret");
        byte[] rawBody = "{\"object\":\"whatsapp_business_account\"}".getBytes(StandardCharsets.UTF_8);
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("test-app-secret".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String signature = "sha256=" + HexFormat.of().formatHex(mac.doFinal(rawBody));

        assertTrue(service.verificarFirmaMeta(rawBody, signature));
        assertFalse(service.verificarFirmaMeta(rawBody, "sha256=" + "0".repeat(64)));

        ReflectionTestUtils.setField(service, "metaAppSecret", "");
        assertFalse(service.verificarFirmaMeta(rawBody, signature));
    }

    @Test
    void assignsClickToWhatsAppLeadToAdvisorConfiguredForAdAndStoresReferral() {
        ClienteRepository clientes = mock(ClienteRepository.class);
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        WhatsAppService service = new WhatsAppService(clientes, usuarios, conversaciones, mensajes);
        ReflectionTestUtils.setField(service, "advisorByAdId", "ad-123=ana@araca.com");

        Usuario advisor = Usuario.builder()
                .id(7L)
                .nombre("Ana Asesora")
                .email("ana@araca.com")
                .rol(Usuario.Rol.ASESOR)
                .whatsappActivo(true)
                .build();
        when(usuarios.findByEmail("ana@araca.com")).thenReturn(Optional.of(advisor));
        when(clientes.findByWhatsappId("51987654321")).thenReturn(Optional.empty());
        when(clientes.findByTelefono("51987654321")).thenReturn(Optional.empty());
        when(clientes.save(any(Cliente.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(conversaciones.findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(any(Cliente.class), anyString()))
                .thenReturn(Optional.empty());
        when(conversaciones.save(any(Conversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(mensajes.save(any(MensajeConversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Map<String, Object> referral = Map.of(
                "source_type", "ad",
                "source_id", "ad-123",
                "source_url", "https://fb.me/example",
                "headline", "Lotes en La Joya",
                "ctwa_clid", "click-id"
        );
        Map<String, Object> message = Map.of(
                "from", "987654321",
                "id", "wamid.abc123",
                "type", "text",
                "text", Map.of("body", "Hola, quiero información"),
                "referral", referral
        );
        Map<String, Object> changeValue = Map.of(
                "metadata", Map.of("phone_number_id", "business-phone-id"),
                "contacts", List.of(Map.of("profile", Map.of("name", "Cliente de campaña"))),
                "messages", List.of(message)
        );
        Map<String, Object> payload = Map.of(
                "entry", List.of(Map.of(
                        "changes", List.of(Map.of("value", changeValue))
                ))
        );

        service.recibirMeta(payload);

        var clientCaptor = org.mockito.ArgumentCaptor.forClass(Cliente.class);
        verify(clientes).save(clientCaptor.capture());
        assertSame(advisor, clientCaptor.getValue().getAsesor());
        assertEquals("Cliente de campaña", clientCaptor.getValue().getNombre());

        var messageCaptor = org.mockito.ArgumentCaptor.forClass(MensajeConversacion.class);
        verify(mensajes).save(messageCaptor.capture());
        assertEquals("Hola, quiero información", messageCaptor.getValue().getContenido());
        assertEquals(referral, messageCaptor.getValue().getMetadata().get("referral"));
        assertEquals("business-phone-id", messageCaptor.getValue().getMetadata().get("phoneNumberId"));
    }

    @Test
    void assignsEachMetaPhoneNumberToItsAdvisorWhenAdReferralIsMissing() {
        ClienteRepository clientes = mock(ClienteRepository.class);
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        WhatsAppService service = new WhatsAppService(clientes, usuarios, conversaciones, mensajes);
        ReflectionTestUtils.setField(
                service,
                "advisorByPhoneNumberId",
                "phone-id-ana=ana@araca.com,phone-id-camila=camila@araca.com"
        );

        Usuario ana = Usuario.builder()
                .email("ana@araca.com")
                .rol(Usuario.Rol.ASESOR)
                .whatsappActivo(true)
                .build();
        Usuario camila = Usuario.builder()
                .email("camila@araca.com")
                .rol(Usuario.Rol.ASESOR)
                .whatsappActivo(true)
                .build();
        when(usuarios.findByEmail("ana@araca.com")).thenReturn(Optional.of(ana));
        when(usuarios.findByEmail("camila@araca.com")).thenReturn(Optional.of(camila));
        when(usuarios.findAll()).thenReturn(List.of(ana, camila));
        when(clientes.findByWhatsappId(anyString())).thenReturn(Optional.empty());
        when(clientes.findByTelefono(anyString())).thenReturn(Optional.empty());
        when(clientes.save(any(Cliente.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(conversaciones.findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(
                any(Cliente.class), anyString())).thenReturn(Optional.empty());
        when(conversaciones.save(any(Conversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(mensajes.save(any(MensajeConversacion.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.recibirMeta(metaPayload("phone-id-ana", "987654321", "wamid.ana", "Cliente de Ana"));
        service.recibirMeta(metaPayload("phone-id-camila", "987654322", "wamid.camila", "Cliente de Camila"));

        var clientCaptor = org.mockito.ArgumentCaptor.forClass(Cliente.class);
        verify(clientes, org.mockito.Mockito.times(2)).save(clientCaptor.capture());
        assertSame(ana, clientCaptor.getAllValues().get(0).getAsesor());
        assertSame(camila, clientCaptor.getAllValues().get(1).getAsesor());
    }

    @Test
    void includesWebChatRequestsInTheTeamInbox() {
        Cliente cliente = Cliente.builder()
                .id(10L)
                .nombre("Cliente de chat")
                .telefono("+51987654321")
                .build();
        Conversacion conversacion = Conversacion.builder()
                .id(20L)
                .cliente(cliente)
                .canal("CHAT_IA")
                .estado("PENDIENTE")
                .build();
        MensajeConversacion message = MensajeConversacion.builder()
                .id(30L)
                .conversacion(conversacion)
                .autorTipo("CLIENTE")
                .contenido("Busco un lote amplio.")
                .metadata(Map.of())
                .build();
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        WhatsAppService service = new WhatsAppService(
                mock(ClienteRepository.class),
                mock(UsuarioRepository.class),
                conversaciones,
                mensajes
        );
        when(conversaciones.findByCanalInOrderByUltimaActividadDesc(List.of("WHATSAPP", "CHAT_IA")))
                .thenReturn(List.of(conversacion));
        when(mensajes.findByConversacion_IdOrderByCreadoEnAsc(20L)).thenReturn(List.of(message));

        var result = service.listarConversaciones("gerencia@example.com", true);

        assertEquals(1, result.size());
        assertEquals("CHAT_IA", result.get(0).channel());
        assertEquals("Cliente de chat", result.get(0).clientName());
        assertEquals("Busco un lote amplio.", result.get(0).messages().get(0).content());
    }

    @Test
    void resolvesMetaReplyNumberFromTheIncomingConversation() {
        Cliente cliente = Cliente.builder().id(10L).build();
        Conversacion conversacion = Conversacion.builder().id(20L).cliente(cliente).build();
        MensajeConversacion incoming = MensajeConversacion.builder()
                .autorTipo("CLIENTE")
                .metadata(Map.of("provider", "META", "phoneNumberId", "phone-id-camila"))
                .build();
        ConversacionRepository conversaciones = mock(ConversacionRepository.class);
        MensajeConversacionRepository mensajes = mock(MensajeConversacionRepository.class);
        WhatsAppService service = new WhatsAppService(
                mock(ClienteRepository.class),
                mock(UsuarioRepository.class),
                conversaciones,
                mensajes
        );
        ReflectionTestUtils.setField(service, "metaPhoneNumberId", "phone-id-default");
        when(conversaciones.findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(cliente, "ARCHIVADA"))
                .thenReturn(Optional.of(conversacion));
        when(mensajes.findByConversacion_IdOrderByCreadoEnAsc(20L)).thenReturn(List.of(incoming));

        assertEquals("phone-id-camila", service.resolverMetaPhoneNumberId(cliente));
    }

    private Map<String, Object> metaPayload(String phoneNumberId, String sender, String messageId, String name) {
        Map<String, Object> message = Map.of(
                "from", sender,
                "id", messageId,
                "type", "text",
                "text", Map.of("body", "Hola")
        );
        Map<String, Object> value = Map.of(
                "metadata", Map.of("phone_number_id", phoneNumberId),
                "contacts", List.of(Map.of("profile", Map.of("name", name))),
                "messages", List.of(message)
        );
        return Map.of("entry", List.of(Map.of("changes", List.of(Map.of("value", value)))));
    }
}
