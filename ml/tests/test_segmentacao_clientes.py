import sys
import unittest

from pathlib import Path

import numpy as np


sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1] / "src")
)

from segmentacao_clientes import (
    carregar_modelo,
    preprocessar_indicadores,
    classificar_cliente
)


class TestSegmentacaoClientes(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.modelo, cls.parametros = carregar_modelo()

    def setUp(self):
        self.indicadores = {
            "entradas": 2842.23,
            "saidas": 5653.61,
            "saldo_consolidado": -8891.92,
            "ticket_medio": 228.398780,
            "frequencia_transacional": 41
        }

    def test_carregar_modelo(self):
        self.assertEqual(self.modelo.n_clusters, 3)
        self.assertEqual(len(self.parametros["features"]), 5)

    def test_preprocessar_indicadores(self):
        resultado = preprocessar_indicadores(
            self.indicadores,
            self.parametros
        )

        self.assertEqual(resultado.shape, (1, 5))
        self.assertTrue(np.isfinite(resultado).all())

    def test_baixa_movimentacao_financeira(self):
        resultado = classificar_cliente(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(resultado["cluster"], 0)

        self.assertEqual(
            resultado["segmento"],
            "Baixa movimentação financeira"
        )

    def test_pressao_financeira_elevada(self):
        indicadores = {
            "entradas": 11688.45,
            "saidas": 24310.15,
            "saldo_consolidado": -28763.92,
            "ticket_medio": 863.10,
            "frequencia_transacional": 45.64
        }

        resultado = classificar_cliente(
            indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(resultado["cluster"], 1)

        self.assertEqual(
            resultado["segmento"],
            "Pressão financeira elevada"
        )

    def test_alta_atividade_transacional(self):
        indicadores = {
            "entradas": 28924.00,
            "saidas": 38129.51,
            "saldo_consolidado": 5838.64,
            "ticket_medio": 589.835083,
            "frequencia_transacional": 120
        }

        resultado = classificar_cliente(
            indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(resultado["cluster"], 2)

        self.assertEqual(
            resultado["segmento"],
            "Alta atividade transacional"
        )

    def test_cliente_sem_entradas(self):
        indicadores = {
            "entradas": 0.00,
            "saidas": 11281.11,
            "saldo_consolidado": -25895.51,
            "ticket_medio": 354.080000,
            "frequencia_transacional": 34
        }

        resultado = classificar_cliente(
            indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(resultado["cluster"], 0)

    def test_indicador_obrigatorio_ausente(self):
        del self.indicadores["entradas"]

        with self.assertRaises(ValueError):
            classificar_cliente(
                self.indicadores,
                self.modelo,
                self.parametros
            )

    def test_indicador_com_tipo_invalido(self):
        self.indicadores["entradas"] = "invalido"

        with self.assertRaises(ValueError):
            classificar_cliente(
                self.indicadores,
                self.modelo,
                self.parametros
            )

    def test_indicador_nulo(self):
        self.indicadores["entradas"] = None

        resultado = classificar_cliente(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertIn(resultado["cluster"], [0, 1, 2])

    def test_todos_indicadores_nulos(self):
        indicadores = {
            feature: None
            for feature in self.parametros["features"]
        }

        with self.assertRaises(ValueError):
            classificar_cliente(
                indicadores,
                self.modelo,
                self.parametros
            )

    def test_versao_modelo(self):
        resultado = classificar_cliente(
            self.indicadores,
            self.modelo,
            self.parametros
        )

        self.assertEqual(
            resultado["versao_modelo"],
            "segmentacao-v1"
        )


if __name__ == "__main__":
    unittest.main()