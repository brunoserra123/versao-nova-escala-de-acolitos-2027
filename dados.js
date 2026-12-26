// Base de demonstração isolada da planilha e das chaves da versão publicada.
(() => {
  'use strict';
  const online = window.ESCALA_SERVIDOR === true || (window.location?.origin==='https://brunoserra123.github.io' &&
      new URLSearchParams(window.location.search).get('modo')==='online');
  const chave = 'perpetuo-socorro:escala-mobile:demonstracao:v1:registros';
  const pessoas = [
    'Ana Lima', 'Bruno', 'Clara Alves', 'Davi Reis', 'Elisa Cruz',
    'Felipe Rosa', 'Helena Melo', 'João Dias', 'Lívia Rocha', 'Miguel Sá'
  ];
  const ficticios = pessoas.filter(n => n !== 'Bruno');
  const dias = [
    'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
    'Quinta-feira', 'Sexta-feira', 'Sábado'
  ];

  function grade() {
    return Object.fromEntries(dias.map((dia, i) => {
      const horas = i === 0 ? [8, 10, 12, 17, 19, 21] : i === 6 ? [18] : [19];
      return [dia, horas.map(h => ({
        horario: String(h).padStart(2, '0') + ':00', observacao: ''
      }))];
    }));
  }

  function exemplos() {
    const relogio = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });
    const hoje = Object.fromEntries(relogio.formatToParts(new Date()).map(p => [p.type, p.value]));
    // Avança por dias civis de Brasília mesmo quando o dispositivo está em outro fuso.
    const dia = new Date(Date.UTC(+hoje.year, +hoje.month - 1, +hoje.day));
    const horarios = grade();
    const linhas = [];
    for (let d = 0; d < 42; d++, dia.setUTCDate(dia.getUTCDate() + 1)) {
      const indice = dia.getUTCDay();
      if (indice !== 0 && indice !== 6) continue;
      const data = dia.toISOString().slice(0, 10).split('-').reverse().join('/');
      for (const missa of horarios[dias[indice]]) {
        if (!d && missa.horario < hoje.hour + ':' + hoje.minute) continue;
        const i = linhas.length;
        const grupo = Array.from({ length: [2, 1, 3, 0][i % 4] },
          (_, j) => ficticios[(2 * i + j) % ficticios.length]);
        linhas.push({ data, ...missa, acolitos: grupo.join(', '),
          limite:indice===6?4:[3,4,3,null][i%4],modoFuncoes:indice===6?'coordenacao':['coordenacao','pessoa','coordenacao','hora'][i%4] });
      }
    }
    return linhas;
  }

  let persistente = true;
  let memoria = null;
  let nomesLocais = null;

  function salvar(linhas) {
    if (!Array.isArray(linhas)) throw new TypeError('A escala precisa ser uma lista.');
    // Após a limpeza, guarde a lista e as inscrições juntas para restaurá-las de uma vez.
    memoria = JSON.stringify(nomesLocais ? { nomesLocais, linhas } : linhas);
    if (persistente) {
      try { window.localStorage.setItem(chave, memoria); }
      catch { persistente = false; }
    }
  }

  function ler() {
    if (persistente) {
      try { memoria = window.localStorage.getItem(chave); }
      catch { persistente = false; }
    }
    // Uma lista vazia é uma escolha válida e sobrevive ao recarregamento.
    if (memoria === null) salvar(exemplos());
    try {
      const dados = JSON.parse(memoria);
      if (Array.isArray(dados)) {
        nomesLocais = null;
        return dados;
      }
      if (Array.isArray(dados?.linhas) && Array.isArray(dados.nomesLocais)) {
        nomesLocais = dados.nomesLocais;
        return dados.linhas;
      }
    } catch { /* Não substitui dados corrompidos até o próximo salvamento explícito. */ }
    return [];
  }

  function limparChamada(){
    try{window.localStorage.removeItem('perpetuo-socorro:escala-mobile:demonstracao:v1:chamada');}catch{}
  }
  function limparExemplos() {
    limparChamada();
    const linhas = ler();
    const reais = new Set(nomesLocais || ['Bruno']);
    for (const registro of linhas) {
      const equipe = String(registro.acolitos || '').split(',').map(n => n.trim())
        .filter(n => n && !ficticios.includes(n));
      for (const nome of equipe) if (!/vaga aberta/i.test(nome)) reais.add(nome);
      registro.acolitos = equipe.join(', ');
      if (registro.funcoes) for (const nome of ficticios) delete registro.funcoes[nome];
    }
    nomesLocais = [...reais];
    salvar(linhas);
    return linhas;
  }

  if (online) {
    // A coordenação pode limpar a apresentação deste aparelho sem carregar ou editar os dados reais.
    if (window.ESCALA_ONLINE === true) window.demonstracaoLocal = Object.freeze({
      limpar() {
        if (!window.escalaRede?.coord) throw Error('Acesso da coordenação.');
        const linhas=limparExemplos();
        if(!persistente)throw Error('Este navegador não permitiu salvar a limpeza da demonstração.');
        return linhas.length;
      },
      get disponivel() {
        if (!window.escalaRede?.coord) return false;
        try {
          const entrada=window.localStorage.getItem(chave);
          return entrada===null||Array.isArray(JSON.parse(entrada));
        } catch { return false; }
      }
    });
    return;
  }
  ler();
  window.escalaLocal = Object.freeze({
    nomes: () => (nomesLocais || pessoas).slice(),
    grade, ler, salvar, limparExemplos,
    reset() {
      limparChamada();
      nomesLocais = null;
      salvar(exemplos());
    },
    get temExemplos() { return nomesLocais === null; },
    get persistente() { return persistente; }
  });
})();
