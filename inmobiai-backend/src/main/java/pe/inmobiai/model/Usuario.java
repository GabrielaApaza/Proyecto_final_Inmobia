package pe.inmobiai.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "usuarios")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false, unique = true)
    private String email;

    /** Nunca se envía al navegador, aunque el usuario aparezca anidado en otra entidad. */
    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Rol rol;

    @Column(name = "whatsapp_numero")
    private String whatsappNumero;

    @Column(name = "whatsapp_activo")
    @Builder.Default
    private Boolean whatsappActivo = true;

    public enum Rol { ADMINISTRADOR, GERENTE, ASESOR, CLIENTE }
}
