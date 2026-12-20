package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.Consentimiento;

public interface ConsentimientoRepository extends JpaRepository<Consentimiento, Long> {
}
