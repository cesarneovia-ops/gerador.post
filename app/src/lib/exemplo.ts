// Exemplo baseado no "Exemplo 1" do banco de referências do projeto.
// Autor fica como placeholder de propósito: o validador sinaliza até ser preenchido.
export const EXEMPLO = {
  titulo_projeto: 'Reunião sem dono',
  tema_pilar: 'Gestão',
  autor_nome: '[PREENCHER: Seu Nome]',
  autor_handle: '[PREENCHER: @seuhandle]',
  slides: [
    { numero: 1, tipo: 'capa', tag: 'GESTÃO', titulo: 'Sua reunião não tem **dono**', corpo: 'Três ajustes que cortam retrabalho entre áreas.' },
    { numero: 2, tipo: 'conteudo', tag: 'O CENÁRIO', titulo: 'O problema não é a pauta', corpo: 'A maioria das reuniões improdutivas termina com ações atribuídas a departamentos inteiros. Na prática, essas ações saem da sala sem nenhum responsável.' },
    { numero: 3, tipo: 'conteudo', tag: 'O ERRO', titulo: '"O time de operações" não executa', corpo: 'Quando a ação vai para "o pessoal do comercial", cada pessoa assume que outra vai fazer. O resultado é cobrança tardia e retrabalho.' },
    { numero: 4, tipo: 'conteudo', tag: 'AJUSTE 1', titulo: 'Uma ação, um nome', corpo: 'Toda ação sai da reunião com um único nome responsável. Nunca um departamento, nunca dois nomes dividindo a mesma entrega.' },
    { numero: 5, tipo: 'conteudo', tag: 'AJUSTE 2', titulo: 'Prazo com data e hora', corpo: '"Assim que possível" não é prazo. Data e hora definidas tornam a cobrança objetiva e evitam a negociação depois que o prazo passou.' },
    { numero: 6, tipo: 'conteudo', tag: 'AJUSTE 3', titulo: 'Critério de pronto antes', corpo: 'Defina o que significa "pronto" antes de encerrar a reunião. Sem isso, a entrega volta para ajuste e o retrabalho começa de novo.' },
    { numero: 7, tipo: 'conteudo', tag: 'A VIRADA', titulo: 'Clareza antes de ferramenta', corpo: 'Eficiência raramente nasce de uma ferramenta nova. Quase sempre nasce de clareza sobre quem faz o quê e até quando, combinado na própria reunião.' },
    { numero: 8, tipo: 'checklist', tag: 'NA PRÁTICA', titulo: 'Antes de encerrar a reunião', itens: ['Cada ação tem um único nome', 'Cada prazo tem data e hora', 'O critério de pronto foi dito em voz alta'] },
    { numero: 9, tipo: 'cta', tag: 'PRÓXIMO PASSO', titulo: 'O que mais trava a execução depois que a reunião acaba?', corpo: 'Salve este carrossel para consultar na próxima reunião e envie para quem lidera times com você.' },
  ],
};
