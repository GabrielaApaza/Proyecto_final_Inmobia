"""Esquemas Pydantic compartidos por los routers del microservicio de IA."""

from typing import List, Optional
from pydantic import BaseModel, Field


class ScoreClienteRequest(BaseModel):
    cliente_id: int
    presupuesto: float
    origen: str = Field(description="WHATSAPP | FORMULARIO_WEB | REFERIDO | LLAMADA | ASESOR_VIRTUAL")
    etapa: str = Field(description="PROSPECTO | CONTACTADO | VISITA_AGENDADA | RESERVA | CLIENTE")
    dias_desde_ultima_interaccion: Optional[int] = 0
    numero_interacciones: Optional[int] = 1


class ScoreClienteResponse(BaseModel):
    cliente_id: int
    score: int
    nivel: str
    explicacion: str
    objeciones_detectadas: List[str] = []


class RecomendacionRequest(BaseModel):
    presupuesto: float
    ubicacion_preferida: Optional[str] = None
    tipo_propiedad: Optional[str] = None
    area_minima_m2: Optional[float] = None
    objetivo_compra: Optional[str] = Field(default=None, description="VIVIENDA | INVERSION")


class ProyectoRecomendado(BaseModel):
    proyecto_id: int
    nombre: str
    compatibilidad: int
    razones: List[str]


class RecomendacionResponse(BaseModel):
    recomendaciones: List[ProyectoRecomendado]


class AnalisisConversacionRequest(BaseModel):
    cliente_id: int
    canal: str = Field(description="WHATSAPP | FORMULARIO | CHAT_WEB")
    texto: str


class AnalisisConversacionResponse(BaseModel):
    intencion_compra: str
    presupuesto_detectado: Optional[str]
    objeciones_detectadas: List[str]
    necesidades_detectadas: List[str]
    resumen: str


class CopilotoRequest(BaseModel):
    pregunta: str
    asesor_id: Optional[int] = None


class CopilotoResponse(BaseModel):
    respuesta: str
    clientes_referenciados: List[int] = []


class MensajeHistorial(BaseModel):
    rol: str = Field(description="usuario | asistente")
    texto: str


class ChatLotesRequest(BaseModel):
    mensaje: str
    historial: List[MensajeHistorial] = Field(default_factory=list)
    sesion_id: Optional[str] = Field(
        default=None, description="Identificador de sesión anónimo generado por el frontend"
    )


class ChatLotesResponse(BaseModel):
    respuesta: str
    clasificacion: str = Field(description="caliente | tibio | frio")
    redirigir_asesor: bool
    motivo: str
    senal_detectada: Optional[str] = Field(
        default=None, description="Frase/patrón que disparó la detección determinista de intención de compra"
    )
