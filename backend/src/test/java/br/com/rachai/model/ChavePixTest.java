package br.com.rachai.model;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class ChavePixTest {
    @Test
    void opcionalENormalizada() {
        assertNull(ChavePix.validar(null, null));
        assertNull(ChavePix.validar(" ", " "));
        assertEquals("ana@example.com", ChavePix.validar("EMAIL", " Ana@Example.com ").chave());
        assertEquals("12345678901", ChavePix.validar("CPF", "123.456.789-01").chave());
        assertEquals("12345678000190", ChavePix.validar("CNPJ", "12.345.678/0001-90").chave());
        assertEquals("+5551999999999", ChavePix.validar("TELEFONE", "+55 (51) 99999-9999").chave());
        assertEquals(
                "123e4567-e89b-12d3-a456-426655440000",
                ChavePix.validar("ALEATORIA", "123E4567-E89B-12D3-A456-426655440000").chave());
    }

    @Test
    void rejeitaTipoAusenteOuFormatoIncompativel() {
        for (String[] dados :
                new String[][] {
                    {"", "123"},
                    {"CPF", ""},
                    {"CPF", "123"},
                    {"CNPJ", "abc"},
                    {"EMAIL", "sem-arroba"},
                    {"TELEFONE", "51999999999"},
                    {"ALEATORIA", "abc"},
                    {"OUTRO", "abc"}
                }) {
            assertThrows(
                    IllegalArgumentException.class, () -> ChavePix.validar(dados[0], dados[1]));
        }
    }
}
