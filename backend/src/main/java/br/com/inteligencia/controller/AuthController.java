//package br.com.inteligencia.controller;
//
//import br.com.inteligencia.dto.LoginRequest;
//import br.com.inteligencia.dto.LoginResponse;
//import br.com.inteligencia.service.AuthService;
//import jakarta.validation.Valid;
//import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
//import org.springframework.web.bind.annotation.PostMapping;
//import org.springframework.web.bind.annotation.RequestBody;
//import org.springframework.web.bind.annotation.RequestMapping;
//import org.springframework.web.bind.annotation.RestController;
//
//@RestController
//@RequestMapping("/api/auth")
//@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
//public class AuthController {
//
//    private final AuthService authService;
//
//    public AuthController(AuthService authService) {
//        this.authService = authService;
//    }
//
//    @PostMapping("/login")
//    public LoginResponse login(@RequestBody @Valid LoginRequest request) {
//        return authService.autenticar(request);
//    }
//}
//