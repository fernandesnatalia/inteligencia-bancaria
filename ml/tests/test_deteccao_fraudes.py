import unittest
import pandas as pd

from src.deteccao_fraudes import (
    avaliar_transacao,
    carregar_modelo,
    preprocessar_transacoes
)

class TestDeteccaoFraudes(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.modelo, cls.parametros = carregar_modelo()

    def setUp(self):
        self.transacao = {
            "data_hora": "2026-06-15 14:30:00",
            "idade_cliente": 35,
            "tipo_conta": "corrente",
            "tipo_transacao": "transferencia",
            "modalidade": "pix",
            "categoria": "familia",
            "valor": 250.0,
            "saldo_antes": 5000.0,
            "destino_novo": "nao",
            "idade_conta_destino_dias": 365,
            "transacoes_24h": 3
        }

    def avaliar(self, transacao):
        return avaliar_transacao(
            transacao,
            self.modelo,
            self.parametros
        )

    def test_carregamento_artefatos(self):
        self.assertEqual(len(self.parametros["colunas"]), 29)
        self.assertEqual(self.parametros["limiar"], 0.5)

        self.assertEqual(
            list(self.modelo.feature_names_in_),
            self.parametros["colunas"]
        )

    def test_compatibilidade_features(self):
        features = preprocessar_transacoes(
            pd.DataFrame([self.transacao]),
            self.parametros
        )

        self.assertEqual(
            list(features.columns),
            self.parametros["colunas"]
        )

        self.assertEqual(features.shape, (1, 29))
        self.assertFalse(features.isna().any().any())

    def test_transacao_valida(self):
        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "AVALIADA")
        self.assertIsInstance(resultado["suspeita"], bool)
        self.assertIsNone(resultado["motivo"])

        self.assertGreaterEqual(resultado["probabilidade"], 0)
        self.assertLessEqual(resultado["probabilidade"], 1)

        self.assertEqual(
            resultado["suspeita"],
            resultado["probabilidade"] >= self.parametros["limiar"]
        )

    def test_transacao_incompativel(self):
        self.transacao["tipo_transacao"] = "pagamento"

        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "NAO_AVALIADA")
        self.assertIsNone(resultado["suspeita"])
        self.assertIsNone(resultado["probabilidade"])
        self.assertIsNotNone(resultado["motivo"])

    def test_transacao_incompleta(self):
        del self.transacao["valor"]

        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "NAO_AVALIADA")
        self.assertIsNone(resultado["probabilidade"])
        self.assertIsNotNone(resultado["motivo"])

    def test_saldo_anterior_zero(self):
        self.transacao["saldo_antes"] = 0

        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "NAO_AVALIADA")
        self.assertIsNone(resultado["probabilidade"])

    def test_data_invalida(self):
        self.transacao["data_hora"] = "data-invalida"

        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "NAO_AVALIADA")
        self.assertIsNone(resultado["probabilidade"])

    def test_reprodutibilidade_inferencia(self):
        primeiro_resultado = self.avaliar(self.transacao)
        segundo_resultado = self.avaliar(self.transacao)

        self.assertEqual(primeiro_resultado, segundo_resultado)

    def test_imputacao(self):
        self.transacao["idade_cliente"] = None
        self.transacao["idade_conta_destino_dias"] = None
        self.transacao["transacoes_24h"] = -1

        features = preprocessar_transacoes(
            pd.DataFrame([self.transacao]),
            self.parametros
        )

        self.assertFalse(features.isna().any().any())

        resultado = self.avaliar(self.transacao)

        self.assertEqual(resultado["status"], "AVALIADA")

if __name__ == "__main__":
    unittest.main()