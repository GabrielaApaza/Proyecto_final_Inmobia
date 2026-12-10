package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.Usuario;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);
}
