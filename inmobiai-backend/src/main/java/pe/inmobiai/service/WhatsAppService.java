package pe.inmobiai.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import pe.inmobiai.dto.WhatsAppDtos;
import pe.inmobiai.model.*;
import pe.inmobiai.repository.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

@Service
public class WhatsAppService {
    private final ClienteRepository clientes;
    private final UsuarioRepository usuarios;
    private final ConversacionRepository conversaciones;
    private final MensajeConversacionRepository mensajes;

    @Value("${inmobiai.whatsapp.meta.token:}")
    private String metaToken;

    @Value("${inmobiai.whatsapp.meta.app-secret:}")
    private String metaAppSecret;

    @Value("${inmobiai.whatsapp.meta.phone-number-id:}")
    private String metaPhoneNumberId;

    @Value("${inmobiai.whatsapp.meta.graph-api-version:v22.0}")
    private String metaGraphApiVersion;

    @Value("${inmobiai.whatsapp.meta.advisor-by-ad-id:}")
    private String advisorByAdId;

    @Value("${inmobiai.whatsapp.meta.advisor-by-phone-number-id:}")
    private String advisorByPhoneNumberId;

    @Value("${inmobiai.whatsapp.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${inmobiai.whatsapp.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${inmobiai.whatsapp.twilio.from:}")
    private String twilioFrom;

    public WhatsAppService(ClienteRepository clientes, UsuarioRepository usuarios,
                           ConversacionRepository conversaciones,
                           MensajeConversacionRepository mensajes) {
        this.clientes = clientes;
        this.usuarios = usuarios;
        this.conversaciones = conversaciones;
        this.mensajes = mensajes;
    }

    public void recibirMeta(Map<String, Object> payload) {
        for (MetaIncomingMessage incoming : flattenChanges(payload)) {
            procesarMensaje(
                    incoming.waId(),
                    incoming.externalId(),
                    incoming.content(),
                    incoming.contactName(),
                    incoming.phoneNumberId(),
                    incoming.referral()
            );
        }
    }

    public boolean verificarFirmaMeta(byte[] rawBody, String signature) {
        if (metaAppSecret == null || metaAppSecret.isBlank()
                || signature == null || !signature.startsWith("sha256=")) {
            return false;
        }

        String receivedHash = signature.substring("sha256=".length());
        if (!receivedHash.matches("(?i)[0-9a-f]{64}")) return false;

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(metaAppSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expectedHash = HexFormat.of().formatHex(mac.doFinal(rawBody)).getBytes(StandardCharsets.US_ASCII);
            byte[] providedHash = receivedHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII);
            return MessageDigest.isEqual(expectedHash, providedHash);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("No se pudo validar la firma del webhook Meta.", ex);
        }
    }

    private List<MetaIncomingMessage> flattenChanges(Map<String, Object> payload) {
        List<MetaIncomingMessage> messagesFound = new ArrayList<>();
        Object entriesValue = payload.get("entry");
        if (!(entriesValue instanceof List<?> entries)) return messagesFound;

        for (Object entryValue : entries) {
            if (!(entryValue instanceof Map<?, ?> entryMap)) continue;
            Object changesValue = entryMap.get("changes");
            if (!(changesValue instanceof List<?> changes)) continue;

            for (Object changeValue : changes) {
                if (!(changeValue instanceof Map<?, ?> changeMap)) continue;
                Object valueValue = changeMap.get("value");
                if (!(valueValue instanceof Map<?, ?> value)) continue;
                Map<?, ?> metadata = value.get("metadata") instanceof Map<?, ?> valueMetadata
                        ? valueMetadata : Map.of();
                String phoneNumberId = stringValue(metadata.get("phone_number_id"));
                String contactName = contactName(value.get("contacts"));
                Object messagesValue = value.get("messages");
                if (!(messagesValue instanceof List<?> messages)) continue;

                for (Object messageValue : messages) {
                    if (!(messageValue instanceof Map<?, ?> messageMap)) continue;
                    String externalId = stringValue(messageMap.get("id"));
                    String waId = stringValue(messageMap.get("from"));
                    if (waId.isBlank()) continue;
                    Object textValue = messageMap.get("text");
                    String contenido = "[mensaje multimedia]";
                    if (textValue instanceof Map<?, ?> text && text.get("body") != null) {
                        contenido = String.valueOf(text.get("body"));
                    }
                    Map<String, Object> referral = messageMap.get("referral") instanceof Map<?, ?> rawReferral
                            ? stringKeyedMap(rawReferral) : Map.of();
                    messagesFound.add(new MetaIncomingMessage(
                            waId, externalId, contenido, contactName, phoneNumberId, referral
                    ));
                }
            }
        }
        return messagesFound;
    }

    public void recibirTwilio(String waId, String externalId, String contenido) {
        procesarMensaje(waId, externalId, contenido, null, null, Map.of());
    }

    public List<WhatsAppDtos.ConversationResponse> listarConversaciones(
            String emailUsuario,
            boolean puedeVerTodas
    ) {
        return conversaciones.findByCanalInOrderByUltimaActividadDesc(List.of("WHATSAPP", "CHAT_IA")).stream()
                .filter(conversacion -> !"ARCHIVADA".equals(conversacion.getEstado()))
                .filter(conversacion -> puedeVerTodas || esAsesorAsignado(conversacion, emailUsuario))
                .map(this::convertirConversacion)
                .toList();
    }

    private boolean esAsesorAsignado(Conversacion conversacion, String emailUsuario) {
        return conversacion.getUsuario() != null
                && conversacion.getUsuario().getEmail() != null
                && conversacion.getUsuario().getEmail().equalsIgnoreCase(emailUsuario);
    }

    private WhatsAppDtos.ConversationResponse convertirConversacion(Conversacion conversacion) {
        List<MensajeConversacion> conversationMessages =
                mensajes.findByConversacion_IdOrderByCreadoEnAsc(conversacion.getId());
        Map<?, ?> referral = conversationMessages.stream()
                .map(MensajeConversacion::getMetadata)
                .filter(Objects::nonNull)
                .map(metadata -> metadata.get("referral"))
                .filter(Map.class::isInstance)
                .map(Map.class::cast)
                .findFirst()
                .orElse(Map.of());
        Cliente cliente = conversacion.getCliente();

        return new WhatsAppDtos.ConversationResponse(
                conversacion.getId(),
                cliente == null ? null : cliente.getId(),
                conversacion.getCanal(),
                cliente == null ? "Contacto WhatsApp" : cliente.getNombre(),
                cliente == null ? "" : cliente.getTelefono(),
                conversacion.getUsuario() == null ? null : conversacion.getUsuario().getNombre(),
                conversacion.getEstado(),
                conversacion.getUltimaActividad(),
                stringValue(referral.get("source_id")),
                stringValue(referral.get("headline")),
                stringValue(referral.get("body")),
                stringValue(referral.get("source_url")),
                conversationMessages.stream()
                        .map(message -> new WhatsAppDtos.MessageResponse(
                                message.getId(),
                                message.getAutorTipo(),
                                message.getContenido(),
                                message.getCreadoEn()
                        ))
                        .toList()
        );
    }

    private void procesarMensaje(
            String sender,
            String externalId,
            String content,
            String contactName,
            String phoneNumberId,
            Map<String, Object> referral
    ) {
        String waId = normalizePhone(sender);
        if (externalId == null || externalId.isBlank()) externalId = UUID.randomUUID().toString();

        Optional<Cliente> existente = clientes.findByWhatsappId(waId);
        Cliente cliente = existente.orElseGet(() -> clientes.findByTelefono(waId).orElseGet(() ->
                Cliente.builder()
                        .nombre(contactName == null || contactName.isBlank() ? "Contacto WhatsApp " + waId : contactName)
                        .telefono(waId)
                        .whatsappId(waId)
                        .origen(Cliente.OrigenLead.WHATSAPP)
                        .etapa(Cliente.EtapaComercial.PROSPECTO)
                        .build()));
        if (externalId.equals(cliente.getUltimoMensajeExternoId())) return;

        cliente.setWhatsappId(waId);
        cliente.setUltimoMensajeExternoId(externalId);
        cliente.setUltimaInteraccion(Instant.now());
        if (cliente.getAsesor() == null) {
            cliente.setAsesor(asignarAsesor(
                    waId,
                    stringValue(referral.get("source_id")),
                    phoneNumberId
            ));
        }
        clientes.save(cliente);

        Conversacion conversacion = conversaciones
                .findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(cliente, "ARCHIVADA")
                .orElseGet(() -> Conversacion.builder()
                        .cliente(cliente)
                        .usuario(cliente.getAsesor())
                        .canal("WHATSAPP")
                        .estado("ABIERTA")
                        .asunto("Conversación WhatsApp")
                        .build());
        conversacion.setUsuario(cliente.getAsesor());
        conversacion.setUltimaActividad(Instant.now());
        conversacion = conversaciones.save(conversacion);

        Map<String, Object> messageMetadata = new HashMap<>();
        messageMetadata.put("provider", "META");
        messageMetadata.put("externalId", externalId);
        messageMetadata.put("whatsappId", waId);
        if (phoneNumberId != null && !phoneNumberId.isBlank()) messageMetadata.put("phoneNumberId", phoneNumberId);
        if (!referral.isEmpty()) messageMetadata.put("referral", referral);

        mensajes.save(MensajeConversacion.builder()
                .conversacion(conversacion)
                .autorTipo("CLIENTE")
                .contenido(content)
                .metadata(messageMetadata)
                .build());
    }

    private Usuario asignarAsesor(String waId, String adId, String phoneNumberId) {
        Usuario mappedAdvisor = buscarAsesorConfigurado(advisorByAdId, adId);
        if (mappedAdvisor != null) return mappedAdvisor;

        mappedAdvisor = buscarAsesorConfigurado(advisorByPhoneNumberId, phoneNumberId);
        if (mappedAdvisor != null) return mappedAdvisor;

        List<Usuario> asesores = usuarios.findAll().stream()
                .filter(usuario -> usuario.getRol() == Usuario.Rol.ASESOR)
                .filter(usuario -> Boolean.TRUE.equals(usuario.getWhatsappActivo()))
                .toList();
        if (asesores.isEmpty()) return null;
        int indice = Math.floorMod(waId.hashCode(), asesores.size());
        return asesores.get(indice);
    }

    private Usuario buscarAsesorConfigurado(String assignments, String key) {
        if (key == null || key.isBlank() || assignments == null || assignments.isBlank()) return null;
        for (String assignment : assignments.split(",")) {
            String[] parts = assignment.trim().split("=", 2);
            if (parts.length != 2 || !parts[0].trim().equals(key)) continue;
            Usuario mappedAdvisor = usuarios.findByEmail(parts[1].trim().toLowerCase()).orElse(null);
            if (mappedAdvisor != null
                    && mappedAdvisor.getRol() == Usuario.Rol.ASESOR
                    && Boolean.TRUE.equals(mappedAdvisor.getWhatsappActivo())) {
                return mappedAdvisor;
            }
        }
        return null;
    }

    private String contactName(Object contactsValue) {
        if (!(contactsValue instanceof List<?> contacts) || contacts.isEmpty()) return null;
        Object firstContact = contacts.get(0);
        if (!(firstContact instanceof Map<?, ?> contact)) return null;
        Object profileValue = contact.get("profile");
        if (!(profileValue instanceof Map<?, ?> profile)) return null;
        return stringValue(profile.get("name"));
    }

    private String stringValue(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private Map<String, Object> stringKeyedMap(Map<?, ?> source) {
        Map<String, Object> result = new LinkedHashMap<>();
        source.forEach((key, value) -> {
            if (key instanceof String stringKey && value != null) result.put(stringKey, value);
        });
        return result;
    }

    private record MetaIncomingMessage(
            String waId,
            String externalId,
            String content,
            String contactName,
            String phoneNumberId,
            Map<String, Object> referral
    ) {}

    public String enviar(Long clienteId, String contenido, String emailUsuario, boolean puedeEnviarATodos) {
        if (contenido == null || contenido.isBlank() || contenido.length() > 4096) {
            throw new IllegalArgumentException("El mensaje debe tener entre 1 y 4096 caracteres.");
        }
        Cliente cliente = clientes.findById(clienteId)
                .orElseThrow(() -> new NoSuchElementException("Cliente no encontrado"));
        if (!puedeEnviarATodos && (cliente.getAsesor() == null
                || !emailUsuario.equalsIgnoreCase(cliente.getAsesor().getEmail()))) {
            throw new AccessDeniedException("Solo puedes responder a clientes asignados a tu cartera.");
        }
        String destino = normalizePhone(cliente.getWhatsappId() != null ? cliente.getWhatsappId() : cliente.getTelefono());

        if (metaToken != null && !metaToken.isBlank()) {
            String phoneNumberId = resolverMetaPhoneNumberId(cliente);
            if (phoneNumberId.isBlank()) {
                throw new IllegalStateException(
                        "No se encontró el Phone Number ID de WhatsApp para esta conversación."
                );
            }
            String apiVersion = metaGraphApiVersion == null ? "" : metaGraphApiVersion.trim();
            if (!apiVersion.matches("v\\d+\\.\\d+")) {
                throw new IllegalStateException("La versión de Meta Graph API no está configurada correctamente.");
            }
            Map<String, Object> body = Map.of(
                    "messaging_product", "whatsapp",
                    "to", destino,
                    "type", "text",
                    "text", Map.of("body", contenido));
            RestClient client = RestClient.create();
            ResponseEntity<Map> response = client.post()
                    .uri("https://graph.facebook.com/" + apiVersion + "/" + phoneNumberId + "/messages")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + metaToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toEntity(Map.class);
            registrarSalida(cliente, destino, contenido, "META");
            return String.valueOf(response.getStatusCode().value());
        }
        if (!twilioAccountSid.isBlank() && !twilioAuthToken.isBlank()) {
            String form = "To=whatsapp:" + destino + "&From=" + URLEncoder.encode(twilioFrom, StandardCharsets.UTF_8)
                    + "&Body=" + URLEncoder.encode(contenido, StandardCharsets.UTF_8);
            RestClient client = RestClient.create();
            ResponseEntity<String> response = client.post()
                    .uri("https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid + "/Messages.json")
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + Base64.getEncoder()
                            .encodeToString((twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8)))
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .toEntity(String.class);
            registrarSalida(cliente, destino, contenido, "TWILIO");
            return String.valueOf(response.getStatusCode().value());
        }
        throw new IllegalStateException("WhatsApp no configurado");
    }

    String resolverMetaPhoneNumberId(Cliente cliente) {
        Optional<Conversacion> conversacion = conversaciones
                .findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(cliente, "ARCHIVADA");
        if (conversacion.isPresent()) {
            List<MensajeConversacion> historial =
                    mensajes.findByConversacion_IdOrderByCreadoEnAsc(conversacion.get().getId());
            for (int index = historial.size() - 1; index >= 0; index--) {
                MensajeConversacion mensaje = historial.get(index);
                Map<String, Object> metadata = mensaje.getMetadata();
                if (!"CLIENTE".equals(mensaje.getAutorTipo()) || metadata == null
                        || !"META".equals(metadata.get("provider"))) {
                    continue;
                }
                Object phoneNumberId = metadata.get("phoneNumberId");
                if (phoneNumberId instanceof String id && !id.isBlank()) return id;
            }
        }
        return metaPhoneNumberId == null ? "" : metaPhoneNumberId.trim();
    }

    private void registrarSalida(Cliente cliente, String destino, String contenido, String provider) {
        Conversacion conversacion = conversaciones
                .findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(cliente, "ARCHIVADA")
                .orElseGet(() -> Conversacion.builder()
                        .cliente(cliente)
                        .usuario(cliente.getAsesor())
                        .canal("WHATSAPP")
                        .estado("ABIERTA")
                        .asunto("Conversación WhatsApp")
                        .build());
        conversacion = conversaciones.save(conversacion);
        mensajes.save(MensajeConversacion.builder()
                .conversacion(conversacion)
                .autorUsuario(cliente.getAsesor())
                .autorTipo("USUARIO")
                .contenido(contenido)
                .metadata(Map.of("provider", provider, "destination", destino))
                .build());
    }

    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replace("whatsapp:", "").replaceAll("[^0-9]", "");
        if (digits.startsWith("51") || digits.startsWith("00")) return digits.replaceFirst("^00", "");
        if (!digits.startsWith("51") && digits.length() == 9) return "51" + digits;
        return digits;
    }
}
