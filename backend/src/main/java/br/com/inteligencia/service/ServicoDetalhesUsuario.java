package br.com.inteligencia.service;

import br.com.inteligencia.repository.UsuarioRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class ServicoDetalhesUsuario implements UserDetailsService {

    private final UsuarioRepository repositorioUsuario;

    public ServicoDetalhesUsuario(UsuarioRepository usuarioRepository) {
        this.repositorioUsuario = usuarioRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String usuario) {
        return repositorioUsuario.findByUsuario(usuario)
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado."));
    }
}
