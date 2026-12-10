//package br.com.inteligencia.model;
//
//import jakarta.persistence.Column;
//import jakarta.persistence.Entity;
//import jakarta.persistence.EnumType;
//import jakarta.persistence.Enumerated;
//import jakarta.persistence.GeneratedValue;
//import jakarta.persistence.GenerationType;
//import jakarta.persistence.Id;
//import jakarta.persistence.Table;
//import org.springframework.security.core.GrantedAuthority;
//import org.springframework.security.core.authority.SimpleGrantedAuthority;
//import org.springframework.security.core.userdetails.UserDetails;
//
//import java.util.Collection;
//import java.util.List;
//
//@Entity
//@Table(name = "usuarios")
//public class Usuario implements UserDetails {
//
//    @Id
//    @GeneratedValue(strategy = GenerationType.IDENTITY)
//    private Long id;
//
//    @Column(nullable = false, unique = true, length = 100)
//    private String usuario;
//
//    @Column(nullable = false)
//    private String senhaHash;
//
//    @Enumerated(EnumType.STRING)
//    @Column(nullable = false, length = 40)
//    private PerfilAcesso perfil;
//
//    protected Usuario() {
//    }
//
//    public Usuario(String usuario, String senhaHash, PerfilAcesso perfil) {
//        this.usuario = usuario;
//        this.senhaHash = senhaHash;
//        this.perfil = perfil;
//    }
//
//    public Long getId() {
//        return id;
//    }
//
//    public PerfilAcesso getPerfil() {
//        return perfil;
//    }
//
//    @Override
//    public String getUsername() {
//        return usuario;
//    }
//
//    @Override
//    public String getPassword() {
//        return senhaHash;
//    }
//
//    @Override
//    public Collection<? extends GrantedAuthority> getAuthorities() {
//        return List.of(new SimpleGrantedAuthority(perfil.autoridade()));
//    }
//}
//