import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { formatMoney } from '../services/money.js';
import Feedback from './Feedback.jsx';
import Saldos from './Saldos.jsx';
import PixRecebedor from './PixRecebedor.jsx';
import './contas-grupo.css';

export default function ContasGrupo({
  grupoId,
  revisao,
  usuarioId,
  onAlterados,
}) {
  const [aba, setAba] = useState('acertos');
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [mostrarResumo, setMostrarResumo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erroAcao, setErroAcao] = useState('');
  const chave = `${grupoId}-${revisao}-${tentativa}`;
  const atual = resultado?.chave === chave ? resultado : null;
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.consultarAcertos(grupoId, controller.signal),
      api.consultarProgresso(grupoId, controller.signal),
    ])
      .then(([dados, progresso]) => {
        if (!controller.signal.aborted)
          setResultado({ chave, dados, progresso });
      })
      .catch((erro) => {
        if (!controller.signal.aborted)
          setResultado({ chave, erro: erro.message });
      });
    return () => controller.abort();
  }, [grupoId, chave]);
  async function compartilhar(copiar) {
    setMensagem('');
    try {
      if (copiar) {
        await navigator.clipboard.writeText(atual.dados.resumo);
        setMensagem('Resumo copiado.');
      } else
        await navigator.share({
          title: 'Resumo Rachaí',
          text: atual.dados.resumo,
        });
    } catch (erro) {
      if (erro.name !== 'AbortError') {
        setMostrarResumo(true);
        setMensagem('Selecione e copie o texto do resumo abaixo.');
      }
    }
  }
  async function registrar(a) {
    if (
      ocupado ||
      !window.confirm(
        `Registrar que ${a.devedorNome} já pagou ${formatMoney(a.valor)} a ${a.recebedorNome}? Confirme somente se o pagamento realmente ocorreu.`,
      )
    )
      return;
    setOcupado(true);
    setErroAcao('');
    setMensagem('');
    try {
      await api.registrarAcerto(grupoId, {
        devedorId: a.devedorId,
        recebedorId: a.recebedorId,
        valor: a.valor,
        revisao: atual.dados.revisao,
      });
      setMensagem('Pagamento registrado.');
      onAlterados();
    } catch (e) {
      setErroAcao(e.message);
      setTentativa((n) => n + 1);
    } finally {
      setOcupado(false);
    }
  }
  async function cancelar(a) {
    if (
      ocupado ||
      !window.confirm(
        'Cancelar este registro de pagamento? O histórico será preservado e as pendências serão recalculadas.',
      )
    )
      return;
    setOcupado(true);
    setErroAcao('');
    setMensagem('');
    try {
      await api.cancelarAcerto(grupoId, a.id, a.versao);
      setMensagem('Registro cancelado.');
      onAlterados();
    } catch (e) {
      setErroAcao(e.message);
      setTentativa((n) => n + 1);
    } finally {
      setOcupado(false);
    }
  }
  const podeRegistrar = (a) =>
    a.devedorUsuarioId === usuarioId || a.recebedorUsuarioId === usuarioId;
  const progresso = atual?.progresso;
  const abas = [
    ['acertos', 'Acertos'],
    ['saldos', 'Saldos'],
    [
      'historico',
      `Histórico${atual?.dados ? ` (${atual.dados.registros.length})` : ''}`,
    ],
  ];
  function navegarAbas(event, indice) {
    const teclas = {
      ArrowRight: (indice + 1) % 3,
      ArrowLeft: (indice + 2) % 3,
      Home: 0,
      End: 2,
    };
    if (!(event.key in teclas)) return;
    event.preventDefault();
    const destino = abas[teclas[event.key]][0];
    setAba(destino);
    document.getElementById(`contas-tab-${destino}`)?.focus();
  }
  return (
    <section
      className="card accounts-panel"
      aria-labelledby="contas-titulo"
      aria-busy={!atual}
    >
      <div className="accounts-heading">
        <h2 id="contas-titulo">Contas do grupo</h2>
        <button
          className="secondary"
          disabled={!atual || ocupado}
          onClick={() => {
            setMensagem('');
            setErroAcao('');
            setTentativa((n) => n + 1);
          }}
        >
          Atualizar
        </button>
      </div>
      {progresso?.completo && (
        <div
          className={`accounts-overview ${progresso.pendentes === 0 ? 'accounts-settled' : ''}`}
        >
          <div>
            <span>
              {progresso.semAcertos
                ? 'Nenhum acerto necessário'
                : progresso.pendentes === 0
                  ? 'Tudo acertado!'
                  : 'Falta acertar'}
            </span>
            <strong>{formatMoney(progresso.valorPendente)}</strong>
          </div>
          <div>
            {progresso.semAcertos ? (
              <p>Sem pagamentos pendentes.</p>
            ) : (
              <>
                <p>
                  {progresso.quitados} de{' '}
                  {progresso.quitados + progresso.pendentes} acertos concluídos
                </p>
                <progress
                  aria-label="Progresso dos acertos"
                  max="100"
                  value={Number(progresso.percentualConcluido)}
                />
              </>
            )}
          </div>
        </div>
      )}
      <div
        className="accounts-tabs"
        role="tablist"
        aria-label="Contas do grupo"
      >
        {abas.map(([id, titulo], indice) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`contas-tab-${id}`}
            aria-controls={`contas-painel-${id}`}
            aria-selected={aba === id}
            tabIndex={aba === id ? 0 : -1}
            onKeyDown={(e) => navegarAbas(e, indice)}
            onClick={() => setAba(id)}
          >
            {titulo}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="contas-painel-saldos"
        aria-labelledby="contas-tab-saldos"
        hidden={aba !== 'saldos'}
        tabIndex={0}
      >
        {aba === 'saldos' && (
          <Saldos
            grupoId={grupoId}
            usuarioId={usuarioId}
            revisao={`${revisao}-${tentativa}`}
            compacto
          />
        )}
      </div>
      {!atual && <p role="status">Calculando acertos…</p>}
      <Feedback error={erroAcao || atual?.erro} success={mensagem} />
      {atual?.dados && !atual.dados.completo && (
        <p role="status">
          Corrija as despesas incompletas indicadas nos saldos antes de gerar
          acertos ou compartilhar o resumo.
        </p>
      )}
      <div
        role="tabpanel"
        id="contas-painel-acertos"
        aria-labelledby="contas-tab-acertos"
        hidden={aba !== 'acertos'}
        tabIndex={0}
      >
        <h3>Quem paga para quem</h3>
        {atual?.dados?.completo && (
          <>
            {!atual.dados.sugestoes.length && (
              <p>Nenhum pagamento pendente neste momento.</p>
            )}
            <ul className="balance-list">
              {atual.dados.sugestoes.map((a) => (
                <li
                  key={`${a.devedorId}-${a.recebedorId}`}
                  className={
                    a.devedorUsuarioId === usuarioId
                      ? 'personal-payment-pending'
                      : undefined
                  }
                >
                  {a.devedorUsuarioId === usuarioId && (
                    <p className="personal-payment-label">
                      Seu pagamento pendente
                    </p>
                  )}
                  <p>
                    <strong>{a.devedorNome}</strong> paga a{' '}
                    <strong>{a.recebedorNome}</strong>
                  </p>
                  <p className="balance-result">{formatMoney(a.valor)}</p>
                  <PixRecebedor
                    key={a.recebedorPix?.chave ?? 'sem-pix'}
                    pix={a.recebedorPix}
                    nome={a.recebedorNome}
                  />
                  {podeRegistrar(a) && (
                    <button
                      className="secondary"
                      disabled={ocupado}
                      onClick={() => registrar(a)}
                    >
                      {a.devedorUsuarioId === usuarioId
                        ? 'Registrar que paguei'
                        : 'Confirmar que recebi'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div
        role="tabpanel"
        id="contas-painel-historico"
        aria-labelledby="contas-tab-historico"
        hidden={aba !== 'historico'}
        tabIndex={0}
      >
        {atual?.dados && !atual.dados.registros.length && (
          <p>Nenhum pagamento registrado ainda.</p>
        )}
        {!!atual?.dados?.registros?.length && (
          <section aria-label="Histórico de pagamentos">
            <h3>Pagamentos registrados</h3>
            <p>
              Registros informados por quem pagou ou recebeu, sem verificação
              bancária.
            </p>
            <ul className="balance-list">
              {[...atual.dados.registros].reverse().map((a) => (
                <li key={a.id}>
                  <p>
                    {a.devedorNome} → {a.recebedorNome} ·{' '}
                    <strong>{formatMoney(a.valor)}</strong>
                  </p>
                  <p>
                    {a.status === 'PAGO' ? 'Pago' : 'Registro cancelado'} ·{' '}
                    {a.criadoEm.slice(0, 10).split('-').reverse().join('/')}
                  </p>
                  {a.status === 'PAGO' && podeRegistrar(a) && (
                    <button
                      className="text-button"
                      disabled={ocupado}
                      onClick={() => cancelar(a)}
                    >
                      Cancelar registro
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <details className="accounts-explanation">
        <summary>Como os valores são calculados?</summary>
        <p>
          Saldos comparam o que cada pessoa pagou nas despesas com sua parte no
          consumo. Eles não descontam os pagamentos entre participantes.
        </p>
        <p>
          Acertos mostram o que ainda falta pagar após os pagamentos
          registrados. O progresso considera a quantidade de acertos; novas
          despesas ou correções podem mudar esses valores.
        </p>
        {progresso?.completo && (
          <p>Pagamentos registrados: {formatMoney(progresso.valorPago)}.</p>
        )}
      </details>
      <p className="balance-note">
        Registros informados pelos participantes. O Rachaí não transfere
        dinheiro.
      </p>
      {atual?.dados?.completo && (
        <div className="accounts-sharing">
          <button
            className="secondary"
            aria-expanded={mostrarResumo}
            aria-controls="accounts-resumo"
            onClick={() => setMostrarResumo(!mostrarResumo)}
          >
            Resumo do grupo
          </button>
          {mostrarResumo && (
            <div id="accounts-resumo">
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => compartilhar(true)}
                >
                  Copiar resumo
                </button>
                {typeof navigator.share === 'function' && (
                  <button
                    className="secondary"
                    onClick={() => compartilhar(false)}
                  >
                    Compartilhar resumo
                  </button>
                )}
              </div>
              <label htmlFor="resumo-grupo">Resumo para compartilhar</label>
              <textarea
                id="resumo-grupo"
                rows={10}
                readOnly
                value={atual.dados.resumo}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
