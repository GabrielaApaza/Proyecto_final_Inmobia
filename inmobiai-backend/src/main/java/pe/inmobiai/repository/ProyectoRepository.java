package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.Proyecto;

public interface ProyectoRepository extends JpaRepository<Proyecto, Long> {
}
