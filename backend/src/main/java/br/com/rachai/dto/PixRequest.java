package br.com.rachai.dto;

import jakarta.validation.constraints.Size;

public record PixRequest(@Size(max = 10) String tipo, @Size(max = 254) String chave) {}
