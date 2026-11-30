import { toJpeg, toPng } from 'html-to-image';
import { SLIDE_H, SLIDE_W } from '../components/SlideView';

const opcoes = { width: SLIDE_W, height: SLIDE_H, pixelRatio: 1, cacheBust: true };

function baixar(url: string, nome: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
}

export function nomeArquivo(base: string): string {
  const limpo = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return limpo || 'carrossel';
}

export async function exportarPngs(nos: HTMLElement[], base: string) {
  const nome = nomeArquivo(base);
  for (let i = 0; i < nos.length; i++) {
    const url = await toPng(nos[i], opcoes);
    baixar(url, `${nome}-${String(i + 1).padStart(2, '0')}.png`);
  }
}

export async function exportarPdf(nos: HTMLElement[], base: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [SLIDE_W, SLIDE_H], hotfixes: ['px_scaling'] });
  for (let i = 0; i < nos.length; i++) {
    // JPEG mantém o PDF leve para upload no LinkedIn (PNG gerava ~50 MB).
    const url = await toJpeg(nos[i], { ...opcoes, quality: 0.92, backgroundColor: '#ffffff' });
    if (i > 0) pdf.addPage([SLIDE_W, SLIDE_H], 'portrait');
    pdf.addImage(url, 'JPEG', 0, 0, SLIDE_W, SLIDE_H);
  }
  pdf.save(`${nomeArquivo(base)}.pdf`);
}
