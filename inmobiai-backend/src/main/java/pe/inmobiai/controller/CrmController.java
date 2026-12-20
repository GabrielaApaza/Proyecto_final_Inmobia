package pe.inmobiai.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.UsuarioRepository;
import pe.inmobiai.service.CrmConsultasService;

import java.util.List;
import java.util.Map;

/**
 * Datos para las pantallas del CRM, el catálogo público y el portal del cliente.
 * La gerencia y la administración ven toda la cartera; un asesor solo la suya.
 */
@RestController
public class CrmController {

    private final CrmConsultasService consultas;
    private final UsuarioRepository usuarios;

    public CrmController(CrmConsultasService consultas, UsuarioRepository usuarios) {
        this.consultas = consultas;
        this.usuarios = usuarios;
    }

    @GetMapping("/api/v1/public/proyectos")
    public List<Map<String, Object>> proyectos() {
        return consultas.proyectos();
    }

    @GetMapping("/api/v1/crm/resumen")
    public Map<String, Object> resumen(Authentication auth) {
        return consultas.resumen(alcance(auth));
    }

    @GetMapping("/api/v1/crm/estadisticas")
    public Map<String, Object> estadisticas(Authentication auth) {
        return consultas.estadisticas(alcance(auth));
    }

    @GetMapping("/api/v1/crm/oportunidades")
    public List<Map<String, Object>> oportunidades(Authentication auth) {
        return consultas.oportunidades(alcance(auth));
    }

    @GetMapping("/api/v1/crm/visitas")
    public List<Map<String, Object>> visitas(Authentication auth) {
        return consultas.proximasVisitas(alcance(auth), 50);
    }

    @GetMapping("/api/v1/crm/clientes/{id}")
    public ResponseEntity<Map<String, Object>> cliente(@PathVariable long id, Authentication auth) {
        return consultas.detalleCliente(id, alcance(auth))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/api/v1/crm/notificaciones")
    public List<Map<String, Object>> notificaciones(Authentication auth) {
        return consultas.notificaciones(usuario(auth).getId());
    }

    @PostMapping("/api/v1/crm/notificaciones/{id}/leida")
    public Map<String, Object> marcarLeida(@PathVariable long id, Authentication auth) {
        return Map.of("actualizadas", consultas.marcarNotificacion(usuario(auth).getId(), id));
    }

    @PostMapping("/api/v1/crm/notificaciones/leer-todas")
    public Map<String, Object> marcarTodas(Authentication auth) {
        return Map.of("actualizadas", consultas.marcarNotificacion(usuario(auth).getId(), null));
    }

    @GetMapping("/api/v1/portal/mi-cuenta")
    public Map<String, Object> portal(Authentication auth) {
        return consultas.portal(usuario(auth).getId());
    }

    private Usuario usuario(Authentication auth) {
        return usuarios.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalStateException("La sesión no corresponde a un usuario registrado."));
    }

    /** null = toda la cartera; id = solo los clientes del asesor. */
    private Long alcance(Authentication auth) {
        boolean gerencia = auth.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_GERENTE") || a.getAuthority().equals("ROLE_ADMINISTRADOR"));
        return gerencia ? null : usuario(auth).getId();
    }
}
