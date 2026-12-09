# Operacionalização do detector Sagacitas

## Artefatos e execução

O serviço usa `models/modelo_fraude_retreinado.joblib` e `models/parametros_fraude.joblib`. O carregamento acontece sob demanda, uma vez por processo. O módulo não lê o notebook nem a base de treinamento em tempo de requisição. O modelo não é retreinado por esta API.

Na raiz de `ml/`, instale as dependências e inicie a API:

```powershell
python -m pip install -r requirements.txt
python -m uvicorn main:app --app-dir src --host 127.0.0.1 --port 8000
```

O endpoint de inferência é `POST /fraudes/prever`; a documentação interativa fica em `/docs`.

## Contrato

O serviço recebe os atributos Java em camelCase (também aceita snake_case). A validação requer estas chaves:

`dataHora`, `idadeCliente`, `tipoConta`, `tipoTransacao`, `modalidade`, `categoria`, `valor`, `saldoAntes`, `destinoNovo`, `idadeContaDestinoDias`, `transacoes24h`.

`transacaoId` é opcional para a inferência. `saldoDepois` pode ser enviado pelo Java, mas não é feature do modelo. Dados inválidos ou incompatíveis recebem `status: "NAO_AVALIADO"`, motivo e `score`/`suspeita` nulos. Entradas válidas recebem `status: "PROCESSADO"`, score entre 0 e 1 e a classificação pelo limiar persistido. A classificação é uma indicação de suspeita; o score não foi calibrado e não confirma fraude.

Exemplo de resposta avaliada:

```json
{
  "transacaoId": 42,
  "suspeita": false,
  "score": 0.12,
  "versaoModelo": "modelo_fraude_retreinado",
  "status": "PROCESSADO",
  "motivo": null
}
```

## Pré-processamento reproduzido

O módulo Python replica o Notebook 05: normalização textual e de acentos, preenchimento de categoria ausente por `nao_informada`, idade inválida pela mediana persistida, idade de conta destino ausente por `-1`, quantidade negativa de transações pela mediana persistida, criação de `hora`, `dia_semana` e `prop_saldo`, one-hot encoding e alinhamento às 29 features persistidas. Não se recalculam medianas com a requisição.

Os domínios aceitos e as combinações observadas de `tipo_transacao` e `modalidade` estão em `parametros_fraude.joblib`, junto das features, medianas, limiar e versão. Isso mantém a inferência independente da base original.

## Versões do ambiente

As versões são fixadas em `requirements.txt`. Componentes diretamente usados no detector/API: Python 3.12 (imagem Docker), Pandas 3.1.2, NumPy 2.5.5, Scikit-learn 1.6.1, Joblib 1.6.0, FastAPI 0.165.2, Pydantic 2.14.4 e Uvicorn 0.55.0.

O limiar definitivo é `0.5`, carregado de `parametros_fraude.joblib`. A Decision Tree retreinada e a avaliação comparativa permanecem documentadas no Notebook 05; a API não treina nem reavalia desempenho.
