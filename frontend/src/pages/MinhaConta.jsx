import { useState } from 'react';
import { api } from '../services/api.js';
import CamposPix from '../components/CamposPix.jsx';
import Feedback from '../components/Feedback.jsx';

export default function MinhaConta({ usuario, onAtualizar }) {
  const [pix, setPix] = useState(usuario.pix ?? { tipo: '', chave: '' });
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  async function salvar(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setErro('');
    setMensagem('');
    try {
      const conta = await api.atualizarPix(pix);
      setPix(conta.pix ?? { tipo: '', chave: '' });
      onAtualizar(conta);
      setMensagem(conta.pix ? 'Chave Pix salva.' : 'Chave Pix removida.');
    } catch (e) {
      setErro(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="content">
      <a className="back-link" href="#">
        ← Meus grupos
      </a>
      <section className="card auth-card">
        <h1>Minha conta</h1>
        <p>
          {usuario.nome}
          <br />
          {usuario.email}
        </p>
        <form onSubmit={salvar} aria-busy={busy}>
          <CamposPix
            pix={pix}
            disabled={busy}
            onChange={(valor) => {
              setPix(valor);
              setMensagem('');
            }}
          />
          <p className="balance-note">
            Para remover sua chave, selecione “Não informar” e salve.
          </p>
          <Feedback error={erro} success={mensagem} />
          <button className="primary" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar chave Pix'}
          </button>
        </form>
      </section>
    </main>
  );
}
