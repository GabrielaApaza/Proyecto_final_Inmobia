package pe.inmobiai.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Proyecto;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.ProyectoRepository;
import pe.inmobiai.repository.UsuarioRepository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Carga el catálogo demo en PostgreSQL una sola vez. No reemplaza ni duplica
 * información existente: solo actúa cuando cada tabla todavía está vacía.
 */
@Configuration
@Profile("local")
public class CatalogDataInitializer {

    @Bean
    CommandLineRunner cargarCatalogo(
            UsuarioRepository usuarios,
            ProyectoRepository proyectos,
            ClienteRepository clientes,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            Usuario gerencia = usuarios.findByEmail("gerencia.demo@example.invalid")
                    .orElseGet(() -> usuarios.save(Usuario.builder()
                            .nombre("Gerencia Demo")
                            .email("gerencia.demo@example.invalid")
                            .passwordHash(passwordEncoder.encode("solo-demo-local"))
                            .rol(Usuario.Rol.GERENTE)
                            .build()));
            Usuario asesora = usuarios.findByEmail("asesora.demo@example.invalid")
                    .orElseGet(() -> usuarios.save(Usuario.builder()
                            .nombre("Asesora Demo A")
                            .email("asesora.demo@example.invalid")
                            .passwordHash(passwordEncoder.encode("asesora-demo-local"))
                            .rol(Usuario.Rol.ASESOR)
                            .whatsappNumero("+51 000 000 000")
                            .whatsappActivo(true)
                            .build()));

            if (proyectos.count() == 0) {
                proyectos.saveAll(List.of(
                        proyecto("Residencial San Isidro", "La Joya", 186, 124, 13900),
                        proyecto("El Naranjal", "La Joya", 98, 11, 13500),
                        proyecto("Valle Colorado", "Cerro Colorado", 180, 132, 18900),
                        proyecto("Pampa de Yura", "Yura", 320, 258, 9900),
                        proyecto("Uchumayo Campiña", "Uchumayo", 120, 74, 16500),
                        proyecto("Sachaca Horizonte", "Sachaca", 90, 43, 22000),
                        proyecto("Terrazas de Tiabaya", "Tiabaya", 110, 61, 17800),
                        proyecto("Mirador de Chiguata", "Chiguata", 75, 38, 12500)
                ));
            }

            if (clientes.count() == 0) {
                Proyecto sanIsidro = proyectos.findAll().stream()
                        .filter(proyecto -> proyecto.getNombre().equals("Residencial San Isidro"))
                        .findFirst().orElse(null);
                Proyecto naranjal = proyectos.findAll().stream()
                        .filter(proyecto -> proyecto.getNombre().equals("El Naranjal"))
                        .findFirst().orElse(null);
                clientes.saveAll(List.of(
                        cliente("Cliente Demo 01", "+51 000 000 001", "cliente01@example.invalid", Cliente.OrigenLead.WHATSAPP, asesora, sanIsidro, 32000, Cliente.EtapaComercial.VISITA_AGENDADA, 88, Cliente.NivelScore.ALTA),
                        cliente("Cliente Demo 02", "+51 000 000 002", "cliente02@example.invalid", Cliente.OrigenLead.FORMULARIO_WEB, asesora, naranjal, 27000, Cliente.EtapaComercial.CONTACTADO, 74, Cliente.NivelScore.ALTA),
                        cliente("Cliente Demo 03", "+51 000 000 003", "cliente03@example.invalid", Cliente.OrigenLead.REFERIDO, gerencia, sanIsidro, 55000, Cliente.EtapaComercial.RESERVA, 91, Cliente.NivelScore.ALTA),
                        cliente("Cliente Demo 04", "+51 000 000 004", "cliente04@example.invalid", Cliente.OrigenLead.ASESOR_VIRTUAL, gerencia, sanIsidro, 21000, Cliente.EtapaComercial.PROSPECTO, 52, Cliente.NivelScore.MEDIA)
                ));
            }
        };
    }

    private Proyecto proyecto(String nombre, String zona, int total, int disponibles, int precio) {
        return Proyecto.builder()
                .nombre(nombre)
                .ubicacion(zona + ", Arequipa")
                .zona(zona)
                .distrito(zona)
                .tipo(Proyecto.TipoProyecto.LOTES)
                .unidadesTotal(total)
                .unidadesDisponibles(disponibles)
                .precioDesde(BigDecimal.valueOf(precio))
                .build();
    }

    private Cliente cliente(String nombre, String telefono, String email, Cliente.OrigenLead origen,
                            Usuario asesor, Proyecto proyecto, int presupuesto, Cliente.EtapaComercial etapa,
                            int score, Cliente.NivelScore nivel) {
        return Cliente.builder()
                .nombre(nombre)
                .telefono(telefono)
                .email(email)
                .origen(origen)
                .asesor(asesor)
                .proyectoInteres(proyecto)
                .presupuesto(BigDecimal.valueOf(presupuesto))
                .etapa(etapa)
                .scoreIA(score)
                .nivelScore(nivel)
                .explicacionScore("Catálogo demo cargado desde el CRM de Araca.")
                .ultimaInteraccion(Instant.now())
                .build();
    }
}
