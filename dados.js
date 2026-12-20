// Base de demonstração isolada da planilha e das chaves da versão publicada.
(() => {
  'use strict';
  if (window.ESCALA_SERVIDOR === true || (window.location?.origin==='https://brunoserra123.github.io' &&
      new URLSearchParams(window.location.search).get('modo')==='online')) return;
  const chave = 'perpetuo-socorro:escala-mobile:demonstracao:v1:registros';
  const pessoas = [
    'Ana Lima', 'Bruno', 'Clara Alves', 'Davi Reis', 'Elisa Cruz',
    'Felipe Rosa', 'Helena Melo', 'João Dias', 'Lívia Rocha', 'Miguel Sá'
  ];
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
    const voluntarios = pessoas.filter(n => n !== 'Bruno');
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
          (_, j) => voluntarios[(2 * i + j) % voluntarios.length]);
        linhas.push({ data, ...missa, acolitos: grupo.join(', ') });
      }
    }
    return linhas;
  }

  let persistente = true;
  let memoria = null;

  function salvar(linhas) {
    if (!Array.isArray(linhas)) throw new TypeError('A escala precisa ser uma lista.');
    memoria = JSON.stringify(linhas);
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
      const linhas = JSON.parse(memoria);
      if (Array.isArray(linhas)) return linhas;
    } catch { /* Não substitui dados corrompidos até o próximo salvamento explícito. */ }
    return [];
  }

  ler();
  window.escalaLocal = Object.freeze({
    nomes: () => pessoas.slice(),
    grade, ler, salvar,
    reset: () => salvar(exemplos()),
    get persistente() { return persistente; }
  });
})();
