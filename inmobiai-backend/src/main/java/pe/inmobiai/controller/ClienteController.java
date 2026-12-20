package pe.inmobiai.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.inmobiai.dto.ScoreIADto;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.UsuarioRepository;
import pe.inmobiai.service.IAClientService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/clientes")
public class ClienteController {

    private final ClienteRepository clienteRepository;
    private final UsuarioRepository usuarioRepository;
    private final IAClientService iaClientService;

    public ClienteController(
            ClienteRepository clienteRepository,
            UsuarioRepository usuarioRepository,
            IAClientService iaClientService
    ) {
        this.clienteRepository = clienteRepository;
        this.usuarioRepository = usuarioRepository;
        this.iaClientService = iaClientService;
    }

    @GetMapping
    public List<Cliente> listar(Authentication authentication) {
        if (puedeVerTodas(authentication)) return clienteRepository.findAll();
        return clienteRepository.findByAsesor_EmailIgnoreCase(authentication.getName());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Cliente> obtener(@PathVariable Long id, Authentication authentication) {
        return clienteRepository.findById(id)
                .filter(cliente -> puedeVerTodas(authentication)
                        || cliente.getAsesor() != null
                        && authentication.getName().equalsIgnoreCase(cliente.getAsesor().getEmail()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Cliente crear(@RequestBody Cliente cliente, Authentication authentication) {
        // Un POST siempre crea: si llegara un id, JPA sobrescribiría a otro cliente.
        cliente.setId(null);
        cliente.setUsuarioId(null);
        if (!puedeVerTodas(authentication)) {
            Usuario asesor = usuarioRepository.findByEmail(authentication.getName())
                    .orElseThrow(() -> new IllegalStateException("La cuenta autenticada no tiene un usuario asociado."));
            cliente.setAsesor(asesor);
        }
        return clienteRepository.save(cliente);
    }

    private boolean puedeVerTodas(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMINISTRADOR")
                        || authority.getAuthority().equals("ROLE_GERENTE"));
    }

    /**
     * Recalcula la prioridad de seguimiento del cliente con el servicio de análisis
     * y guarda el resultado. Un asesor solo puede hacerlo con sus propios clientes.
     */
    @PostMapping("/{id}/recalcular-score")
    public ResponseEntity<Cliente> recalcularScore(@PathVariable Long id, Authentication authentication) {
        return clienteRepository.findById(id)
                .filter(cliente -> puedeVerTodas(authentication)
                        || cliente.getAsesor() != null
                        && authentication.getName().equalsIgnoreCase(cliente.getAsesor().getEmail()))
                .map(cliente -> {
                    ScoreIADto resultado = iaClientService.calcularScore(cliente);
                    cliente.setScoreIA(resultado.score());
                    cliente.setNivelScore(Cliente.NivelScore.valueOf(resultado.nivel()));
                    cliente.setExplicacionScore(resultado.explicacion());
                    return ResponseEntity.ok(clienteRepository.save(cliente));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
