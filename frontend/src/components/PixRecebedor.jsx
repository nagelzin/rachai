import { useId, useState } from 'react';

export default function PixRecebedor({ pix, nome }) {
  const id = useId();
  const [mensagem, setMensagem] = useState('');
  async function copiar() {
    try {
      await navigator.clipboard.writeText(pix.chave);
      setMensagem('Chave Pix copiada.');
    } catch {
      const campo = document.getElementById(id);
      campo?.focus();
      campo?.select();
      setMensagem(
        'Não foi possível copiar automaticamente. Selecione e copie a chave acima.',
      );
    }
  }
  if (!pix) return <p className="balance-note">Chave Pix não informada.</p>;
  return (
    <div className="pix-receiver">
      <label htmlFor={id}>Chave Pix de {nome}</label>
      <input
        id={id}
        readOnly
        value={pix.chave}
        onFocus={(e) => e.target.select()}
      />
      <button type="button" className="secondary" onClick={copiar}>
        Copiar chave Pix
      </button>
      <p role="status">{mensagem}</p>
      <small>Confira o nome do recebedor no banco antes de pagar.</small>
    </div>
  );
}
