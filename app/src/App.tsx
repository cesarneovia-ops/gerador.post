import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Renderizador } from './components/Renderizador';
import { Gerador } from './components/Gerador';
import { Login } from './components/Login';
import { supabase } from './lib/supabase';
import { EXEMPLO } from './lib/exemplo';

type Aba = 'gerar' | 'renderizar';

export default function App() {
  const [aba, setAba] = useState<Aba>(supabase ? 'gerar' : 'renderizar');
  const [jsonCarrossel, setJsonCarrossel] = useState(() => JSON.stringify(EXEMPLO, null, 2));
  const [sessao, setSessao] = useState<Session | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="app">
      <header className="app__topo">
        <div>
          <h1>Gerador de Postagens</h1>
          <p>LinkedIn e Instagram: post, artigo e carrossel.</p>
        </div>
        {sessao && supabase && (
          <button className="sair" onClick={() => supabase!.auth.signOut()}>Sair</button>
        )}
      </header>

      <nav className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'gerar'} onClick={() => setAba('gerar')}>Gerar texto</button>
        <button role="tab" aria-selected={aba === 'renderizar'} onClick={() => setAba('renderizar')}>Renderizar carrossel</button>
      </nav>

      <main>
        {aba === 'gerar' && (
          !supabase
            ? <p className="painel status">Geração desligada: configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY. O renderizador funciona sem isso.</p>
            : !sessao
              ? <Login />
              : <Gerador abrirNoRenderizador={(j) => { setJsonCarrossel(j); setAba('renderizar'); }} />
        )}
        {aba === 'renderizar' && <Renderizador texto={jsonCarrossel} setTexto={setJsonCarrossel} />}
      </main>
    </div>
  );
}
