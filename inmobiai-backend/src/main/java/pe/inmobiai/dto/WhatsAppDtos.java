package pe.inmobiai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class WhatsAppDtos {
    private WhatsAppDtos() {}

    public record MessageResponse(
            Long id,
            String authorType,
            String content,
            Instant createdAt
    ) {}

    public record ConversationResponse(
            Long id,
            Long clientId,
            String channel,
            String clientName,
            String phone,
            String advisorName,
            String status,
            Instant lastActivity,
            String adId,
            String adHeadline,
            String adText,
            String adUrl,
            List<MessageResponse> messages
    ) {}

    public record SendMessageRequest(
            @NotBlank @Size(max = 4096) String message
    ) {}
}
