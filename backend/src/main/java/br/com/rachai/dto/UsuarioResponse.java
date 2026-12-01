package br.com.rachai.dto;

import br.com.rachai.model.Usuario;

public record UsuarioResponse(
        Long id, String nome, String email, br.com.rachai.model.ChavePix pix) {
    public static UsuarioResponse from(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNome(), u.getEmail(), u.getPix());
    }
}
