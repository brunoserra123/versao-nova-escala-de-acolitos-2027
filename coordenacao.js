'use strict';

// Coordenação da prévia. As funções acompanham a linha da missa em cada modo de teste.
(() => {
  const funcoes = [
    'Missal / Livrário', 'Cruz (cruciferário)', 'Ceroferário 1', 'Ceroferário 2',
    'Turíbulo / Naveta', 'Credência / Lavabo', 'Sineta', 'Auxiliar geral'
  ];
  const chave = row => row.data.split('/').reverse().join('-') + ' ' + row.horario;
  const equipe = row => [...new Set(String(row.acolitos || '').split(',')
    .map(n => n.trim()).filter(n => n && !/vaga aberta/i.test(n)))];
  const horario = slot => slot.day + ', ' + slot.date.slice(0, 5) + ' às ' + slot.time;
  const linha = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);

  function elemento(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = 'coord-' + classe;
    if (texto != null) el.textContent = texto;
    return el;
  }

  function botao(texto, acao, classe = 'botao') {
    const b = elemento('button', classe, texto);
    b.type = 'button';
    b.onclick = acao;
    return b;
  }

  function seletor(rotulo, itens, atual) {
    const el = elemento('select', 'campo');
    el.setAttribute('aria-label', rotulo);
    for (const [id, texto] of itens) el.append(new Option(texto, id));
    el.value = atual;
    return el;
  }

  function resumo(rows, nomes) {
    const contagem = new Map(nomes.map(n => [n, 0]));
    let missas = 0, inscricoes = 0;
    for (const row of rows) {
      const pessoas = equipe(row);
      if (pessoas.length) missas++;
      for (const n of pessoas) {
        contagem.set(n, (contagem.get(n) || 0) + 1);
        inscricoes++;
      }
    }
    const lista = [...contagem].filter(([, n]) => n).sort(([a, x], [b, y]) =>
      y - x || a.localeCompare(b, 'pt-BR'));
    const sem = nomes.filter(n => !contagem.get(n));
    return { missas, inscricoes, lista, sem };
  }

  function limiteHistorico() {
    const hoje = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' })
      .format(new Date()).split('/').reverse().join('-');
    const data = new Date(hoje + 'T12:00:00Z');
    data.setUTCDate(data.getUTCDate() - 7);
    return data.toISOString().slice(0, 10);
  }

  window.abrirCoordenacao = function abrirCoordenacao(ctx) {
    if (document.querySelector('dialog.coord-dialog[open]')) return;
    let rows = ctx.rows.slice(), slot = ctx.slots.find(s => s.key === ctx.inicio) || ctx.slots[0];
    let alterado = false, salvando = false, conflito = false, versaoAviso = 0;
    const compartilhada = !!ctx.compartilhada;
    const online = ctx.online === true;
    const ambiente = online ? 'Escala 2027' : compartilhada ? 'Teste compartilhado' : 'Simulação local';
    const noMes = row => chave(row).slice(0, 7) === ctx.refMes;
    const dialog = elemento('dialog', 'dialog');
    dialog.setAttribute('aria-labelledby', 'coord-titulo');
    const topo = elemento('header', 'topo');
    const titulo = elemento('h2', 'titulo', 'Coordenação');
    titulo.id = 'coord-titulo';
    const fechar = botao('×', () => descartar(() => dialog.close()), 'fechar');
    fechar.setAttribute('aria-label', 'Fechar coordenação');
    topo.append(titulo, fechar);
    const abas = elemento('nav', 'abas');
    abas.setAttribute('aria-label', 'Seções da coordenação');
    const corpo = elemento('section', 'corpo');
    const status = elemento('div', 'status');
    status.setAttribute('role', 'status');
    const secoes = { painel: 'Painel', funcoes: 'Funções', relatorio: 'Relatório' };
    for (const [id, texto] of Object.entries(secoes)) {
      const b = botao(texto, () => {
        if (!b.hasAttribute('aria-current')) descartar(() => exibir(id));
      }, 'aba');
      b.dataset.secao = id;
      abas.append(b);
    }
    dialog.append(topo, elemento('p', 'simulacao', ambiente + ' · ' + ctx.mes), abas, corpo, status);
    dialog.addEventListener('cancel', e => {
      if (salvando) return e.preventDefault();
      if (alterado) {
        e.preventDefault();
        descartar(() => dialog.close());
      }
    });
    dialog.onclose = () => dialog.remove();

    function confirmar(pergunta, acao, prosseguir) {
      const caixa = elemento('dialog', 'dialog');
      caixa.classList.add('coord-confirmacao');
      caixa.setAttribute('aria-label', online ? 'Confirmar alteração na Escala 2027' : compartilhada ? 'Confirmar alteração no teste compartilhado' : 'Confirmar alteração local');
      const botoes = elemento('div', 'acoes');
      botoes.append(botao('Cancelar', () => caixa.close()), botao(acao, () => {
        caixa.close();
        return prosseguir();
      }, 'perigo'));
      caixa.append(elemento('p', '', pergunta), botoes);
      caixa.onclose = () => caixa.remove();
      dialog.append(caixa);
      caixa.showModal();
    }

    function descartar(prosseguir) {
      if (salvando) return;
      if (!alterado) return prosseguir();
      confirmar('Há alterações na equipe que ainda não foram salvas. Quer descartá-las?',
        'Descartar', () => { alterado = false; prosseguir(); });
    }

    function bloquearEnvio(ativo) {
      salvando = ativo;
      fechar.disabled = ativo;
      abas.inert = corpo.inert = ativo || conflito;
      corpo.setAttribute('aria-busy', String(ativo));
    }

    async function salvar(novas, aba, mensagem) {
      if (salvando || conflito) return;
      ++versaoAviso;
      bloquearEnvio(true);
      status.textContent = online ? 'Salvando na Escala 2027…' : compartilhada ? 'Salvando no teste compartilhado…' : 'Salvando…';
      try {
        const envio = ctx.salvar(novas);
        if (typeof envio?.then === 'function') await envio;
      } catch (erro) {
        conflito = Number(erro?.status ?? erro?.code) === 409;
        const motivo = erro?.message || (conflito ? 'A escala foi alterada.' : 'Não foi possível salvar. Tente novamente.');
        status.textContent = conflito
          ? motivo + ' Feche o painel e abra novamente para carregar a escala atualizada.'
          : motivo;
        return;
      } finally {
        bloquearEnvio(false);
        if (conflito) fechar.focus();
      }
      rows = novas;
      alterado = false;
      exibir(aba);
      status.textContent = mensagem;
    }

    async function copiar(texto) {
      const aviso = ++versaoAviso;
      const mensagem = '*' + ambiente + ' · Perpétuo Socorro*\n' + texto;
      try {
        await navigator.clipboard.writeText(mensagem);
        if (aviso !== versaoAviso) return;
        status.textContent = 'Texto copiado. Cole no WhatsApp quando quiser.';
      } catch {
        if (aviso !== versaoAviso) return;
        const campo = elemento('textarea', 'copia');
        campo.readOnly = true;
        campo.setAttribute('aria-label', 'Texto para copiar');
        campo.value = mensagem;
        status.replaceChildren('Selecione e copie o texto abaixo.', campo);
        campo.focus();
        campo.select();
      }
    }

    function exibir(id) {
      ++versaoAviso;
      for (const b of abas.children) {
        if (b.dataset.secao === id) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      }
      corpo.replaceChildren();
      status.replaceChildren();
      corpo.scrollTop = 0;
      if (id === 'funcoes') editarEquipe();
      else if (id === 'relatorio') relatorio();
      else painel();
    }

    function painel() {
      if (online && typeof ctx.gerarCodigos === 'function') {
        const link=ctx.mostrarLinkGrupo?.();
        if(link)corpo.append(elemento('h3','','Link do grupo'),link);
        corpo.append(botao('Gerador de códigos', () => {
          dialog.close();
          ctx.gerarCodigos();
        }, 'principal'));
      }
      const proximas = ctx.slots.slice(0, 4);
      corpo.append(elemento('h3', '', 'Próximas missas'));
      const porMissa = new Map(rows.map(r => [chave(r), equipe(r)]));
      for (const s of proximas) {
        const num = (porMissa.get(s.key) || []).length;
        const b = botao(horario(s), () => { slot = s; exibir('funcoes'); }, 'missa');
        b.append(elemento('span', '', num ? linha(num, 'inscrito', 'inscritos') : 'Sem equipe'));
        corpo.append(b);
      }
      if (proximas.length) {
        corpo.append(botao('Organizar a equipe de outra missa', () => exibir('funcoes')));
      } else corpo.append(elemento('p', 'nota', 'Não há mais horários neste mês.'));
      if (online) return;
      const limite = limiteHistorico();
      const antigas = r => chave(r).slice(0, 10) < limite;
      const manutencao = elemento('details', 'limpeza');
      manutencao.append(elemento('summary', '', compartilhada ? 'Limpar inscrições do teste compartilhado' : 'Limpar inscrições locais'),
        elemento('p', 'nota', compartilhada
          ? 'A limpeza remove as inscrições e as funções para todos os participantes do teste compartilhado.'
          : 'A limpeza inclui as funções das equipes e afeta somente esta simulação.'));
      for (const [filtro, titulo, referencia] of [
        [antigas, 'Limpar missas de mais de 7 dias atrás', 'de mais de 7 dias atrás, em todos os meses'],
        [noMes, 'Limpar inscrições do mês', 'de ' + ctx.mes]
      ]) {
        const total = rows.filter(filtro).reduce((n, row) => n + equipe(row).length, 0);
        const b = botao(titulo + ' (' + total + ')', () => {
          confirmar('Apagar ' + linha(total, 'inscrição', 'inscrições') + ' ' + referencia +
            ' e as respectivas funções ' + (compartilhada ? 'do teste compartilhado?' : 'desta simulação?'), 'Apagar', () => {
              const novas = rows.map(r => filtro(r) ? { ...r, acolitos: '', funcoes: {} } : r);
              return salvar(novas, 'painel', compartilhada ? 'Inscrições removidas do teste compartilhado.' : 'Inscrições locais removidas.');
            });
        }, 'perigo');
        b.disabled = !total;
        manutencao.append(b);
      }
      corpo.append(manutencao);
    }

    function editarEquipe() {
      if (!slot) {
        corpo.append(elemento('p', 'nota', 'Não há mais missas neste mês. Selecione outro mês na escala.'));
        return;
      }
      const escolher = seletor('Missa', ctx.slots.map(s => [s.key, horario(s) +
        (s.label ? ' · ' + s.label : '')]), slot.key);
      escolher.onchange = () => {
        const nova = ctx.slots.find(s => s.key === escolher.value);
        escolher.value = slot.key;
        descartar(() => { slot = nova; exibir('funcoes'); });
      };
      const idx = rows.findIndex(r => chave(r) === slot.key);
      const atual = rows[idx] || { data: slot.date, horario: slot.time, observacao: slot.label || '', acolitos: '' };
      const pessoas = new Map(equipe(atual).map(n => [n, atual.funcoes?.[n] || '']));
      const lista = elemento('div', 'lista');
      const acoes = elemento('div', 'acoes');
      const sugerir = botao('Sugerir funções', () => {
        const livres = funcoes.filter(f => ![...pessoas.values()].includes(f));
        for (const [n, f] of pessoas) if (!f) pessoas.set(n, livres.shift() || 'Auxiliar geral');
        mudou();
        redesenhar();
      });
      const gravar = botao('Salvar equipe', () => {
        const registro = { ...atual, acolitos: [...pessoas.keys()].join(', '),
          funcoes: Object.fromEntries([...pessoas].filter(([, f]) => f)) };
        const novas = rows.slice();
        novas[idx < 0 ? novas.length : idx] = registro;
        return salvar(novas, 'funcoes', online ? 'Equipe salva na Escala 2027.' : compartilhada ? 'Equipe salva no teste compartilhado.' : 'Equipe salva nesta simulação.');
      }, 'principal');
      const compartilhar = botao('Copiar equipe para WhatsApp', () => {
        copiar('*Funções da missa*\n' + horario(slot) + ' · ' + ctx.mes + '\n\n' +
          [...pessoas].map(([nome, f]) => '• ' + nome + ' — ' + (f || 'A definir')).join('\n'));
      });
      acoes.append(sugerir, gravar);
      corpo.append(elemento('h3', '', 'Missa'), escolher, lista, acoes, compartilhar);

      function mudou() {
        ++versaoAviso;
        alterado = true;
        status.textContent = 'Salve a equipe para confirmar as alterações.';
        gravar.disabled = false;
        sugerir.disabled = ![...pessoas.values()].includes('');
      }

      function redesenhar() {
        lista.replaceChildren(elemento('h3', '', 'Equipe da missa'));
        if (!pessoas.size) lista.append(elemento('p', 'nota', 'Ninguém se inscreveu nesta missa.'));
        for (const [n, funcao] of pessoas) {
          const bloco = elemento('div', 'pessoa');
          const remover = botao('Remover', () => { pessoas.delete(n); mudou(); redesenhar(); }, 'retirar');
          remover.setAttribute('aria-label', 'Remover ' + n + ' desta missa');
          const campo = seletor('Função de ' + n, [['', 'A definir'], ...funcoes.map(f => [f, f])], funcao);
          campo.onchange = () => { pessoas.set(n, campo.value); mudou(); };
          bloco.append(elemento('strong', '', n), remover, campo);
          lista.append(bloco);
        }
        const disponiveis = ctx.nomes.filter(n => !pessoas.has(n));
        if (disponiveis.length) {
          const incluir = elemento('div', 'incluir');
          const nome = seletor('Quem incluir na equipe', [['', 'Escolha um nome'],
            ...disponiveis.map(n => [n, n])], '');
          const adicionar = botao('Adicionar', () => {
            if (!nome.value) return;
            pessoas.set(nome.value, '');
            mudou();
            redesenhar();
          });
          adicionar.disabled = true;
          nome.onchange = () => { adicionar.disabled = !nome.value; };
          incluir.append(nome, adicionar);
          lista.append(incluir);
        }
        gravar.disabled = !alterado;
        sugerir.disabled = ![...pessoas.values()].includes('');
        compartilhar.disabled = !pessoas.size;
      }
      redesenhar();
    }

    function relatorio() {
      const { missas, inscricoes, lista, sem } = resumo(rows.filter(noMes), ctx.nomes);
      const totais = elemento('div', 'totais');
      for (const [n, texto] of [[missas, 'Missas com equipe'], [inscricoes, 'Inscrições'], [lista.length, 'Pessoas']]) {
        const item = elemento('div', '');
        item.append(elemento('strong', '', n), elemento('span', '', texto));
        totais.append(item);
      }
      corpo.append(totais, elemento('h3', '', 'Inscrições por pessoa'));
      if (!lista.length) corpo.append(elemento('p', 'nota', 'Ainda não há inscrições no mês.'));
      for (const [nome, num] of lista) {
        const item = elemento('p', 'item');
        item.append(elemento('span', '', nome), elemento('strong', '', linha(num, 'missa', 'missas')));
        corpo.append(item);
      }
      corpo.append(elemento('h3', '', 'Sem inscrições no mês'),
        elemento('p', 'nota', sem.join(', ') || 'Todos já se inscreveram.'),
        botao('Copiar relatório para WhatsApp', () => {
          copiar('*Inscrições · ' + ctx.mes + '*\n' +
            [linha(missas, 'missa com equipe', 'missas com equipe'), linha(inscricoes, 'inscrição', 'inscrições'),
              linha(lista.length, 'pessoa', 'pessoas')].join(' · ') + '\n\n' +
            lista.map(([n, num]) => '• ' + n + ' — ' + linha(num, 'missa', 'missas')).join('\n') +
            '\n\n*Sem inscrições*\n' + (sem.join(', ') || 'Todos já se inscreveram.'));
        }, 'principal'));
    }

    exibir(ctx.aba || 'painel');
    document.body.append(dialog);
    dialog.showModal();
  };
})();
