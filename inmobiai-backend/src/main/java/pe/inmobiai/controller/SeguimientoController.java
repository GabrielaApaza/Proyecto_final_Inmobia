package pe.inmobiai.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.inmobiai.dto.SeguimientoDtos;
import pe.inmobiai.service.SeguimientoService;

@RestController
@RequestMapping("/api/v1/public")
public class SeguimientoController {
    private final SeguimientoService seguimientoService;

    public SeguimientoController(SeguimientoService seguimientoService) {
        this.seguimientoService = seguimientoService;
    }

    @PostMapping("/solicitudes-asesor")
    @ResponseStatus(HttpStatus.CREATED)
    public SeguimientoDtos.SolicitudRegistrada registrar(
            @Valid @RequestBody SeguimientoDtos.SolicitudAsesor solicitud
    ) {
        return seguimientoService.registrar(solicitud);
    }
}
