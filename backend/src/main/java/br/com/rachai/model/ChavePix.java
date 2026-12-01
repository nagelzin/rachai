package br.com.rachai.model;

import java.util.Locale;

/** Validação de formato; não consulta o banco nem confirma titularidade. */
public record ChavePix(String tipo, String chave) {
    public static ChavePix validar(String tipo, String chave) {
        String t = tipo == null ? "" : tipo.strip().toUpperCase(Locale.ROOT);
        String c = chave == null ? "" : chave.strip();
        if (t.isEmpty() && c.isEmpty()) return null;
        if (t.isEmpty() || c.isEmpty())
            throw new IllegalArgumentException(
                    "Informe o tipo e a chave Pix, ou deixe ambos vazios.");
        boolean valido;
        switch (t) {
            case "CPF", "CNPJ" -> {
                c = c.replaceAll("[. /-]", "").toUpperCase(Locale.ROOT);
                valido = c.matches(t.equals("CPF") ? "[0-9]{11}" : "[A-Z0-9]{12}[0-9]{2}");
            }
            case "EMAIL" -> {
                c = c.toLowerCase(Locale.ROOT);
                valido = c.length() <= 77 && c.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
            }
            case "TELEFONE" -> {
                c = c.replaceAll("[ ()-]", "");
                valido = c.matches("\\+[1-9][0-9]{7,14}");
            }
            case "ALEATORIA" -> {
                c = c.toLowerCase(Locale.ROOT);
                valido = c.matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}");
            }
            default -> valido = false;
        }
        if (!valido)
            throw new IllegalArgumentException(
                    "Confira o formato da chave Pix e o tipo selecionado.");
        return new ChavePix(t, c);
    }
}
