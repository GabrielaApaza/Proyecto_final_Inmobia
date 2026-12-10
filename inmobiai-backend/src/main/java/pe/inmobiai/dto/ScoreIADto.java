package pe.inmobiai.dto;

import java.util.List;

/**
 * Contrato de respuesta del microservicio de IA (FastAPI) para el cálculo
 * de lead scoring. Ver /score-cliente en inmobiai-ai-service.
 */
public record ScoreIADto(
        Long clienteId,
        int score,
        String nivel,          // ALTA | MEDIA | BAJA
        String explicacion,
        List<String> objecionesDetectadas
) {}
