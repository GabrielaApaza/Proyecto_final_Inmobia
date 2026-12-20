package pe.inmobiai.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "consentimientos")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Consentimiento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @Column(nullable = false, length = 40)
    private String tipo;

    @Column(nullable = false)
    private Boolean otorgado;

    @Column(name = "version_politica", nullable = false, length = 30)
    private String versionPolitica;

    @Column(name = "otorgado_en", nullable = false, updatable = false)
    private Instant otorgadoEn;

    @PrePersist
    void alCrear() {
        if (otorgadoEn == null) otorgadoEn = Instant.now();
    }
}
