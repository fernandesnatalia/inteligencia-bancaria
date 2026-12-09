import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd


PASTA_ML = Path(__file__).resolve().parents[1]

sys.path.insert(0, str(PASTA_ML / "src"))

from indicadores_financeiros import calcular_indicadores
from processamento_dados import preparar_natureza_economica

from previsao_financeira import (
    carregar_modelo,
    validar_artefatos,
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
        self.assertEqual(self.modelo.n_features_in_, 7)
        self.assertEqual(self.parametros["versao_modelo"], "previsao-v1")
        self.assertEqual(self.parametros["periodo_dias"], 30)
        self.assertEqual(self.parametros["horizonte_dias"], 30)
        self.assertEqual(self.parametros["origem_dados"], "PAGBANK")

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
            np.isfinite(resultado["resultado_financeiro_previsto"])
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
            np.isfinite(resultado["resultado_financeiro_previsto"])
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

    def test_indicadores_nao_finitos(self):
        for valor in [np.inf, -np.inf, np.nan]:
            with self.subTest(valor=valor):
                indicadores = self.indicadores.copy()
                indicadores["saldo_medio"] = valor

                with self.assertRaises(ValueError):
                    preprocessar_indicadores(
                        indicadores,
                        self.parametros
                    )

    def test_indicadores_negativos_invalidos(self):
        campos = [
            "entradas",
            "saidas",
            "ticket_medio",
            "frequencia_transacional"
        ]

        for campo in campos:
            with self.subTest(campo=campo):
                indicadores = self.indicadores.copy()
                indicadores[campo] = -1

                with self.assertRaises(ValueError):
                    preprocessar_indicadores(
                        indicadores,
                        self.parametros
                    )

    def test_frequencia_transacional_fracionaria(self):
        self.indicadores["frequencia_transacional"] = 32.5

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                self.indicadores,
                self.parametros
            )

    def test_resultado_financeiro_inconsistente(self):
        self.indicadores["resultado_financeiro"] = 1000.0

        with self.assertRaises(ValueError):
            preprocessar_indicadores(
                self.indicadores,
                self.parametros
            )

    def test_saldos_e_resultado_negativos_validos(self):
        self.indicadores["entradas"] = 1000.0
        self.indicadores["saidas"] = 3000.0
        self.indicadores["resultado_financeiro"] = -2000.0
        self.indicadores["saldo_consolidado"] = -4000.0
        self.indicadores["saldo_medio"] = -3500.0

        resultado = prever_resultado_financeiro(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertTrue(
            np.isfinite(resultado["resultado_financeiro_previsto"])
        )

    def test_artefatos_incompativeis(self):
        alteracoes = {
            "features": list(reversed(self.parametros["features"])),
            "periodo_dias": 90,
            "horizonte_dias": 90,
            "origem_dados": "CONSOLIDADA",
            "versao_modelo": "invalida"
        }

        for chave, valor in alteracoes.items():
            with self.subTest(chave=chave):
                parametros = self.parametros.copy()
                parametros[chave] = valor

                with self.assertRaises(ValueError):
                    validar_artefatos(
                        self.modelo,
                        parametros
                    )

    def test_equivalencia_com_notebook(self):
        referencias = [
            {
                "id_cliente": 1187,
                "indicadores": {
                    "entradas": 6.9,
                    "saidas": 10247.58,
                    "resultado_financeiro": -10240.68,
                    "saldo_consolidado": -81438.41,
                    "saldo_medio": -77871.10066666668,
                    "ticket_medio": 728.16,
                    "frequencia_transacional": 16
                },
                "esperado": -8522.5111
            },
            {
                "id_cliente": 1041,
                "indicadores": {
                    "entradas": 6.29,
                    "saidas": 5724.65,
                    "resultado_financeiro": -5718.36,
                    "saldo_consolidado": -5133.55,
                    "saldo_medio": -2604.164,
                    "ticket_medio": 221.41193548387099,
                    "frequencia_transacional": 31
                },
                "esperado": 237.3321
            },
            {
                "id_cliente": 1022,
                "indicadores": {
                    "entradas": 16045.02,
                    "saidas": 8910.74,
                    "resultado_financeiro": 7134.28,
                    "saldo_consolidado": 57180.08,
                    "saldo_medio": 61484.74066666667,
                    "ticket_medio": 731.3205714285715,
                    "frequencia_transacional": 35
                },
                "esperado": 7069.8549
            }
        ]

        for referencia in referencias:
            with self.subTest(cliente=referencia["id_cliente"]):
                resultado = prever_resultado_financeiro(
                    referencia["indicadores"],
                    self.modelo,
                    self.parametros
                )

                self.assertAlmostEqual(
                    resultado["resultado_financeiro_previsto"],
                    referencia["esperado"],
                    places=4
                )

    def test_inferencia_carteira_demonstrativa(self):
        data_referencia = pd.Timestamp("2026-11-30")

        df = pd.read_csv(PASTA_ML / "data" / "historico_financeiro.csv")

        df = df.loc[df["instituicao"] == "PAGBANK"].copy()

        df = preparar_natureza_economica(df)

        historico = df.loc[
            df["data_hora"].dt.normalize().le(data_referencia)
        ].copy()

        indicadores = calcular_indicadores(
            historico,
            data_referencia,
            self.parametros["periodo_dias"]
        )

        indicadores = indicadores.dropna(
            subset=self.parametros["features"],
            how="all"
        )

        self.assertEqual(len(indicadores), 200)
        self.assertFalse(indicadores["id_cliente"].duplicated().any())

        previsoes = []

        for _, cliente in indicadores.iterrows():
            dados = {
                feature: (
                    None if pd.isna(cliente[feature])
                    else cliente[feature]
                )
                for feature in self.parametros["features"]
            }

            resultado = prever_resultado_financeiro(
                dados,
                self.modelo,
                self.parametros
            )

            self.assertEqual(resultado["horizonte_dias"], 30)
            self.assertEqual(resultado["versao_modelo"], "previsao-v1")

            previsoes.append(resultado["resultado_financeiro_previsto"])

        previsoes = np.array(previsoes)

        self.assertEqual(len(previsoes), 200)
        self.assertTrue(np.isfinite(previsoes).all())
        self.assertEqual(int((previsoes < 0).sum()), 92)
        self.assertEqual(int((previsoes > 0).sum()), 108)


if __name__ == "__main__":
    unittest.main()