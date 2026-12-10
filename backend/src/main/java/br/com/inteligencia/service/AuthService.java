//package br.com.inteligencia.service;
//
//import br.com.inteligencia.dto.LoginRequest;
//import br.com.inteligencia.dto.LoginResponse;
//import br.com.inteligencia.model.Usuario;
//import br.com.inteligencia.repository.UsuarioRepository;
//import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
//import org.springframework.security.authentication.AuthenticationManager;
//import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
//import org.springframework.stereotype.Service;
//
//@Service
//@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
//public class AuthService {
//
//    private final AuthenticationManager authenticationManager;
//    private final UsuarioRepository usuarioRepository;
//    private final JwtService jwtService;
//
//    public AuthService(
//            AuthenticationManager authenticationManager,
//            UsuarioRepository usuarioRepository,
//            JwtService jwtService
//    ) {
//        this.authenticationManager = authenticationManager;
//        this.usuarioRepository = usuarioRepository;
//        this.jwtService = jwtService;
//    }
//
//    public LoginResponse autenticar(LoginRequest request) {
//        authenticationManager.authenticate(
//                new UsernamePasswordAuthenticationToken(request.usuario(), request.senha())
//        );
//        Usuario usuario = usuarioRepository.findByUsuario(request.usuario())
//                .orElseThrow();
//        return new LoginResponse(jwtService.gerar(usuario), "Bearer",
//                jwtService.validadeSegundos());
//    }
//}
