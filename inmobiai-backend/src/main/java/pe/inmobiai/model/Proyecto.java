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

    public enum TipoProyecto { CASAS, LOTES, DEPARTAMENTOS }
}
