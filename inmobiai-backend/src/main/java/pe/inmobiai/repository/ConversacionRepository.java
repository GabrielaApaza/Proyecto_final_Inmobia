package pe.inmobiai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.inmobiai.model.Conversacion;
import pe.inmobiai.model.Cliente;

import java.util.List;
import java.util.Optional;

public interface ConversacionRepository extends JpaRepository<Conversacion, Long> {
    Optional<Conversacion> findFirstByClienteAndEstadoNotOrderByUltimaActividadDesc(Cliente cliente, String estado);
    List<Conversacion> findByCanalOrderByUltimaActividadDesc(String canal);
    List<Conversacion> findByCanalInOrderByUltimaActividadDesc(List<String> canales);
}
