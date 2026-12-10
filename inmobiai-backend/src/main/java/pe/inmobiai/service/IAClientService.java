package pe.inmobiai.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import pe.inmobiai.dto.ScoreIADto;
import pe.inmobiai.model.Cliente;

/**
 * Cliente REST hacia el microservicio de Inteligencia Artificial (FastAPI).
 * Todas las capacidades de IA (scoring, recomendación, análisis de conversación,
 * copiloto comercial) viven en un servicio Python independiente y se consumen
 * aquí vía HTTP, manteniendo el backend Java desacoplado del stack de ML.
 */
@Service
public class IAClientService {

    private final RestClient restClient;

    public IAClientService(@Value("${inmobiai.ai-service.base-url}") String aiServiceBaseUrl) {
        this.restClient = RestClient.builder().baseUrl(aiServiceBaseUrl).build();
    }

    public ScoreIADto calcularScore(Cliente cliente) {
        return restClient.post()
                .uri("/api/v1/score-cliente")
                .body(new ScoreClienteRequest(
                        cliente.getId(),
                        cliente.getPresupuesto(),
                        cliente.getOrigen().name(),
                        cliente.getEtapa().name()
                ))
                .retrieve()
                .body(ScoreIADto.class);
    }

    private record ScoreClienteRequest(
            Long clienteId,
            java.math.BigDecimal presupuesto,
            String origen,
            String etapa
    ) {}
}
