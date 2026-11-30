import { useState } from 'react';
import { supabase } from '../lib/supabase';

export function Login() {
  const [email, setEmail] = useState('');
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'enviado' | 'erro'>('idle');
  const [msg, setMsg] = useState('');

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setEstado('enviando');
    // shouldCreateUser: false => ninguém cria conta pela tela; só o usuário já cadastrado entra.
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + window.location.pathname },
    });
    if (error) {
      setEstado('erro');
      setMsg('Não foi possível enviar o link. Confira o e-mail cadastrado.');
    } else {
      setEstado('enviado');
      setMsg('Link de acesso enviado. Abra o e-mail neste mesmo navegador.');
    }
  }

  return (
    <form className="painel login" onSubmit={entrar}>
      <label htmlFor="email">Entrar com link por e-mail</label>
      <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit" disabled={estado === 'enviando'}>Enviar link</button>
      {msg && <p className={`status ${estado === 'erro' ? 'status--erro' : ''}`}>{msg}</p>}
    </form>
  );
}
