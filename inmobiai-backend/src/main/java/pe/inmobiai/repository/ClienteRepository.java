package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.Cliente;

import java.util.List;
import java.util.Optional;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    Optional<Cliente> findByWhatsappId(String whatsappId);
    Optional<Cliente> findByTelefono(String telefono);
    List<Cliente> findByAsesor_EmailIgnoreCase(String email);
}
