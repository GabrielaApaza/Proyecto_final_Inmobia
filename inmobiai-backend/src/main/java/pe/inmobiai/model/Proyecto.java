package pe.inmobiai.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "proyectos")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Proyecto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    private String ubicacion;

    private String zona;

    private String distrito;

    @Enumerated(EnumType.STRING)
    private TipoProyecto tipo;

    private Integer unidadesTotal;

    private Integer unidadesDisponibles;

    private BigDecimal precioDesde;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_comercial", nullable = false)
    @Builder.Default
    private EstadoComercial estadoComercial = EstadoComercial.PREVENTA;

    @Column(name = "lote_min_m2")
    private BigDecimal loteMinM2;

    @Column(name = "lote_max_m2")
    private BigDecimal loteMaxM2;

    public enum EstadoComercial { PREVENTA, ULTIMOS_LOTES, AGOTADO }

    public enum TipoProyecto { CASAS, LOTES, DEPARTAMENTOS }
}
