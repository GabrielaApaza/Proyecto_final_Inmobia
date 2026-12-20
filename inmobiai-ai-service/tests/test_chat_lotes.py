import asyncio
import unittest
from unittest.mock import AsyncMock, patch

from app.data.conocimiento_lotes import construir_contexto_texto
from app.models.schemas import ChatLotesRequest, MensajeHistorial
from app.routers.chat_lotes import _respuesta_reglas, chat_lotes


class ChatLotesRulesTests(unittest.TestCase):
    def test_paid_llm_is_not_called_when_disabled(self):
        async def preguntar():
            return await chat_lotes(ChatLotesRequest(mensaje="¿Qué formas de pago tienen?"))

        with (
            patch("app.services.xai_client.XAI_ENABLED", False),
            patch("app.services.xai_client.XAI_API_KEY", "configured-but-disabled"),
            patch("app.routers.chat_lotes.chat_completion_json", new_callable=AsyncMock) as modelo,
        ):
            response = asyncio.run(preguntar())

        modelo.assert_not_awaited()
        self.assertIn("Al contado", response.respuesta)

    def test_context_contains_only_approved_projects(self):
        context = construir_contexto_texto()

        self.assertIn("Residencial San Isidro", context)
        self.assertIn("El Naranjal", context)
        self.assertNotIn("Pampa de Yura", context)
        self.assertNotIn("Valle Colorado", context)

    def test_project_question_returns_commercial_details(self):
        response = _respuesta_reglas("Cuéntame más sobre El Naranjal")

        self.assertIn("S/ 13,500", response.respuesta)
        self.assertIn("de 200 a 525 m²", response.respuesta)
        self.assertIn("11 lotes", response.respuesta)
        self.assertIn("calcule la cuota", response.respuesta)
        self.assertEqual(response.respuesta.count("El Naranjal"), 1)
        self.assertEqual(response.respuesta.count("200"), 1)

    def test_recommendation_mentions_project_once_without_repeating_details(self):
        response = _respuesta_reglas("Quiero un lote amplio")

        self.assertEqual(response.respuesta.count("El Naranjal"), 1)
        self.assertEqual(response.respuesta.count("200"), 1)
        self.assertEqual(response.respuesta.count("campiña"), 1)

    def test_payment_question_explains_available_options(self):
        response = _respuesta_reglas("¿Qué formas de pago tienen?")

        self.assertIn("Al contado", response.respuesta)
        self.assertIn("12 meses sin intereses", response.respuesta)
        self.assertIn("24 meses sin intereses", response.respuesta)
        self.assertIn("Financiamiento bancario", response.respuesta)

    def test_hot_lead_is_told_to_contact_advisor_without_claiming_transfer(self):
        response = _respuesta_reglas("Quiero agendar una visita")

        self.assertIn("contacta directamente", response.respuesta)
        self.assertIn("WhatsApp", response.respuesta)
        self.assertNotIn("te conecto", response.respuesta.lower())

    def test_comparison_uses_only_approved_projects(self):
        response = _respuesta_reglas("Compara los proyectos")

        self.assertIn("Residencial San Isidro", response.respuesta)
        self.assertIn("El Naranjal", response.respuesta)
        self.assertNotIn("Pampa de Yura", response.respuesta)

    def test_unverified_project_is_not_presented_as_an_offer(self):
        response = _respuesta_reglas("¿Cuánto cuesta Pampa de Yura?")

        self.assertIn("no está entre los proyectos que Araca vende hoy", response.respuesta)
        self.assertNotIn("S/ 9,900", response.respuesta)

    def test_external_question_is_kept_out_of_scope(self):
        response = _respuesta_reglas("¿Qué clima hará mañana?")

        self.assertIn("solo puedo ayudarte con los lotes de Araca", response.respuesta)
        self.assertNotIn("Siento que", response.respuesta)
        self.assertNotIn("temperatura", response.respuesta.lower())

    def test_unrelated_question_without_known_keyword_is_kept_out_of_scope(self):
        response = _respuesta_reglas("¿Me ayudas a programar una aplicación?")

        self.assertIn("solo puedo ayudarte con los lotes de Araca", response.respuesta)
        self.assertNotIn("código", response.respuesta.lower())

    def test_real_estate_problem_is_kept_in_scope_and_guides_a_choice(self):
        response = _respuesta_reglas("Me preocupa endeudarme al comprar un lote para vivir.")

        self.assertNotIn("exclusivamente con los proyectos", response.respuesta)
        self.assertTrue(
            any(term in response.respuesta.lower() for term in ("presupuesto", "precio", "proyecto"))
        )

    def test_travel_case_uses_confirmed_countryside_and_payment_details(self):
        response = _respuesta_reglas(
            "Busco un terreno para escapadas de fin de semana, cerca de playas y campo, "
            "y quiero pagar en cuotas."
        )

        self.assertIn("El Naranjal", response.respuesta)
        self.assertIn("frente a la campiña", response.respuesta)
        self.assertIn("S/ 13,500", response.respuesta)
        self.assertIn("cercanía a playas", response.respuesta)
        self.assertIn("12 meses sin intereses", response.respuesta)
        self.assertIn("24 meses sin intereses", response.respuesta)
        self.assertIn("al mes en 12 meses", response.respuesta)

    def test_preferences_are_retained_when_customer_asks_about_payments_later(self):
        response = _respuesta_reglas(
            "¿Qué formas de pago tienen?",
            [
                MensajeHistorial(rol="usuario", texto="Busco un lote para escaparme los fines de semana en el campo."),
                MensajeHistorial(rol="asistente", texto="Entiendo, veamos opciones."),
            ],
        )

        self.assertIn("El Naranjal", response.respuesta)
        self.assertIn("campiña", response.respuesta)
        self.assertIn("12 meses sin intereses", response.respuesta)
        self.assertIn("Tomando en cuenta lo que contaste", response.respuesta)
        self.assertNotIn("Últimos lotes disponibles frente a la campiña", response.respuesta)

    def test_beach_proximity_is_not_invented_when_no_project_matches(self):
        response = _respuesta_reglas("Quiero un lote cerca de la playa")

        self.assertIn("no tengo datos que confirmen cercanía a playas", response.respuesta.lower())
        self.assertNotIn("cerca de la playa está", response.respuesta.lower())

    def test_underspecified_getaway_goal_asks_for_field_or_beach(self):
        response = _respuesta_reglas("Busco un lote para poder viajar los fines de semana.")

        self.assertIn("campo/campiña o necesitas que esté cerca de una playa", response.respuesta)
        self.assertNotIn("El Naranjal", response.respuesta)

    def test_assistant_history_does_not_create_customer_preferences(self):
        response = _respuesta_reglas(
            "¿Qué proyectos ofrecen?",
            [MensajeHistorial(rol="asistente", texto="El cliente busca una casa en el campo y un terreno amplio.")],
        )

        self.assertIn("Residencial San Isidro", response.respuesta)
        self.assertIn("El Naranjal", response.respuesta)
        self.assertNotIn("Por lo que me cuentas", response.respuesta)

    def test_numeric_budget_is_respected_before_recommending(self):
        response = _respuesta_reglas("Tengo 12 mil soles y quiero algo amplio.")

        self.assertIn("no encuentro un proyecto que entre completo", response.respuesta.lower())
        self.assertIn("S/ 13,500", response.respuesta)


    def test_greeting_presents_both_projects_with_prices(self):
        response = _respuesta_reglas("Hola")

        self.assertIn("Residencial San Isidro", response.respuesta)
        self.assertIn("El Naranjal", response.respuesta)
        self.assertIn("S/ 13,", response.respuesta)

    def test_payment_question_for_project_gives_reference_installment(self):
        response = _respuesta_reglas("¿Cómo puedo pagar un lote en Residencial San Isidro?")

        self.assertIn("24 meses sin intereses", response.respuesta)
        self.assertIn("al mes en 12 meses", response.respuesta)

    def test_live_catalog_updates_prices_and_stock(self):
        from app.data.conocimiento_lotes import PROYECTOS
        from app.services.catalogo import aplicar_catalogo

        original = [dict(p) for p in PROYECTOS]
        try:
            n = aplicar_catalogo([{"nombre": "El Naranjal", "precioDesde": 14200.0, "unidadesDisponibles": 9,
                                   "loteMinM2": 201, "loteMaxM2": 520, "estado": "ULTIMOS_LOTES"}])
            self.assertEqual(n, 1)
            response = _respuesta_reglas("Cuéntame de El Naranjal")
            self.assertIn("S/ 14,200", response.respuesta)
            self.assertIn("9 lotes", response.respuesta)
        finally:
            for proyecto, copia in zip(PROYECTOS, original):
                proyecto.clear()
                proyecto.update(copia)

    def test_answers_have_no_emojis_or_markdown(self):
        for pregunta in ("Hola", "Compara los proyectos", "¿Qué formas de pago tienen?", "Cuéntame de El Naranjal"):
            texto = _respuesta_reglas(pregunta).respuesta
            self.assertNotIn("**", texto)
            self.assertNotIn("•", texto)
            self.assertFalse(any(ord(c) > 0x2600 and c not in "–²" for c in texto), texto)


if __name__ == "__main__":
    unittest.main()
