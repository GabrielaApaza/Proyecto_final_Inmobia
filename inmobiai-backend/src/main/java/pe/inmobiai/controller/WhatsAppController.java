package pe.inmobiai.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import pe.inmobiai.dto.WhatsAppDtos;
import pe.inmobiai.service.WhatsAppService;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/whatsapp")
public class WhatsAppController {
    private final WhatsAppService whatsappService;
    private final ObjectMapper objectMapper;

    @Value("${inmobiai.whatsapp.meta.verify-token:}")
    private String metaVerifyToken;

    public WhatsAppController(WhatsAppService whatsappService, ObjectMapper objectMapper) {
        this.whatsappService = whatsappService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/webhook")
    public ResponseEntity<String> verificarMeta(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {
        if (metaVerifyToken == null || metaVerifyToken.isBlank()) {
            return ResponseEntity.status(503).body("Webhook verification is not configured");
        }
        if ("subscribe".equals(mode) && metaVerifyToken.equals(token)) {
            return ResponseEntity.ok(challenge);
        }
        return ResponseEntity.status(403).body("Forbidden");
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, Object>> recibirMeta(
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            @RequestBody byte[] rawBody) throws IOException {
        if (!whatsappService.verificarFirmaMeta(rawBody, signature)) {
            return ResponseEntity.status(401).body(Map.of("received", false, "error", "Invalid webhook signature"));
        }
        Map<String, Object> payload = objectMapper.readValue(rawBody, new TypeReference<>() {});
        whatsappService.recibirMeta(payload);
        return ResponseEntity.ok(Map.of("received", true));
    }

    @GetMapping("/conversations")
    public ResponseEntity<java.util.List<WhatsAppDtos.ConversationResponse>> listarConversaciones(
            Authentication authentication) {
        boolean puedeVerTodas = tieneRol(authentication, "ROLE_ADMINISTRADOR", "ROLE_GERENTE");
        return ResponseEntity.ok(
                whatsappService.listarConversaciones(authentication.getName(), puedeVerTodas)
        );
    }

    @PostMapping(value = "/twilio", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<String> recibirTwilio(
            @RequestParam("From") String from,
            @RequestParam(value = "MessageSid", required = false) String messageSid,
            @RequestParam(value = "Body", defaultValue = "") String body) {
        whatsappService.recibirTwilio(from, messageSid == null ? "twilio-" + System.nanoTime() : messageSid, body);
        return ResponseEntity.ok("<Response></Response>");
    }

    @PostMapping("/send/{clienteId}")
    public ResponseEntity<Map<String, Object>> enviar(
            @PathVariable Long clienteId,
            @Valid @RequestBody WhatsAppDtos.SendMessageRequest body,
            Authentication authentication) {
        boolean puedeEnviarATodos = tieneRol(authentication, "ROLE_ADMINISTRADOR", "ROLE_GERENTE");
        String status = whatsappService.enviar(
                clienteId, body.message().trim(), authentication.getName(), puedeEnviarATodos
        );
        return ResponseEntity.status(HttpStatus.OK).body(Map.of("sent", true, "providerStatus", status));
    }

    private boolean tieneRol(Authentication authentication, String... roles) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> java.util.Arrays.asList(roles).contains(authority.getAuthority()));
    }
}
