package br.com.inteligencia.dto;

import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.TipoOportunidade;
import java.util.List;

public record ClienteEstrategicoResponse(
        Long clienteId,
        CategoriaRisco risco,
        String segmento,
        List<TipoOportunidade> oportunidades
) {
}