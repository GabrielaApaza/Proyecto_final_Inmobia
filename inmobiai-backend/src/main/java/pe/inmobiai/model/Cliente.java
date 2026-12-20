package pe.inmobiai.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Representa un cliente o prospecto dentro del CRM.
 * El campo scoreIA guarda la prioridad de seguimiento (0-100) y se recalcula
 * cuando se registra una nueva interacción.
 */
@Entity
@Table(name = "clientes")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false)
    private String telefono;

    private String email;

    @Enumerated(EnumType.STRING)
    private OrigenLead origen;

    @ManyToOne
    @JoinColumn(name = "asesor_id")
    private Usuario asesor;

    @ManyToOne
    @JoinColumn(name = "proyecto_id")
    private Proyecto proyectoInteres;

    private BigDecimal presupuesto;

    @Enumerated(EnumType.STRING)
    private EtapaComercial etapa;

    // Prioridad de seguimiento calculada por el servicio de análisis.
    @Column(name = "score_ia")
    private Integer scoreIA;

    @Enumerated(EnumType.STRING)
    private NivelScore nivelScore;

    @Column(length = 1000)
    private String explicacionScore;

    @Column(updatable = false)
    private Instant creadoEn;

    private Instant ultimaInteraccion;

    @Column(name = "whatsapp_id")
    private String whatsappId;

    @JsonIgnore
    @Column(name = "ultimo_mensaje_externo_id")
    private String ultimoMensajeExternoId;

    /** Cuenta del portal vinculada por el equipo; no se expone en la API. */
    @JsonIgnore
    @Column(name = "usuario_id")
    private Long usuarioId;

    public enum OrigenLead { WHATSAPP, FORMULARIO_WEB, REFERIDO, LLAMADA, ASESOR_VIRTUAL }
    public enum EtapaComercial { PROSPECTO, CONTACTADO, VISITA_AGENDADA, RESERVA, CLIENTE }
    public enum NivelScore { ALTA, MEDIA, BAJA }

    @PrePersist
    void alCrear() {
        this.creadoEn = Instant.now();
    }
}
