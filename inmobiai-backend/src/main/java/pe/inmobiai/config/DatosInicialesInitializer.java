package pe.inmobiai.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.UsuarioRepository;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

/**
 * Carga el catálogo comercial y una cartera inicial de clientes en PostgreSQL.
 *
 * Se activa solo con {@code SEED_DATA=true}. Es idempotente: crea las cuentas del equipo
 * que falten y carga la cartera únicamente si la tabla de clientes está vacía, así que
 * nunca duplica ni sobrescribe información existente.
 *
 * Las contraseñas no están en el código: el equipo usa SEED_STAFF_PASSWORD y la cuenta
 * del portal de cliente usa SEED_CLIENT_PASSWORD (mínimo 12 caracteres cada una).
 */
@Configuration
@ConditionalOnProperty(name = "inmobiai.seed.enabled", havingValue = "true")
public class DatosInicialesInitializer {

    private static final Logger log = LoggerFactory.getLogger(DatosInicialesInitializer.class);

    record Cuenta(String usuario, String nombre, Usuario.Rol rol) {}

    static final List<Cuenta> EQUIPO = List.of(
            new Cuenta("carmen.valdivia", "Carmen Valdivia Linares", Usuario.Rol.GERENTE),
            new Cuenta("rosa.quispe", "Rosa Quispe Mamani", Usuario.Rol.ASESOR),
            new Cuenta("luis.zegarra", "Luis Zegarra Paz", Usuario.Rol.ASESOR),
            new Cuenta("milagros.chavez", "Milagros Chávez Ccama", Usuario.Rol.ASESOR),
            new Cuenta("diego.cornejo", "Diego Cornejo Salas", Usuario.Rol.ASESOR)
    );

    /** Compradora cuya ficha se vincula a la cuenta del portal. */
    static final String CLIENTE_PORTAL_EMAIL = "lucia.paredes@example.com";
    static final String CLIENTE_PORTAL_NOMBRE = "Lucía Paredes Aranibar";

    @Bean
    CommandLineRunner cargarDatosIniciales(
            UsuarioRepository usuarios,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbc,
            TransactionTemplate transacciones,
            @Value("${inmobiai.seed.email-domain:aracainmobiliaria.com}") String dominio,
            @Value("${inmobiai.seed.staff-password:}") String passwordEquipo,
            @Value("${inmobiai.seed.client-password:}") String passwordCliente
    ) {
        return args -> {
            if (passwordEquipo.length() < 12) {
                throw new IllegalStateException(
                        "SEED_DATA=true requiere SEED_STAFF_PASSWORD con al menos 12 caracteres.");
            }
            String dominioNormalizado = dominio.trim().toLowerCase(Locale.ROOT).replaceFirst("^@", "");

            transacciones.executeWithoutResult(estado -> {
                ejecutarScript(jdbc, "db/seed/limpieza_registros_antiguos.sql", dominioNormalizado);

                for (Cuenta cuenta : EQUIPO) {
                    String email = cuenta.usuario() + "@" + dominioNormalizado;
                    if (usuarios.findByEmail(email).isPresent()) continue;
                    usuarios.save(Usuario.builder()
                            .nombre(cuenta.nombre())
                            .email(email)
                            .passwordHash(passwordEncoder.encode(passwordEquipo))
                            .rol(cuenta.rol())
                            // Sin número real todavía: el equipo registra su WhatsApp al tomar la cuenta.
                            .whatsappActivo(false)
                            .build());
                }

                Integer clientes = jdbc.queryForObject("SELECT count(*) FROM clientes", Integer.class);
                if (clientes != null && clientes > 0) {
                    log.info("La cartera ya tiene {} clientes; no se cargan datos iniciales.", clientes);
                    return;
                }
                ejecutarScript(jdbc, "db/seed/datos_iniciales.sql", dominioNormalizado);
                log.info("Datos iniciales cargados: catálogo, lotes, clientes, visitas y planes de pago.");

                if (passwordCliente.length() >= 12 && usuarios.findByEmail(CLIENTE_PORTAL_EMAIL).isEmpty()) {
                    Usuario cuentaPortal = usuarios.save(Usuario.builder()
                            .nombre(CLIENTE_PORTAL_NOMBRE)
                            .email(CLIENTE_PORTAL_EMAIL)
                            .passwordHash(passwordEncoder.encode(passwordCliente))
                            .rol(Usuario.Rol.CLIENTE)
                            .whatsappActivo(false)
                            .build());
                    jdbc.update("UPDATE clientes SET usuario_id = ? WHERE email = ?",
                            cuentaPortal.getId(), CLIENTE_PORTAL_EMAIL);
                } else if (passwordCliente.length() < 12) {
                    log.info("SEED_CLIENT_PASSWORD no está definida (12+ caracteres); no se crea la cuenta del portal.");
                }
            });
        };
    }

    private void ejecutarScript(JdbcTemplate jdbc, String ruta, String dominio) {
        try {
            String sql = new ClassPathResource(ruta).getContentAsString(StandardCharsets.UTF_8)
                    .replace("@@DOMINIO@@", dominio);
            jdbc.execute((java.sql.Connection conexion) -> {
                ScriptUtils.executeSqlScript(conexion,
                        new EncodedResource(new org.springframework.core.io.ByteArrayResource(
                                sql.getBytes(StandardCharsets.UTF_8)), StandardCharsets.UTF_8));
                return null;
            });
        } catch (IOException ex) {
            throw new IllegalStateException("No se pudo leer " + ruta, ex);
        }
    }
}
