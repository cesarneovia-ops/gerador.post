import { useMemo, useRef, useState } from 'react';
import { SlideView, SLIDE_W } from './components/SlideView';
import { validar } from './lib/schema';
import { exportarPdf, exportarPngs } from './lib/exportar';
import { EXEMPLO } from './lib/exemplo';

const ESCALA = 0.3;

export default function App() {
  const [texto, setTexto] = useState(() => JSON.stringify(EXEMPLO, null, 2));
  const [exportando, setExportando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const { carrossel, achados } = useMemo(() => validar(texto), [texto]);
  const erros = achados.filter((a) => a.severidade === 'erro').length;

  async function exportar(tipo: 'png' | 'pdf') {
    if (!carrossel) return;
    const nos = refs.current.slice(0, carrossel.slides.length).filter((n): n is HTMLDivElement => !!n);
    setExportando(true);
    setFalha(null);
    try {
      await document.fonts.ready;
      if (tipo === 'png') await exportarPngs(nos, carrossel.titulo_projeto);
      else await exportarPdf(nos, carrossel.titulo_projeto);
    } catch (e) {
      setFalha(`Falha na exportação: ${(e as Error).message}`);
    } finally {
      setExportando(false);
    }
  }

  return (
    <div className="app">
      <header className="app__topo">
        <h1>Gerador de Carrossel</h1>
        <p>Cole o JSON gerado no projeto Claude. Nada sai do seu navegador.</p>
      </header>

      <main className="app__grade">
        <section className="painel">
          <label htmlFor="json">JSON do carrossel</label>
          <textarea id="json" spellCheck={false} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <div className="acoes">
            <button disabled={!carrossel || exportando} onClick={() => exportar('pdf')}>Baixar PDF (LinkedIn)</button>
            <button disabled={!carrossel || exportando} onClick={() => exportar('png')}>Baixar PNGs (Instagram)</button>
          </div>
          {exportando && <p className="status">Gerando arquivos…</p>}
          {falha && <p className="status status--erro">{falha}</p>}
          <ul className="achados" aria-live="polite">
            {achados.length === 0 && <li className="achado achado--ok">Tudo dentro das regras.</li>}
            {achados.map((a, i) => (
              <li key={i} className={`achado achado--${a.severidade}`}>
                <strong>{a.severidade === 'erro' ? 'Erro' : 'Aviso'} · {a.local}:</strong> {a.mensagem}
              </li>
            ))}
          </ul>
          {erros > 0 && <p className="status status--erro">Corrija os erros para liberar a exportação.</p>}
        </section>

        <section className="previa">
          {carrossel?.slides.map((s, i) => (
            <div key={i} className="previa__moldura" style={{ width: SLIDE_W * ESCALA, height: 1350 * ESCALA }}>
              <div style={{ transform: `scale(${ESCALA})`, transformOrigin: 'top left' }}>
                <SlideView ref={(el) => { refs.current[i] = el; }} slide={s} carrossel={carrossel} total={carrossel.slides.length} />
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
