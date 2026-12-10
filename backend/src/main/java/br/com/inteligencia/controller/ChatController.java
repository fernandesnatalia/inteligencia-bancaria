package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ChatRequest;
import br.com.inteligencia.dto.ChatResponse;
import br.com.inteligencia.service.AssistenteService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final AssistenteService assistenteService;

    public ChatController(AssistenteService assistenteService) {
        this.assistenteService = assistenteService;
    }

    @PostMapping
    public ChatResponse conversar(@Valid @RequestBody ChatRequest request) {
        return new ChatResponse(
                assistenteService.conversar(
                        request.conversaId(),
                        request.mensagem(),
                        request.clienteId(),
                        request.dataReferencia()));
    }
}