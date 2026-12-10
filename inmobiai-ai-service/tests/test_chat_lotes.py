import unittest

from app.data.conocimiento_lotes import construir_contexto_texto
from app.models.schemas import MensajeHistorial
from app.routers.chat_lotes import _respuesta_reglas


class ChatLotesRulesTests(unittest.TestCase):
    def test_context_contains_only_approved_projects(self):
        context = construir_contexto_texto()

        self.assertIn("Residencial San Isidro", context)
        self.assertIn("El Naranjal", context)
        self.assertNotIn("Pampa de Yura", context)
        self.assertNotIn("Valle Colorado", context)

    def test_project_question_returns_commercial_details(self):
        response = _respuesta_reglas("Cuéntame más sobre El Naranjal")

        self.assertIn("S/ 13,500", response.respuesta)
        self.assertIn("200–525 m²", response.respuesta)
        self.assertIn("11 unidades", response.respuesta)
        self.assertIn("reconfirmarse", response.respuesta)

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

        self.assertIn("No tengo información comercial validada", response.respuesta)
        self.assertNotIn("S/ 9,900", response.respuesta)

    def test_external_question_is_kept_out_of_scope(self):
        response = _respuesta_reglas("¿Qué clima hará mañana?")

        self.assertIn("exclusivamente con información aprobada", response.respuesta)
        self.assertNotIn("temperatura", response.respuesta.lower())

    def test_travel_case_uses_confirmed_countryside_and_payment_details(self):
        response = _respuesta_reglas(
            "Busco un terreno para escapadas de fin de semana, cerca de playas y campo, "
            "y quiero pagar en cuotas."
        )

        self.assertIn("El Naranjal", response.respuesta)
        self.assertIn("al frente de la campiña", response.respuesta)
        self.assertIn("S/ 13,500", response.respuesta)
        self.assertIn("cercanía a playas", response.respuesta)
        self.assertIn("12 meses sin intereses", response.respuesta)
        self.assertIn("24 meses sin intereses", response.respuesta)
        self.assertIn("no puedo calcular una cuota mensual", response.respuesta.lower())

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

        self.assertIn("no tengo información comercial aprobada", response.respuesta.lower())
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

        self.assertIn("no encuentro un proyecto aprobado", response.respuesta.lower())
        self.assertIn("S/ 13,500", response.respuesta)


if __name__ == "__main__":
    unittest.main()
