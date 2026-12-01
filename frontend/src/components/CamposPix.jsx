export default function CamposPix({ pix, onChange, disabled }) {
  return (
    <fieldset disabled={disabled} className="pix-fields">
      <legend>Chave Pix (opcional)</legend>
      <p className="balance-note">
        Informe uma chave já cadastrada no seu banco. Ela será exibida aos
        membros dos seus grupos nos acertos em que você tem a receber.
      </p>
      <label htmlFor="pix-tipo">Tipo de chave</label>
      <select
        id="pix-tipo"
        value={pix.tipo}
        onChange={(e) => onChange({ tipo: e.target.value, chave: '' })}
      >
        <option value="">Não informar</option>
        <option value="CPF">CPF</option>
        <option value="CNPJ">CNPJ</option>
        <option value="EMAIL">E-mail</option>
        <option value="TELEFONE">Telefone</option>
        <option value="ALEATORIA">Chave aleatória</option>
      </select>
      {pix.tipo && (
        <>
          <label htmlFor="pix-chave">Sua chave Pix</label>
          <input
            id="pix-chave"
            value={pix.chave}
            required
            maxLength={254}
            autoComplete="off"
            type={pix.tipo === 'EMAIL' ? 'email' : 'text'}
            aria-describedby="pix-ajuda"
            onChange={(e) => onChange({ ...pix, chave: e.target.value })}
          />
          <small id="pix-ajuda">
            {pix.tipo === 'TELEFONE'
              ? 'Inclua +, código do país e DDD. Exemplo: +5551999999999.'
              : 'Copie a chave do seu aplicativo bancário para evitar erros.'}
          </small>
        </>
      )}
    </fieldset>
  );
}
