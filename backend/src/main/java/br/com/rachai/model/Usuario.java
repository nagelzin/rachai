package br.com.rachai.model;

import jakarta.persistence.*;

import java.util.Locale;

@Entity
@Table(name = "usuarios")
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(length = 254, unique = true)
    private String email;

    @Column(name = "senha_hash", length = 255)
    private String senhaHash;

    @Column(name = "pix_tipo", length = 10)
    private String pixTipo;

    @Column(name = "pix_chave", length = 254)
    private String pixChave;

    public ChavePix getPix() {
        return pixChave == null ? null : new ChavePix(pixTipo, pixChave);
    }

    public void atualizarPix(String tipo, String chave) {
        var pix = ChavePix.validar(tipo, chave);
        pixTipo = pix == null ? null : pix.tipo();
        pixChave = pix == null ? null : pix.chave();
    }

    protected Usuario() {}

    public Usuario(String nome) {
        this.nome = nome;
    }

    public Usuario(String nome, String email, String senhaHash) {
        this.nome = nome.strip();
        this.email = normalizarEmail(email);
        this.senhaHash = senhaHash;
    }

    public static String normalizarEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public String getSenhaHash() {
        return senhaHash;
    }
}
