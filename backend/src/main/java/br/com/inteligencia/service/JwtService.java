//package br.com.inteligencia.service;
//
//import br.com.inteligencia.model.Usuario;
//import io.jsonwebtoken.Claims;
//import io.jsonwebtoken.Jwts;
//import io.jsonwebtoken.security.Keys;
//import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.stereotype.Service;
//
//import javax.crypto.SecretKey;
//import java.nio.charset.StandardCharsets;
//import java.time.Instant;
//import java.util.Date;
//
//@Service
//@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
//public class JwtService {
//
//    private final SecretKey chave;
//    private final long validadeMs;
//
//    public JwtService(
//            @Value("${jwt.secret}") String segredo,
//            @Value("${jwt.expiration}") long validadeMs
//    ) {
//        if (segredo == null || segredo.getBytes(StandardCharsets.UTF_8).length < 32) {
//            throw new IllegalStateException("JWT_SECRET deve ter pelo menos 32 bytes.");
//        }
//        if (validadeMs <= 0) {
//            throw new IllegalStateException("JWT_EXPIRATION deve ser maior que zero.");
//        }
//        this.chave = Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8));
//        this.validadeMs = validadeMs;
//    }
//
//    public String gerar(Usuario usuario) {
//        Instant agora = Instant.now();
//        return Jwts.builder()
//                .subject(usuario.getUsername())
//                .claim("perfil", usuario.getPerfil().name())
//                .issuedAt(Date.from(agora))
//                .expiration(Date.from(agora.plusMillis(validadeMs)))
//                .signWith(chave)
//                .compact();
//    }
//
//    public Claims validar(String token) {
//        return Jwts.parser()
//                .verifyWith(chave)
//                .build()
//                .parseSignedClaims(token)
//                .getPayload();
//    }
//
//    public long validadeSegundos() {
//        return validadeMs / 1000;
//    }
//}
