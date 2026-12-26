// Painel privado da coordenação. O cadastro, a escala e a presença têm fontes distintas.
(() => {
  'use strict';
  const caminhos = {
    painel: 'M3 3h7v9H3z M14 3h7v5h-7z M3 16h7v5H3z M14 12h7v9h-7z',
    pessoas: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M13.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 3.7a4 4 0 0 1 0 6.6 M18 14.5c2 .6 3 2 3 4V20',
    agenda: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 3v4 M17 3v4 M3 10h18 M8 15l2.5 2.5 5-5',
    barras: 'M3 3v17h18 M8 16v-4 M13 16V6 M18 16V9',
    compartilhar: 'M9 8V6h4V2l8 7-8 7v-4H9c-3 0-5 2-6 5V15c0-4 2-7 6-7Z M3 20h18',
    x: 'M6 6l12 12M6 18 18 6',
    esquerda: 'M15 5l-7 7 7 7', direita: 'M9 5l7 7-7 7',
    atualizar: 'M20 5v5h-5 M4 19v-5h5 M20 10A8 8 0 0 0 5 7 M4 14a8 8 0 0 0 15 3',
    aviso: 'M11 4a1.2 1.2 0 0 1 2 0l9 15a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z M12 9v4 M12 16v.2',
    ok: 'M4 12l5 5L20 6', hora: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2',
    qr: 'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M14 14h3v3h-3z M21 14v3 M14 21h3 M21 21h-.1',
    copiar: 'M9 9h12v12H9z M5 15H3V3h12v2'
  };
  const icone = nome => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ico');
    path.setAttribute('d', caminhos[nome]);
    svg.append(path);
    return svg;
  };
  function el(tag, classe = '', texto = '') {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto !== '') no.textContent = texto;
    return no;
  }
  function botao(texto, acao, classe, simbolo) {
    const no = el('button', classe);
    no.type = 'button';
    if (simbolo) no.append(icone(simbolo));
    if (texto) no.append(el('span', '', texto));
    no.onclick = acao;
    return no;
  }
  function atalho(rotulo, simbolo, acao) {
    const no = botao('', acao, 'pc-icone', simbolo);
    no.title = rotulo;
    no.setAttribute('aria-label', rotulo);
    return no;
  }
  function campo(titulo, id, opcoes, valor, aoMudar) {
    const no = el('label', 'pc-campo');
    const select = el('select');
    select.id = id;
    for (const [k, v] of opcoes) select.append(new Option(v, k));
    select.value = valor;
    select.onchange = () => aoMudar(select.value);
    no.append(el('span', '', titulo), select);
    return no;
  }
  const contar = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const plural = n => contar(n, 'missa', 'missas');
  const diaSemana = d => new Date(d.slice(0, 10) + 'T12:00:00Z').getUTCDay();
  const diaVizinho = (d, n) => new Date(Date.parse(d.slice(0, 10) + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const data = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const quando = d => ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][diaSemana(d)] + ', ' + data(d) + ' às ' + d.slice(11);
  const porNome = (a, b) => a.localeCompare(b, 'pt-BR');
  const chegou = (m, agora) => m.chave <= agora;
  const status = (m, p, agora) => !chegou(m, agora) ? 'Agendada' :
    p.presente === true ? 'Presente' : p.presente === false ? 'Falta' : 'Sem registro';
  const tom = st => st === 'Presente' ? 'pc-sim' : st === 'Falta' ? 'pc-nao' : st === 'Sem registro' ? 'pc-falta' : '';
  let aberto;
  function fechar() {
    if (!aberto) return;
    const anterior = aberto;
    aberto = null;
    anterior.close();
    anterior.remove();
  }
  function abrir(ctx) {
    if (aberto?.open) return;
    let mes = ctx.mes, aba = 'Inicio', dados, carregando = false, salvando = false;
    let pessoa = '', horario = '', fim = '', todos = false, mostrarNomes = false;
    let versao = 0;
    const modal = el('dialog');
    aberto = modal;
    modal.id = 'painelEscala';
    modal.setAttribute('aria-labelledby', 'pcTitulo');
    modal.onclose = () => {
      if (aberto === modal) aberto = null;
      modal.remove();
    };
    modal.oncancel = ev => { if (salvando) ev.preventDefault(); };
    const ativo = () => aberto === modal && modal.open;
    const topo = el('div', 'pc-topo');
    const titulo = el('h2', '', 'Painel da coordenação');
    titulo.id = 'pcTitulo';
    const sair = atalho('Fechar painel', 'x', fechar);
    sair.id = 'painelFechar';
    topo.append(titulo, sair);
    const barra = el('div', 'pc-barra');
    const voltar = atalho('Mês anterior', 'esquerda', () => carregar(window.agenda.shift(mes, -1)));
    const avancar = atalho('Próximo mês', 'direita', () => carregar(window.agenda.shift(mes, 1)));
    const periodo = el('strong');
    const atualizar = atalho('Atualizar painel', 'atualizar', () => carregar(mes));
    barra.append(voltar, periodo, avancar, atualizar);
    const menu = el('nav', 'pc-menu');
    menu.setAttribute('aria-label', 'Seções do painel');
    const botoes = new Map();
    for (const [id, nome, ic] of [
      ['Inicio', 'Visão geral', 'painel'], ['Presenca', 'Presença', 'agenda'],
      ['Frequencia', 'Frequência', 'barras'], ['Partilhar', 'Compartilhar', 'compartilhar']
    ]) {
      const bot = botao(nome, () => { if (aba !== id && !salvando) { aba = id; exibir(); } }, '', ic);
      bot.id = 'painel' + id;
      botoes.set(id, bot);
      menu.append(bot);
    }
    const aviso = el('p', 'pc-aviso');
    aviso.setAttribute('role', 'status');
    aviso.hidden = true;
    const corpo = el('div', 'pc-conteudo');
    modal.append(topo, barra, menu, aviso, corpo);
    document.body.append(modal);
    modal.showModal();
    function mensagem(texto = '', alerta = false) {
      aviso.className = alerta ? 'pc-aviso pc-alerta' : 'pc-aviso';
      aviso.textContent = texto;
      aviso.hidden = !texto;
    }
    function erro(err, texto) {
      if (!ativo()) return;
      if (err?.status === 401 || err?.status === 403) {
        fechar();
        ctx.erro(err);
        return;
      }
      mensagem(texto || err?.message || 'Confira sua conexão e atualize o painel.', true);
    }
    function travar() {
      const bloquear = carregando || salvando;
      modal.setAttribute('aria-busy', String(bloquear));
      sair.disabled = salvando;
      voltar.disabled = bloquear || (ctx.online && mes <= '2027-01');
      avancar.disabled = bloquear || (ctx.online && mes >= '2027-12');
      atualizar.disabled = bloquear;
      for (const btn of botoes.values()) btn.disabled = bloquear || !dados;
      for (const campo of corpo.querySelectorAll('button,select')) campo.disabled = bloquear;
    }
    async function carregar(novoMes, alerta = '') {
      if (!ativo() || carregando || salvando || (ctx.online && !novoMes.startsWith('2027-'))) return;
      const mudou = novoMes !== mes;
      if (mudou) { horario = ''; fim = ''; todos = false; mostrarNomes = false; }
      mes = novoMes;
      periodo.textContent = window.agenda.monthLabel(mes).replace(' de ', ' ');
      carregando = true;
      dados = null;
      versao++;
      corpo.replaceChildren(el('p', 'pc-vazio', 'Carregando a escala…'));
      travar();
      mensagem();
      try {
        const resultado = await ctx.resumo(mes);
        if (!ativo()) return;
        dados = {
          ativos: [...new Set(resultado.ativos)].sort(porNome),
          pendentes: resultado.pendentes,
          missas: [...resultado.missas].sort((a, b) => a.chave.localeCompare(b.chave))
        };
        exibir();
        if (alerta) mensagem(alerta, true);
      } catch (err) {
        dados = null;
        if (!ativo()) return;
        corpo.replaceChildren(botao('Tentar novamente', () => carregar(mes), 'pc-principal', 'atualizar'));
        erro(err);
      } finally {
        carregando = false;
        if (ativo()) travar();
      }
    }
    function exibir() {
      versao++;
      corpo.replaceChildren();
      corpo.scrollTop = 0;
      mensagem();
      for (const [id, bot] of botoes) bot.setAttribute('aria-pressed', String(aba === id));
      if (!ctx.online) corpo.append(el('div', 'pc-demo', 'Demonstração · Dados de exemplo'));
      if (aba === 'Inicio') inicio();
      if (aba === 'Presenca') presenca();
      if (aba === 'Frequencia') frequencia();
      if (aba === 'Partilhar') compartilhar();
    }
    function inicio() {
      const futuras = dados.missas.filter(m => m.chave > ctx.agora());
      const vazias = futuras.filter(m => !m.equipe.length);
      const completas = futuras.filter(m => m.limite > 0 && m.equipe.length >= m.limite);
      const inscritos = new Set(dados.missas.flatMap(m => m.equipe.map(p => p.nome)));
      const livres = dados.ativos.filter(n => !inscritos.has(n));
      const destaque = el('section', 'pc-destaque' + (vazias.length ? ' pc-atencao' : ''));
      const resumo = el('div');
      resumo.append(
        el('h3', '', vazias.length ? plural(vazias.length) + ' sem equipe' :
          futuras.length ? 'Todas as missas têm equipe' : 'Mês sem próximos horários'),
        el('p', '', vazias.length ? 'Próxima sem equipe · ' + quando(vazias[0].chave) :
          futuras.length ? 'Confira quem já se inscreveu para servir.' : 'Consulte a presença e a frequência deste mês.')
      );
      destaque.append(icone(vazias.length ? 'aviso' : 'ok'), resumo);
      const grupos = el('div', 'pc-indicadores');
      for (const [n, texto, simbolo, cor] of [
        [dados.ativos.length, 'Participantes ativos', 'pessoas', ''],
        [dados.pendentes, 'Pedidos de acesso', 'hora', dados.pendentes ? ' pc-pedidos' : ''],
        [completas.length, 'Missas completas', 'agenda', ''],
        [livres.length, 'Sem inscrição no mês', 'barras', '']
      ]) {
        const k = el('div', 'pc-indicador' + cor);
        k.append(icone(simbolo), el('strong', '', n), el('span', '', texto));
        grupos.append(k);
      }
      corpo.append(destaque, grupos, el('p', 'pc-nota', 'As missas completas e sem equipe consideram os próximos horários deste mês. Os pedidos de acesso são atuais.'));
      if (vazias.length) {
        const lista = el('div', 'pc-lista');
        corpo.append(el('h3', 'pc-secao', 'Horários sem equipe'), lista);
        const preencher = () => {
          lista.replaceChildren();
          for (const m of vazias.slice(0, todos ? vazias.length : 3)) {
            const linha = el('div', 'pc-linha');
            linha.append(el('strong', '', quando(m.chave)));
            if (ctx.editar) linha.append(botao('Equipe', () => {
              fechar();
              ctx.editar(m.chave);
            }, 'pc-link', 'direita'));
            lista.append(linha);
          }
          if (vazias.length > 3) lista.append(botao(todos ? 'Ver menos' : 'Ver todos os horários (' + vazias.length + ')', () => {
            todos = !todos; preencher();
          }, 'pc-link pc-todos'));
        };
        preencher();
      }
      if (livres.length) {
        const nomes = el('div', 'pc-lista');
        const preencher = () => {
          nomes.replaceChildren();
          nomes.append(botao((mostrarNomes ? 'Ocultar' : 'Ver') + ' participantes sem inscrição (' + livres.length + ')', () => {
            mostrarNomes = !mostrarNomes; preencher();
          }, 'pc-link pc-todos', 'pessoas'));
          if (mostrarNomes) for (const nome of livres) nomes.append(botao(nome, () => {
            pessoa = nome; aba = 'Frequencia'; exibir();
          }, 'pc-link pc-pessoa', 'direita'));
        };
        preencher();
        corpo.append(nomes);
      }
    }
    function presenca() {
      const agora = ctx.agora();
      const disponiveis = dados.missas.filter(m => chegou(m, agora) && m.equipe.length).reverse();
      const linha = el('div', 'pc-presenca');
      corpo.append(el('h3', 'pc-secao pc-primeira', 'Lista de presença'),
        el('p', 'pc-nota', 'A inscrição reserva o horário. Registre quem serviu a partir do início da missa.'));
      if (!disponiveis.length) {
        corpo.append(el('p', 'pc-vazio', 'Nenhuma missa com inscritos já começou neste mês.'));
        return;
      }
      if (!disponiveis.some(m => m.chave === horario)) horario = disponiveis[0].chave;
      const opcoes = disponiveis.map(m => [m.chave, quando(m.chave)]);
      corpo.append(campo('Missa', 'painelMissa', opcoes, horario, valor => {
        horario = valor;
        mensagem();
        preencher();
      }), linha);
      const preencher = (foco = null) => {
        const missa = disponiveis.find(m => m.chave === horario);
        const equipe = missa.equipe;
        const n = equipe.filter(p => p.presente === true).length;
        const faltas = equipe.filter(p => p.presente === false).length;
        const pendentes = equipe.length - n - faltas;
        linha.replaceChildren(el('p', 'pc-totais', contar(n, 'presente', 'presentes') + ' · ' +
          contar(faltas, 'falta', 'faltas') + ' · ' + pendentes + ' sem registro'));
        for (const p of equipe) {
          const ficha = el('div', 'pc-ficha');
          const nome = el('div', 'pc-nome');
          nome.append(el('strong', '', p.nome), el('span', '', p.funcao || 'Sem função definida'));
          const acoes = el('div', 'pc-acoes');
          acoes.setAttribute('role', 'group');
          acoes.setAttribute('aria-label', 'Presença de ' + p.nome);
          for (const [valor, texto, cod, ic] of [[true, 'Presente', 'sim', 'ok'], [false, 'Falta', 'nao', 'x'], [null, 'Limpar', 'limpar', '']]) {
            if (valor === null && p.presente == null) continue;
            const escolhido = valor === p.presente;
            const bot = botao(texto, async () => {
              if (escolhido || salvando || !ativo()) return;
              if (!chegou(missa, ctx.agora())) return mensagem('Aguarde o início desta missa.', true);
              salvando = true;
              travar();
              mensagem('Salvando a presença…');
              const anterior = p.presente ?? null;
              let falha;
              try {
                await ctx.presenca(horario, p.nome, valor, anterior);
              } catch (err) { falha = err || Error('Confira a conexão.'); }
              salvando = false;
              if (!ativo()) return;
              travar();
              if (falha) {
                if (falha.status === 401 || falha.status === 403) return erro(falha);
                return carregar(mes, falha.status === 409 ?
                  'O registro mudou. Confira a lista atualizada.' :
                  'Não foi possível confirmar a gravação. Confira a lista atualizada antes de repetir.');
              }
              // Só exibir a alteração depois de confirmada pelo servidor.
              p.presente = valor;
              preencher({ nome: p.nome, cod: valor === null ? 'sim' : cod });
              mensagem(p.nome + ' · ' + (valor === null ? 'Registro removido' : texto));
            }, 'pc-escolha pc-' + cod, ic);
            bot.dataset.presenca = cod;
            if (valor !== null) bot.setAttribute('aria-pressed', String(escolhido));
            bot.setAttribute('aria-label', texto + ' · ' + p.nome);
            acoes.append(bot);
          }
          ficha.append(nome, acoes);
          linha.append(ficha);
          if (foco?.nome === p.nome) acoes.querySelector('[data-presenca="' + foco.cod + '"]')?.focus({ preventScroll: true });
        }
      };
      preencher();
      corpo.append(el('p', 'pc-nota', 'Para corrigir, escolha a outra opção. Limpar retira apenas o registro de presença e mantém a inscrição.'));
    }
    function frequencia() {
      const agora = ctx.agora();
      const porPessoa = new Map(dados.ativos.map(nome => [nome, []]));
      for (const m of dados.missas) {
        for (const p of m.equipe) {
          if (!porPessoa.has(p.nome)) porPessoa.set(p.nome, []);
          porPessoa.get(p.nome).push({ chave: m.chave, funcao: p.funcao, situacao: status(m, p, agora) });
        }
      }
      const nomes = [...porPessoa.keys()].sort(porNome);
      if (!porPessoa.has(pessoa)) pessoa = '';
      corpo.append(el('h3', 'pc-secao pc-primeira', 'Frequência mensal'),
        el('p', 'pc-nota', 'Acompanhe o mês por pessoa. Só a presença confirmada conta como missa servida.'));
      const historico = el('div');
      const opcoes = [['', 'Toda a equipe'], ...nomes.map(n => [n, n])];
      const seletor = campo('Participante', 'painelPessoa', opcoes, pessoa, valor => {
        pessoa = valor; desenhar();
      });
      corpo.append(seletor, historico);
      function desenhar() {
        historico.replaceChildren();
        const eventos = pessoa ? porPessoa.get(pessoa) : [...porPessoa.values()].flat();
        const contagem = estado => eventos.filter(r => r.situacao === estado).length;
        const totais = el('div', 'pc-indicadores pc-mes');
        for (const [k, legenda] of [['Presente', 'Presenças'], ['Falta', 'Faltas'], ['Sem registro', 'Sem registro'], ['Agendada', 'Agendadas']]) {
          const stat = el('div', 'pc-indicador ' + tom(k));
          stat.append(el('strong', '', contagem(k)), el('span', '', legenda));
          totais.append(stat);
        }
        historico.append(totais);
        if (!pessoa) {
          if (!nomes.length) {
            historico.append(el('p', 'pc-vazio', 'Sem participantes neste período.'));
            return;
          }
          const lista = el('div', 'pc-lista');
          for (const nome of nomes) {
            const regs = porPessoa.get(nome);
            const n = regs.filter(r => r.situacao === 'Presente').length;
            const linha = botao('', () => {
              pessoa = nome;
              seletor.querySelector('select').value = nome;
              desenhar();
              corpo.scrollTop = 0;
              seletor.querySelector('select').focus({preventScroll: true});
            }, 'pc-linha pc-historico');
            const desc = el('div', 'pc-nome');
            desc.append(el('strong', '', nome), el('span', '', contar(regs.length, 'inscrição', 'inscrições')));
            linha.append(desc, el('span', 'pc-etiqueta pc-sim', contar(n, 'presença', 'presenças')), icone('direita'));
            lista.append(linha);
          }
          historico.append(lista);
          return;
        }
        historico.append(el('h3', 'pc-secao', 'Histórico de ' + pessoa));
        if (!eventos.length) historico.append(el('p', 'pc-vazio', 'Sem inscrições neste mês.'));
        else {
          const lista = el('div', 'pc-lista');
          for (const r of eventos) {
            const linha = el('div', 'pc-linha');
            const desc = el('div', 'pc-nome');
            desc.append(el('strong', '', quando(r.chave)), el('span', '', r.funcao || 'Sem função definida'));
            linha.append(desc, el('span', 'pc-etiqueta ' + tom(r.situacao), r.situacao));
            lista.append(linha);
          }
          historico.append(lista);
        }
        historico.append(botao('Voltar à equipe', () => {
          pessoa = ''; seletor.querySelector('select').value = ''; desenhar(); corpo.scrollTop = 0;
        }, 'pc-link', 'esquerda'));
      }
      desenhar();
    }
    function compartilhar() {
      const link = ctx.grupo();
      const secao = el('div', 'pc-qr');
      const cabecalho = el('div');
      cabecalho.append(el('h3', '', ctx.online ? 'Acesso pelo QR Code' : 'QR Code da demonstração'),
        el('p', 'pc-nota', ctx.online ? 'Mostre o convite apenas à equipe da paróquia.' : 'Este código abre a demonstração.'));
      const qr = el('div', 'pc-imagem');
      qr.hidden = true;
      const exibirQR = botao(link ? 'Mostrar QR Code' : 'Gerenciar link', () => {
        if (!link) {
          if (ctx.abrirGrupo) { fechar(); ctx.abrirGrupo(); }
          else mensagem('Abra Link do grupo para ativar o convite.', true);
          return;
        }
        if (qr.hidden) {
          qr.replaceChildren();
          try {
            new window.QRCode(qr, {text: link, width: 236, height: 236, correctLevel: window.QRCode.CorrectLevel?.M ?? 0});
            qr.removeAttribute('title');
            qr.setAttribute('aria-label', 'QR Code do convite');
            qr.setAttribute('role', 'img');
          } catch {
            qr.replaceChildren();
            mensagem('Não foi possível montar o QR Code. Tente atualizar o aplicativo.', true);
            return;
          }
        } else qr.replaceChildren();
        qr.hidden = !qr.hidden;
        exibirQR.querySelector('span').textContent = qr.hidden ? 'Mostrar QR Code' : 'Ocultar QR Code';
        exibirQR.setAttribute('aria-expanded', String(!qr.hidden));
      }, 'pc-link', 'qr');
      exibirQR.id = 'painelQR';
      if (link) exibirQR.setAttribute('aria-expanded', 'false');
      secao.append(cabecalho, exibirQR, qr);
      corpo.append(secao, el('h3', 'pc-secao', 'Escala do fim de semana'),
        el('p', 'pc-nota', 'Revise os nomes antes de enviar ao grupo. O texto não inclui contatos, presenças nem códigos de acesso.'));
      const fins = [...new Set(dados.missas.filter(m => [0, 6].includes(diaSemana(m.chave))).map(m =>
        diaSemana(m.chave) === 6 ? m.chave.slice(0, 10) : diaVizinho(m.chave, -1)))].sort();
      if (!fins.length) {
        corpo.append(el('p', 'pc-vazio', 'Não há missas de fim de semana neste mês.'));
        return;
      }
      const hoje = ctx.agora().slice(0, 10);
      if (!fins.includes(fim)) fim = fins.find(f => diaVizinho(f, 1) >= hoje) || fins[fins.length - 1];
      const opcoes = fins.map(f => [f, data(f) + ' e ' + data(diaVizinho(f, 1))]);
      const previa = el('div');
      corpo.append(campo('Sábado e domingo', 'painelFimSemana', opcoes, fim, valor => {
        fim = valor; preparar();
      }), previa);
      async function preparar() {
        const pedido = ++versao;
        const sabado = fim, domingo = diaVizinho(fim, 1);
        let missas = dados.missas;
        mensagem();
        for (const dia of [sabado, domingo]) {
          const outro = dia.slice(0, 7);
          if (outro === mes || (ctx.online && !outro.startsWith('2027-'))) continue;
          previa.replaceChildren(el('p', 'pc-vazio', 'Buscando o outro dia do fim de semana…'));
          try {
            const vizinho = await ctx.resumo(outro);
            if (pedido !== versao || !ativo()) return;
            missas = missas.concat(vizinho.missas);
          } catch (err) {
            if (pedido !== versao || !ativo()) return;
            previa.replaceChildren(botao('Tentar novamente', preparar, 'pc-link', 'atualizar'));
            erro(err, 'Não foi possível conferir o fim de semana inteiro. Tente novamente.');
            return;
          }
        }
        const texto = [(ctx.online ? '' : '[Demonstração] ') + '*Escala de acólitos e coroinhas*'];
        for (const dia of [sabado, domingo]) {
          const grupo = missas.filter(m => m.chave.slice(0, 10) === dia).sort((a, b) => a.chave.localeCompare(b.chave));
          if (!grupo.length) continue;
          texto.push('', '*' + (dia === sabado ? 'Sábado' : 'Domingo') + ', ' + data(dia) + '/' + dia.slice(0, 4) + '*');
          for (const m of grupo) {
            const equipe = m.equipe.map(p => p.nome + (p.funcao ? ' (' + p.funcao + ')' : '')).join(', ');
            texto.push(m.chave.slice(11) + ' · ' + (equipe || 'Sem equipe'));
          }
        }
        const rascunho = el('textarea', 'pc-rascunho');
        rascunho.setAttribute('aria-label', 'Mensagem para a equipe');
        rascunho.value = texto.join('\n');
        const acoes = el('div', 'pc-acoes');
        const copiar = botao('Copiar', async () => {
          try {
            await navigator.clipboard.writeText(rascunho.value);
            if (pedido === versao && ativo()) mensagem('Mensagem copiada.');
          } catch {
            rascunho.focus(); rascunho.select();
            mensagem('Copie o texto selecionado e cole na conversa.');
          }
        }, 'pc-link', 'copiar');
        const whatsapp = botao('WhatsApp', () => {
          const texto = rascunho.value.trim();
          if (!texto) return mensagem('Digite uma mensagem para compartilhar.', true);
          const url = 'https://wa.me/?text=' + encodeURIComponent(texto);
          if (url.length > 7500) return mensagem('A mensagem é longa. Use Copiar e cole no grupo.', true);
          window.open(url, '_blank', 'noopener,noreferrer');
        }, 'pc-principal', 'compartilhar');
        whatsapp.id = 'painelWhatsApp';
        acoes.append(copiar, whatsapp);
        previa.replaceChildren(rascunho, acoes);
      }
      preparar();
    }
    return carregar(mes);
  }
  window.painelEscala = Object.freeze({ abrir, fechar });
})();
