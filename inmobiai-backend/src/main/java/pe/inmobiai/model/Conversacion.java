package pe.inmobiai.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "conversaciones")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Conversacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    @ManyToOne
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Column(nullable = false)
    private String canal;

    @Column(nullable = false)
    private String estado;

    private String asunto;

    @Column(name = "ultima_actividad", nullable = false)
    private Instant ultimaActividad;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant creadoEn;

    @PrePersist
    void alCrear() {
        Instant ahora = Instant.now();
        if (creadoEn == null) creadoEn = ahora;
        if (ultimaActividad == null) ultimaActividad = ahora;
        if (estado == null) estado = "ABIERTA";
        if (canal == null) canal = "WHATSAPP";
    }

    @PreUpdate
    void alActualizar() {
        ultimaActividad = Instant.now();
    }
}
