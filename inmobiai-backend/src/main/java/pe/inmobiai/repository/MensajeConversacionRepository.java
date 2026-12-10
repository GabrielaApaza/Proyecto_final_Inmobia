package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.MensajeConversacion;

import java.util.List;

public interface MensajeConversacionRepository extends JpaRepository<MensajeConversacion, Long> {
    List<MensajeConversacion> findByConversacion_IdOrderByCreadoEnAsc(Long conversacionId);
}
