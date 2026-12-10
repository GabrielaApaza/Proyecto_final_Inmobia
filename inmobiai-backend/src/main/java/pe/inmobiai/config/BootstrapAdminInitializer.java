package pe.inmobiai.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.UsuarioRepository;

import java.util.Locale;

@Configuration
public class BootstrapAdminInitializer {
    @Bean
    CommandLineRunner bootstrapAdministrator(
            UsuarioRepository usuarios,
            PasswordEncoder passwordEncoder,
            @Value("${inmobiai.bootstrap-admin.email:}") String configuredEmail,
            @Value("${inmobiai.bootstrap-admin.name:}") String configuredName,
            @Value("${inmobiai.bootstrap-admin.password:}") String configuredPassword
    ) {
        return args -> {
            boolean configured = !configuredEmail.isBlank()
                    || !configuredName.isBlank()
                    || !configuredPassword.isBlank();
            if (!configured) return;
            if (configuredEmail.isBlank() || configuredName.isBlank() || configuredPassword.length() < 12) {
                throw new IllegalStateException(
                        "Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME and a password of at least 12 characters."
                );
            }

            String email = configuredEmail.trim().toLowerCase(Locale.ROOT);
            if (usuarios.findByEmail(email).isPresent()) return;

            usuarios.save(Usuario.builder()
                    .nombre(configuredName.trim())
                    .email(email)
                    .passwordHash(passwordEncoder.encode(configuredPassword))
                    .rol(Usuario.Rol.ADMINISTRADOR)
                    .whatsappActivo(false)
                    .build());
        };
    }
}
