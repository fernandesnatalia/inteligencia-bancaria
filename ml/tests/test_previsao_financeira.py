import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd


sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1] / "src")
)

from previsao_financeira import (
    carregar_modelo,
    preprocessar_indicadores,
    prever_resultado_financeiro
)


class PrevisaoFinanceiraTest(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.modelo, cls.parametros = carregar_modelo()

    def setUp(self):
        self.indicadores = {
            "entradas": 5000.0,
            "saidas": 3000.0,
            "resultado_financeiro": 2000.0,
            "saldo_consolidado": 4000.0,
            "saldo_medio": 3500.0,
            "ticket_medio": 250.0,
            "frequencia_transacional": 32
        }

    def test_carregar_modelo(self):
        self.assertEqual(
            self.modelo.n_features_in_,
            7
        )

        self.assertEqual(
            self.parametros["versao_modelo"],
            "previsao-v1"
        )

        self.assertEqual(
            self.parametros["periodo_dias"],
            30
        )

        self.assertEqual(
            self.parametros["origem_dados"],
            "PAGBANK"
        )

    def test_preprocessar_indicadores(self):
        dados = preprocessar_indicadores(
            self.indicadores,
            self.parametros
        )

        self.assertEqual(dados.shape, (1, 7))
        self.assertTrue(np.isfinite(dados).all())

    def test_prever_resultado_financeiro(self):
        resultado = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertIsInstance(
            resultado["resultado_financeiro_previsto"],
            float
        )

        self.assertTrue(
            np.isfinite(
                resultado["resultado_financeiro_previsto"]
            )
        )

        self.assertEqual(resultado["horizonte_dias"], 30)
        self.assertEqual(resultado["versao_modelo"], "previsao-v1")

    def test_reproduzir_previsao_direta(self):
        dados = pd.DataFrame(
            [self.indicadores],
            columns=self.parametros["features"]
        )

        dados = self.parametros["imputador"].transform(dados)
        dados = self.parametros["scaler"].transform(dados)

        esperado = round(
            float(self.modelo.predict(dados)[0]),
            4
        )

        resultado = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertAlmostEqual(
            resultado["resultado_financeiro_previsto"],
            esperado,
            places=4
        )

    def test_previsao_deterministica(self):
        primeiro = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        segundo = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(primeiro, segundo)

    def test_indicador_nulo(self):
        self.indicadores["saldo_medio"] = None

        resultado = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertTrue(
            np.isfinite(
                resultado["resultado_financeiro_previsto"]
            )
        )

    def test_indicador_ausente(self):
        del self.indicadores["entradas"]

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                self.indicadores,
                self.parametros
            )

    def test_indicador_invalido(self):
        self.indicadores["entradas"] = "invalido"

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                self.indicadores,
                self.parametros
            )

    def test_indicador_booleano(self):
        self.indicadores["entradas"] = True

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                self.indicadores,
                self.parametros
            )

    def test_todos_indicadores_nulos(self):
        indicadores = {
            feature: None
            for feature in self.parametros["features"]
        }

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                indicadores,
                self.parametros
            )


if __name__ == "__main__":
    unittest.main()