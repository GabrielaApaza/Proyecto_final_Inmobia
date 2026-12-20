package pe.inmobiai.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pe.inmobiai.dto.SeguimientoDtos;
import pe.inmobiai.model.Cliente;
import pe.inmobiai.model.Consentimiento;
import pe.inmobiai.model.Conversacion;
import pe.inmobiai.model.MensajeConversacion;
import pe.inmobiai.model.Proyecto;
import pe.inmobiai.model.Usuario;
import pe.inmobiai.repository.ClienteRepository;
import pe.inmobiai.repository.ConsentimientoRepository;
import pe.inmobiai.repository.ConversacionRepository;
import pe.inmobiai.repository.MensajeConversacionRepository;
import pe.inmobiai.repository.ProyectoRepository;
import pe.inmobiai.repository.UsuarioRepository;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SeguimientoService {
    private static final String VERSION_POLITICA = "chat-asesor-v1";

    private final ClienteRepository clientes;
    private final ProyectoRepository proyectos;
    private final UsuarioRepository usuarios;
    private final ConversacionRepository conversaciones;
    private final MensajeConversacionRepository mensajes;
    private final ConsentimientoRepository consentimientos;

    public SeguimientoService(
            ClienteRepository clientes,
            ProyectoRepository proyectos,
            UsuarioRepository usuarios,
            ConversacionRepository conversaciones,
            MensajeConversacionRepository mensajes,
            ConsentimientoRepository consentimientos
    ) {
        this.clientes = clientes;
        this.proyectos = proyectos;
        this.usuarios = usuarios;
        this.conversaciones = conversaciones;
        this.mensajes = mensajes;
        this.consentimientos = consentimientos;
    }

    @Transactional
    public SeguimientoDtos.SolicitudRegistrada registrar(SeguimientoDtos.SolicitudAsesor solicitud) {
        if (!solicitud.consentimiento()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Se requiere consentimiento para registrar la solicitud.");
        }

        String telefono = normalizarTelefono(solicitud.telefono());
        Proyecto proyecto = buscarProyecto(solicitud.proyecto());
        Cliente cliente = buscarCliente(telefono)
                .orElseGet(() -> Cliente.builder()
                        .nombre(solicitud.nombre().trim())
                        .telefono(telefono)
                        .origen(Cliente.OrigenLead.ASESOR_VIRTUAL)
                        .etapa(Cliente.EtapaComercial.PROSPECTO)
                        .build());
        Usuario asesor = cliente.getAsesor() == null ? buscarAsesorDisponible() : cliente.getAsesor();

        if (cliente.getNombre() == null || cliente.getNombre().isBlank()) {
            cliente.setNombre(solicitud.nombre().trim());
        }
        cliente.setTelefono(telefono);
        if (cliente.getOrigen() == null) cliente.setOrigen(Cliente.OrigenLead.ASESOR_VIRTUAL);
        if (cliente.getEtapa() == null) cliente.setEtapa(Cliente.EtapaComercial.PROSPECTO);
        if (cliente.getAsesor() == null) cliente.setAsesor(asesor);
        if (cliente.getProyectoInteres() == null) cliente.setProyectoInteres(proyecto);
        cliente.setUltimaInteraccion(Instant.now());
        cliente = clientes.save(cliente);

        consentimientos.save(Consentimiento.builder()
                .cliente(cliente)
                .tipo("DATOS_PERSONALES")
                .otorgado(true)
                .versionPolitica(VERSION_POLITICA)
                .build());

        String asunto = proyecto == null
                ? "Solicitud de contacto desde el chat"
                : "Solicitud de contacto: " + proyecto.getNombre();
        Conversacion conversacion = conversaciones.save(Conversacion.builder()
                .cliente(cliente)
                .usuario(asesor)
                .canal("CHAT_IA")
                .estado("PENDIENTE")
                .asunto(asunto)
                .build());

        List<MensajeConversacion> mensajesGuardados = solicitud.mensajes().stream()
                .map(mensaje -> MensajeConversacion.builder()
                        .conversacion(conversacion)
                        .autorTipo("usuario".equals(mensaje.rol()) ? "CLIENTE" : "IA")
                        .contenido(mensaje.contenido().trim())
                        .metadata(Map.of("origen", "chat_web"))
                        .build())
                .toList();
        mensajes.saveAll(mensajesGuardados);

        return new SeguimientoDtos.SolicitudRegistrada(true, asesor != null);
    }

    private Proyecto buscarProyecto(String nombre) {
        if (nombre == null || nombre.isBlank()) return null;
        return proyectos.findAll().stream()
                .filter(proyecto -> proyecto.getNombre().equalsIgnoreCase(nombre.trim()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "El proyecto seleccionado no está disponible."
                ));
    }

    private Optional<Cliente> buscarCliente(String telefono) {
        String soloDigitos = telefono.replaceAll("\\D", "");
        String sinPais = soloDigitos.startsWith("51") ? soloDigitos.substring(2) : soloDigitos;
        return clientes.findByTelefono(telefono)
                .or(() -> clientes.findByTelefono(soloDigitos))
                .or(() -> clientes.findByTelefono(sinPais));
    }

    private Usuario buscarAsesorDisponible() {
        return usuarios.findAll().stream()
                .filter(usuario -> usuario.getRol() == Usuario.Rol.ASESOR)
                .min(Comparator.comparing(Usuario::getId, Comparator.nullsLast(Long::compareTo)))
                .orElse(null);
    }

    private String normalizarTelefono(String telefono) {
        String digits = telefono.replaceAll("\\D", "");
        if (digits.startsWith("51")) digits = digits.substring(2);
        if (digits.length() != 9 || !digits.startsWith("9")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa un celular peruano válido.");
        }
        return "+51" + digits;
    }
}
