import { useState } from 'react';
import {
  combinacaoValida, especificacao, MAX_TEMA, MIN_TEMA,
  type Angulo, type Formato, type Rede, type Tamanho,
} from '../../../supabase/functions/_shared/contrato';
import { chamarGerador, type RespostaAngulos, type RespostaFinal } from '../lib/api';

export const AUTOR = { nome: 'César Rodrigues', handle: '[PREENCHER: @seuhandle]' };

interface Props {
  abrirNoRenderizador: (json: string) => void;
}

export function Gerador({ abrirNoRenderizador }: Props) {
  const [rede, setRede] = useState<Rede>('linkedin');
  const [formato, setFormato] = useState<Formato>('post');
  const [tamanho, setTamanho] = useState<Tamanho>('longo');
  const [tema, setTema] = useState('');
  const [anonimizado, setAnonimizado] = useState(false);
  const [angulos, setAngulos] = useState<Angulo[] | null>(null);
  const [final, setFinal] = useState<RespostaFinal | null>(null);
  const [carregando, setCarregando] = useState<null | 'angulos' | 'final'>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const spec = especificacao(rede, formato, formato === 'post' ? tamanho : undefined);
  const temaOk = tema.trim().length >= MIN_TEMA && tema.length <= MAX_TEMA;
  const base = { rede, formato, tamanho: formato === 'post' ? tamanho : undefined, tema };

  function mudarRede(r: Rede) {
    setRede(r);
    if (!combinacaoValida(r, formato)) setFormato('post');
    limpar();
  }
  function limpar() {
    setAngulos(null);
    setFinal(null);
    setErro(null);
  }

  async function gerarAngulos() {
    setCarregando('angulos');
    setErro(null);
    setFinal(null);
    try {
      const r = await chamarGerador<RespostaAngulos>({ etapa: 'angulos', ...base });
      setAngulos(r.angulos);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(null);
    }
  }

  async function gerarFinal(angulo: Angulo) {
    setCarregando('final');
    setErro(null);
    try {
      setFinal(await chamarGerador<RespostaFinal>({ etapa: 'final', ...base, angulo }));
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(null);
    }
  }

  const textoCompleto = final
    ? [final.titulo, final.texto, final.hashtags.length ? final.hashtags.join(' ') : ''].filter(Boolean).join('\n\n')
    : '';

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoCompleto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro('Não foi possível copiar. Selecione o texto manualmente.');
    }
  }

  function enviarCarrossel() {
    if (!final?.carrossel) return;
    abrirNoRenderizador(JSON.stringify({ ...final.carrossel, autor_nome: AUTOR.nome, autor_handle: AUTOR.handle }, null, 2));
  }

  return (
    <div className="gerador">
      <section className="painel">
        <fieldset className="opcoes">
          <legend>Rede</legend>
          {(['linkedin', 'instagram'] as Rede[]).map((r) => (
            <label key={r}><input type="radio" name="rede" checked={rede === r} onChange={() => mudarRede(r)} /> {r === 'linkedin' ? 'LinkedIn' : 'Instagram'}</label>
          ))}
        </fieldset>
        <fieldset className="opcoes">
          <legend>Formato</legend>
          {(['post', 'artigo', 'carrossel'] as Formato[]).map((f) => (
            <label key={f} className={!combinacaoValida(rede, f) ? 'desabilitado' : ''}>
              <input type="radio" name="formato" disabled={!combinacaoValida(rede, f)} checked={formato === f} onChange={() => { setFormato(f); limpar(); }} />
              {' '}{f === 'post' ? 'Post' : f === 'artigo' ? 'Artigo' : 'Carrossel'}
            </label>
          ))}
        </fieldset>
        {formato === 'post' && (
          <fieldset className="opcoes">
            <legend>Tamanho</legend>
            {(['curto', 'longo'] as Tamanho[]).map((t) => (
              <label key={t}><input type="radio" name="tamanho" checked={tamanho === t} onChange={() => { setTamanho(t); limpar(); }} /> {t === 'curto' ? 'Curto' : 'Longo'}</label>
            ))}
          </fieldset>
        )}
        <p className="dica">{spec.rotulo}: {spec.minCaracteres}–{spec.maxCaracteres} caracteres, até {spec.maxHashtags} hashtags.</p>

        <label htmlFor="tema">Tema, relato ou notícia</label>
        <textarea id="tema" className="tema" maxLength={MAX_TEMA} value={tema} onChange={(e) => { setTema(e.target.value); limpar(); }}
          placeholder="Cole aqui o relato, a transcrição do áudio ou o resumo da notícia." />
        <p className="dica">{tema.length}/{MAX_TEMA}</p>

        <label className="confirmacao">
          <input type="checkbox" checked={anonimizado} onChange={(e) => setAnonimizado(e.target.checked)} />
          Confirmo que o texto não tem nomes de pessoas, clientes ou números internos sem anonimizar. Ele será enviado à Claude API.
        </label>

        <div className="acoes">
          <button disabled={!temaOk || !anonimizado || carregando !== null} onClick={gerarAngulos}>
            {carregando === 'angulos' ? 'Gerando ângulos…' : 'Gerar 3 ângulos'}
          </button>
        </div>
        {erro && <p className="status status--erro" role="alert">{erro}</p>}
      </section>

      <section className="resultado">
        {angulos && (
          <div className="angulos">
            <h2>Escolha o ângulo</h2>
            {angulos.map((a, i) => (
              <article key={i} className="angulo">
                <span className="angulo__tipo">{a.tipo}</span>
                <p className="angulo__gancho">{a.gancho}</p>
                <p className="angulo__resumo">{a.resumo}</p>
                <button disabled={carregando !== null} onClick={() => gerarFinal(a)}>
                  {carregando === 'final' ? 'Escrevendo…' : 'Usar este ângulo'}
                </button>
              </article>
            ))}
          </div>
        )}

        {final && (
          <div className="final">
            <h2>{spec.rotulo}</h2>
            {final.avisos.length > 0 && (
              <ul className="achados">{final.avisos.map((a, i) => <li key={i} className="achado achado--aviso">{a}</li>)}</ul>
            )}
            {final.pendencias.length > 0 && (
              <div className="pendencias">
                <strong>Antes de publicar, complete:</strong>
                <ul>{final.pendencias.map((p, i) => <li key={i}>{p}</li>)}</ul>
              </div>
            )}
            <pre className="final__texto">{textoCompleto}</pre>
            <p className="dica">{[...final.texto].length} caracteres no texto.</p>
            <div className="acoes">
              <button onClick={copiar}>{copiado ? 'Copiado' : 'Copiar texto'}</button>
              {final.carrossel && <button onClick={enviarCarrossel}>Abrir carrossel no renderizador</button>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
