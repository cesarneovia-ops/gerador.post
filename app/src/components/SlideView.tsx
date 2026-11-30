import { forwardRef } from 'react';
import { segmentarDestaque, type Carrossel, type Slide } from '../lib/schema';

export const SLIDE_W = 1080;
export const SLIDE_H = 1350;

function Destacado({ texto }: { texto: string }) {
  return (
    <>
      {segmentarDestaque(texto).map((s, i) =>
        s.destaque ? <span key={i} className="destaque">{s.texto}</span> : <span key={i}>{s.texto}</span>,
      )}
    </>
  );
}

interface Props {
  slide: Slide;
  carrossel: Carrossel;
  total: number;
}

export const SlideView = forwardRef<HTMLDivElement, Props>(function SlideView({ slide, carrossel, total }, ref) {
  return (
    <div ref={ref} className={`slide slide--${slide.tipo}`} style={{ width: SLIDE_W, height: SLIDE_H }}>
      {slide.tag && <div className="slide__tag">{slide.tag}</div>}
      <div className="slide__conteudo">
        <h2 className="slide__titulo"><Destacado texto={slide.titulo} /></h2>
        {slide.tipo === 'checklist' && slide.itens ? (
          <ul className="slide__itens">
            {slide.itens.map((item, i) => (
              <li key={i}><span className="slide__check">✓</span><Destacado texto={item} /></li>
            ))}
          </ul>
        ) : (
          slide.corpo && <p className="slide__corpo"><Destacado texto={slide.corpo} /></p>
        )}
      </div>
      <footer className="slide__rodape">
        <div>
          <strong>{carrossel.autor_nome}</strong>
          <span>{carrossel.autor_handle}</span>
        </div>
        <span className="slide__pagina">{slide.numero}/{total}{slide.tipo !== 'cta' ? ' →' : ''}</span>
      </footer>
    </div>
  );
});
