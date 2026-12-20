"""
InmobIA — Microservicio de Inteligencia Artificial

Expone, vía FastAPI, todas las capacidades de IA consumidas por el backend
Spring Boot: lead scoring, recomendación de propiedades, análisis de
conversaciones (NLP) y el copiloto comercial. Se mantiene como un servicio
independiente para poder iterar el stack de ML (scikit-learn / pandas)
sin acoplarlo al backend Java.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import lead_scoring, recomendador, conversaciones, copiloto, chat_lotes
from app.services.xai_client import xai_habilitado

app = FastAPI(
    title="InmobIA AI Service",
    description="Motor de Inteligencia Artificial de la plataforma InmobIA",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=(
        r"https?://(localhost|127\.0\.0\.1|192\.168(?:\.\d{1,3}){2}|"
        r"10(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(:\d{1,5})?"
    ),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(lead_scoring.router, prefix="/api/v1", tags=["Lead Scoring"])
app.include_router(recomendador.router, prefix="/api/v1", tags=["Recomendador"])
app.include_router(conversaciones.router, prefix="/api/v1", tags=["Conversaciones"])
app.include_router(copiloto.router, prefix="/api/v1", tags=["Copiloto Comercial"])
app.include_router(chat_lotes.router, prefix="/api/v1", tags=["Chat de Lotes"])


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "inmobiai-ai-service",
        "ai_mode": "xai" if xai_habilitado() else "reglas_locales",
    }
