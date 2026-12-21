// Planilha privada da coordenação. A consulta de código é individual.
(() => {
'use strict';
const mostrarFone=s=>!s?'Adicionar número':/^55\d{10,11}$/.test(s)?
  '+'+s.slice(0,2)+' ('+s.slice(2,4)+') '+s.slice(4,-4)+'-'+s.slice(-4):'+'+s;
const situacao=m=>m.pendente?'Pendente':!m.ativo?'Bloqueado':m.ultimoAcesso?'Já entrou':'Aguardando';
const ultima=data=>new Date(data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'America/Sao_Paulo'});
window.abrirPlanilhaEquipe=function(ctx){
  const {db,modal,body,dialog,button,icon,el,tipoEquipe,abrirWhatsApp,mensagemConvite,autorizado,operar}=ctx;
  if(!autorizado())return;
  const {ler,telefone,chaveNome}=window.importarEquipe;
  const gerados=new Map();
  let refletirFila=null;
  let aberta=true,espera=false,tela=0,termo='',filtro='Todos',posicao=0;
  const ativa=()=>aberta&&modal.open&&autorizado();
  const membro=nome=>db.membros().find(m=>m.nome===nome);
  const codigo=m=>m?.ativo&&gerados.get(m.nome)?.edicao===m.edicao?gerados.get(m.nome)?.valor:'';
  const solicitantes=()=>new Set((db.pedidos?.()||[]).map(p=>chaveNome(p.nome)));
  function criarValidadorDeNomes(){
    const atuais=new Set([db.nome,...db.membros().map(m=>m.nome)].map(chaveNome));
    const pedidos=solicitantes();
    return nome=>{
      const chave=chaveNome(nome);
      if(pedidos.has(chave))return 'Já existe um pedido com este nome. Confira a aba Pedidos.';
      if(atuais.has(chave))return 'Nome já cadastrado. Se for outra pessoa, acrescente um sobrenome.';
      return '';
    };
  }
  const paragrafo=t=>el('p','explain',t);
  let revelado=null,copiaManual=null;
  function esquecerConsulta(){
    if(revelado)revelado.value='';
    if(copiaManual)copiaManual.value='';
    revelado=copiaManual=null;
  }
  function exibirCodigo(m,valor){
    abrir('Código de acesso');
    body.append(el('h3','participant-name',m.nome));
    const campoCodigo=campo('textarea','rosterCode','Código pessoal',valor);
    campoCodigo.rows=2;
    campoCodigo.readOnly=true;campoCodigo.spellcheck=false;campoCodigo.autocapitalize='off';
    revelado=campoCodigo;
    const nota=el('p','roster-status');nota.setAttribute('role','status');
    const disponivel=()=>{
      const atual=membro(m.nome);
      return ativa()&&revelado===campoCodigo&&campoCodigo.value&&atual?.ativo&&atual.edicao===m.edicao;
    };
    async function copiar(convite){
      if(!disponivel())return;
      try{
        await navigator.clipboard.writeText(convite?mensagemConvite(campoCodigo.value):campoCodigo.value);
        if(disponivel())nota.textContent=convite?'Link e código copiados. Compartilhe no privado.':'Código copiado.';
      }catch{
        if(!disponivel())return;
        if(convite&&!copiaManual){
          copiaManual=campo('textarea','rosterCopy','Convite para '+m.nome,mensagemConvite(campoCodigo.value));
          copiaManual.readOnly=true;copiaManual.rows=7;
        }
        const alvo=convite?copiaManual:campoCodigo;
        alvo.focus();alvo.select?.();
        nota.textContent='Use a opção Copiar do aparelho.';
      }
    }
    const acoes=el('div','roster-code-buttons');
    acoes.append(botao('Copiar código',()=>copiar(false)),botao('Copiar convite',()=>copiar(true)));
    body.append(acoes,botao('WhatsApp',()=>{
      if(!disponivel())return;
      nota.textContent=abrirWhatsApp(campoCodigo.value,membro(m.nome).telefone)?
        'Confira o destinatário antes de enviar.':'Use Copiar convite e cole na conversa particular.';
    },'r-whats','chat'),nota,paragrafo('O código continua o mesmo. Compartilhe só com esta pessoa. O link do WhatsApp pode ficar no histórico do navegador.'),voltar());
  }
  async function consultar(m){
    if(!ativa()||espera||!m.ativo)return;
    espera=true;
    abrir('Código de acesso');
    const versao=tela;
    body.append(paragrafo('Consultando o código de '+m.nome+'…'));
    try{
      const valor=await operar(()=>db.verCodigo(m.nome,m.edicao));
      if(!ativa()||versao!==tela)return;
      const atual=membro(m.nome);
      if(!atual?.ativo||atual.edicao!==m.edicao||typeof valor!=='string'||!/^[0-9a-f]{32}$/.test(valor))
        throw Error('Atualize a planilha antes de consultar o código.');
      exibirCodigo(atual,valor);
    }catch(err){
      if(!ativa()||versao!==tela)return;
      abrir('Código indisponível');
      body.append(el('h3','participant-name',m.nome),paragrafo(err.message));
      const atual=membro(m.nome);
      if(err.status===409&&atual?.ativo&&atual.edicao===m.edicao)
        body.append(botao('Gerar novo',()=>alterar(atual,'renovar'),'cta'));
      body.append(voltar());
    }finally{espera=false;}
  }
  function abrir(titulo,ampla=false){
    esquecerConsulta();
    refletirFila=null;
    tela++;
    dialog(titulo);
    modal.className=ampla?'roster-wide':'roster-small';
  }
  function botao(texto,fn,classe='outline',simbolo){
    const versao=tela;
    const b=button('',()=>{if(ativa()&&!espera&&versao===tela)return fn();},classe);
    if(simbolo)b.append(icon(simbolo));
    b.append(el('span','',texto));
    return b;
  }
  const voltar=()=>botao('Voltar à planilha',()=>lista(),'quiet full');
  function aviso(){
    const p=el('p','roster-error');p.setAttribute('role','alert');return p;
  }
  function campo(tag,id,rotulo,valor=''){
    const e=el(tag,'field'),label=el('label','fieldlabel',rotulo);
    label.htmlFor=e.id=id;e.autocomplete='off';e.value=valor;
    body.append(label,e);
    return e;
  }
  function campoFone(valor=''){
    const f=campo('input','rosterPhone','WhatsApp com DDD (opcional)',valor?'+'+valor:'');
    f.type='tel';f.placeholder='(61) 90000-0000';f.maxLength=35;
    body.append(el('p','muted','Só a coordenação vê o número. Deixe em branco para escolher o contato no WhatsApp.'));
    return f;
  }
  function marcarErro(campo,mensagem,nota){
    nota.textContent=mensagem;campo.setAttribute('aria-invalid','true');campo.focus();
    campo.oninput=()=>{campo.removeAttribute('aria-invalid');nota.textContent='';};
  }
  function grade(titulos,rotulo){
    const tabela=el('table','roster-grid'),cab=el('thead'),linha=el('tr'),tbody=el('tbody');
    tabela.setAttribute('aria-label',rotulo);
    for(const t of titulos){const th=el('th','',t);th.setAttribute('scope','col');linha.append(th);}
    cab.append(linha);tabela.append(cab,tbody);body.append(tabela);
    return {tabela,tbody};
  }
  function lembrar(nome,valor){
    const m=membro(nome);
    if(m?.ativo&&valor)gerados.set(nome,{valor,edicao:m.edicao});
  }
  async function salvar(fn,feito,mensagem,destino=lista){
    if(!ativa()||espera)return;
    espera=true;
    abrir('Planilha da equipe');
    const nota=paragrafo('Atualizando a planilha…');nota.setAttribute('role','status');body.append(nota);
    try{
      const retorno=await operar(fn);
      if(!ativa())return;
      if(feito)feito(retorno);
      destino(mensagem);
    }catch(err){
      if(!ativa())return;
      abrir('Confira a planilha');
      body.append(paragrafo(err.message),botao('Atualizar planilha',()=>atualizar(destino),'cta'),voltar());
    }finally{espera=false;}
  }
  function atualizar(destino=lista){
    return salvar(()=>db.atualizar(),()=>{
      for(const nome of gerados.keys())if(!codigo(membro(nome)))gerados.delete(nome);
    },'Planilha atualizada.',destino);
  }
  // O link permite solicitar acesso. A aprovação usa o código que a pessoa já guardou.
  const temGrupo=()=>typeof db.grupo==='function'&&typeof db.pedidos==='function';
  const {linkGrupo,ancoraGrupo,abrirWhatsGrupo}=ctx;
  const pedidosPrimeiro=mensagem=>grupo(mensagem,true);
  function atalhosGrupo(){
    const atalhos=el('div','group-entry'),total=db.pedidos().length;
    const abrirGrupo=pedidos=>{posicao=modal.scrollTop;grupo('',pedidos);};
    atalhos.append(botao('Link do grupo',()=>abrirGrupo(false),'group-link','people'),
      botao('Pedidos ('+total+')',()=>abrirGrupo(true),total?'group-count has-requests':'group-count','right'));
    return atalhos;
  }
  function grupo(mensagem='',priorizarPedidos=false){
    abrir('Link e pedidos',true);
    modal.className='roster-wide roster-requests';
    const link=linkGrupo(),pedidos=db.pedidos();
    const status=el('p','roster-status',mensagem);status.setAttribute('role','status');
    const compartilhar=el('section','group-share'),fila=el('section','group-queue');
    const acoes=el('div','group-actions');
    compartilhar.append(el('h3','','Link do grupo'));
    if(!link){
      compartilhar.append(el('p','muted','Compartilhe um só link com a equipe. Cada pessoa pede acesso e guarda o próprio código. Você decide quem pode entrar.'));
      acoes.append(botao('Criar link do grupo',()=>salvar(()=>db.planilha('abrirGrupo',{}),null,
        'Link criado. Copie ou escolha o grupo no WhatsApp.',grupo),'cta','plus'));
    }else{
      compartilhar.append(ancoraGrupo(),el('p','muted','Quem receber o link poderá pedir acesso. Só entra na escala quem você aprovar.'));
      const versao=tela;
      acoes.append(botao('Copiar link do grupo',async()=>{
        if(link!==linkGrupo())return;
        try{
          await navigator.clipboard.writeText(link);
          status.textContent='Link copiado. Cole no grupo da equipe.';
        }catch{
          if(!ativa()||tela!==versao||link!==linkGrupo())return;
          abrir('Copiar link do grupo');
          const txt=campo('textarea','groupCopy','Selecione e copie o link',link);
          txt.readOnly=true;txt.rows=4;
          body.append(botao('Voltar',()=>grupo(),'quiet full'));
          txt.focus();txt.select?.();
        }
      },'outline'),
      botao('WhatsApp',()=>{
        if(link!==linkGrupo())return;
        status.textContent=abrirWhatsGrupo(link)?
          'Escolha o grupo e confirme o envio no WhatsApp. Se ele não abrir, use “Copiar link do grupo”.':
          'Copie o link e cole no grupo da equipe.';
      },'r-whats','chat'),
      botao('Pausar link',()=>{
        abrir('Pausar link do grupo?');
        body.append(paragrafo('Este link deixará de aceitar pedidos e não poderá ser reativado. Os pedidos atuais e os acessos já aprovados continuam válidos. Você poderá criar outro link.'),
          botao('Confirmar pausa',()=>salvar(()=>db.planilha('pausarGrupo',{}),null,'Link pausado. Os pedidos atuais foram mantidos.',grupo),'cta destructive'),
          botao('Cancelar',()=>grupo(),'quiet full'));
      },'roster-link'));
    }
    compartilhar.append(acoes);
    const topo=el('div','group-head');
    topo.append(el('h3','','Pedidos ('+pedidos.length+')'),botao('Atualizar',()=>atualizar(pedidosPrimeiro),'outline','repeat'));
    fila.append(topo);
    if(!pedidos.length)fila.append(el('p','team-empty','Nenhum pedido pendente. Toque em Atualizar para ver os novos pedidos.'));
    else{
      fila.append(el('p','roster-tip','Os pedidos expiram em 7 dias. Em caso de dúvida, confira pessoalmente o número do pedido com a pessoa. Nunca peça o código de acesso.'));
      const cadastrados=new Map(db.membros().map(m=>[chaveNome(m.nome),m]));
      for(const p of pedidos){
        const nome=chaveNome(p.nome),cadastro=cadastrados.get(nome);
        const conflito=nome===chaveNome(db.nome)||(cadastro&&!cadastro.pendente);
        const cartao=el('article','group-request'),dados=el('div','group-person'),acoesPedido=el('div','group-decide');
        dados.append(el('strong','',p.nome),el('span','',tipoEquipe(p.tipo)+' · '+ultima(p.criado)+' · Pedido nº '+p.ref));
        if(conflito)dados.append(el('small','group-conflict','Nome já cadastrado. Este pedido não pode substituir um acesso existente.'));
        else{
          if(cadastro)dados.append(el('small','','Cadastro pendente. Será mantida a função de '+tipoEquipe(cadastro.tipo)+'.'));
          acoesPedido.append(botao('Aprovar',()=>confirmarPedido(p,true,cadastro),'cta','check'));
        }
        acoesPedido.append(botao('Recusar',()=>confirmarPedido(p,false),'outline'));
        cartao.append(dados,acoesPedido);fila.append(cartao);
      }
    }
    body.append(voltar(),status,...(priorizarPedidos?[fila,compartilhar]:[compartilhar,fila]));
    refletirFila=()=>grupo('Lista de pedidos atualizada.',true);
  }
  function confirmarPedido(p,aprovar,cadastro){
    abrir(aprovar?'Aprovar pedido?':'Recusar pedido?');
    body.append(el('h3','participant-name',p.nome),el('p','roster-tip',tipoEquipe(p.tipo)+' · Pedido nº '+p.ref));
    if(aprovar&&cadastro)body.append(paragrafo('O pedido será vinculado ao cadastro pendente de '+cadastro.nome+'. A função de '+tipoEquipe(cadastro.tipo)+' será mantida.'));
    body.append(paragrafo(aprovar?'A pessoa poderá entrar com o código que já guardou. Você não precisa enviar uma mensagem.':
      'Este pedido será removido e o código não dará acesso à escala. Os cadastros existentes serão mantidos.'),
      botao(aprovar?'Confirmar aprovação':'Confirmar recusa',()=>salvar(
        ()=>db.planilha(aprovar?'aprovarPedido':'recusarPedido',{id:p.id}),()=>{
          if(aprovar){termo='';filtro='Todos';posicao=0;}
        },
        aprovar?'Acesso liberado para '+p.nome+'.':'Pedido de '+p.nome+' recusado.',pedidosPrimeiro),
        aprovar?'cta':'cta destructive'),
      botao('Cancelar',()=>pedidosPrimeiro(),'quiet full'));
  }
  function cadastrar(pessoas){
    return salvar(()=>db.planilha('cadastrar',{pessoas}),()=>{
      termo='';filtro='Pendente';posicao=0;
    },pessoas.length===1?'Cadastro salvo. Gere o código na linha da pessoa.':'Cadastros salvos. Gere os códigos um a um ou em lote.');
  }
  function adicionar(){
    abrir('Adicionar participante');
    const validar=criarValidadorDeNomes();
    const nome=campo('input','rosterName','Nome na escala');
    nome.maxLength=60;nome.autocapitalize='words';nome.placeholder='Nome e sobrenome';
    const tipo=campo('select','rosterType','Função');
    tipo.append(new Option('Acólito','acolito'),new Option('Coroinha','coroinha'));tipo.value='acolito';
    const f=campoFone(),nota=aviso();
    body.append(nota,botao('Salvar participante',()=>{
      const valor=nome.value.trim().normalize('NFC').replace(/\s+/g,' ').replace(/[‘’]/g,"'");
      if(!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(valor)||/vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(valor))
        return marcarErro(nome,'Digite um nome válido de 2 a 60 caracteres, sem números.',nota);
      const erro=validar(valor);
      if(erro)return marcarErro(nome,erro,nota);
      const numero=telefone(f.value);
      if(numero===null)return marcarErro(f,'Confira o número e o DDD. Para outro país, comece com +.',nota);
      return cadastrar([{nome:valor,tipo:tipo.value,telefone:numero}]);
    },'cta'),voltar());
  }
  function editar(m){
    abrir('Editar WhatsApp');
    body.append(el('h3','participant-name',m.nome));
    const f=campoFone(m.telefone),nota=aviso();
    body.append(nota,botao('Salvar WhatsApp',()=>{
      const numero=telefone(f.value);
      if(numero===null)return marcarErro(f,'Confira o número e o DDD. Para outro país, comece com +.',nota);
      return salvar(()=>db.planilha('contato',{nome:m.nome,telefone:numero}),null,'WhatsApp atualizado. O código continua o mesmo.');
    },'cta'),voltar());
  }
  function importar(texto=''){
    abrir('Importar lista');
    body.append(paragrafo('Copie até 100 linhas do Excel ou Google Planilhas. Use uma coluna para cada informação ou cole um nome por linha.'));
    const area=campo('textarea','rosterPaste','Nome, função e WhatsApp',texto);
    area.rows=6;area.maxLength=60000;area.spellcheck=false;
    area.placeholder='Nome\tFunção\tWhatsApp\nAna Lima\tCoroinha\t\nCaio Melo\tAcólito\t';
    body.append(el('p','muted','O WhatsApp é opcional. Sem função, o cadastro fica como acólito.'));
    const arquivo=campo('input','rosterFile','Ou escolha um arquivo CSV ou TXT');
    arquivo.type='file';arquivo.accept='.csv,.tsv,.txt';
    const nota=aviso();
    arquivo.onchange=async()=>{
      const arq=arquivo.files?.[0];if(!arq)return;
      if(arq.size>100000){nota.textContent='Selecione um arquivo de até 100 KB.';return;}
      try{
        const original=area.value,dados=await arq.text();
        if(ativa()&&area.value===original){area.value=dados;nota.textContent='';}
      }catch{nota.textContent='Não foi possível ler o arquivo. Cole a lista acima.';}
    };
    body.append(nota,botao('Revisar lista',()=>{
      let registros;
      try{registros=ler(area.value);}catch(err){nota.textContent=err.message;return;}
      if(!registros.length){nota.textContent='Inclua pelo menos um nome.';return;}
      const validar=criarValidadorDeNomes();
      for(const r of registros)if(!r.erro)r.erro=validar(r.nome);
      revisar(registros,area.value);
    },'cta'),voltar());
  }
  function revisar(registros,origem){
    abrir('Revisar lista',true);
    const erros=registros.filter(r=>r.erro);
    body.append(paragrafo(erros.length?'Corrija as linhas indicadas antes de salvar. Nenhum cadastro foi alterado.':
      'Confira os números e as funções. Cada pessoa entrará como pendente até você gerar o código.'));
    const {tbody,tabela}=grade(['Linha','Nome','Função','WhatsApp','Revisão'],'Prévia da importação');
    tabela.classList.add('roster-review');
    for(const r of registros){
      const tr=el('tr',r.erro?'invalid':'');
      tr.append(el('td','',String(r.linha)),el('td','',r.nome),el('td','',tipoEquipe(r.tipo)),
        el('td','',r.telefone?mostrarFone(r.telefone):'Sem número'),el('td','',r.erro||'Pronto'));
      tbody.append(tr);
    }
    const rodape=el('div','roster-actions');
    rodape.append(botao('Editar lista',()=>importar(origem)));
    if(!erros.length)rodape.append(botao(registros.length===1?'Cadastrar 1 pessoa':'Cadastrar '+registros.length+' pessoas',
      ()=>cadastrar(registros.map(({nome,tipo,telefone})=>({nome,tipo,telefone}))),'cta'));
    body.append(rodape,voltar());
  }
  function emitir(nomes){
    return salvar(()=>db.planilha('emitir',{nomes}),res=>{
      for(const c of res)lembrar(c.nome,c.codigo);
      if(filtro==='Pendente')filtro='Todos';
    },nomes.length===1?'Código gerado para '+nomes[0]+'. Toque em WhatsApp na mesma linha.':
      nomes.length+' códigos gerados. Use o WhatsApp de cada pessoa para enviar o convite.');
  }
  function lote(pendentes){
    const nomes=pendentes.slice(0,100).map(p=>p.nome);
    abrir('Gerar códigos pendentes?');
    body.append(paragrafo('Será criado um código diferente para cada uma das '+nomes.length+' pessoas selecionadas pelo filtro. Nenhuma mensagem será enviada automaticamente.'),
      el('p','roster-list',nomes.join(' · ')),
      botao('Gerar '+nomes.length+' códigos',()=>emitir(nomes),'cta'),voltar());
  }
  function alterar(m,acao){
    const bloquear=acao==='bloquear';
    abrir(bloquear?'Bloquear acesso?':m.ativo?'Renovar código?':'Reativar acesso?');
    body.append(el('h3','participant-name',m.nome),
      paragrafo(bloquear?(m.acessoGoogle?'O acesso pelo Google e as sessões serão cancelados. As inscrições serão mantidas.':'O código e as sessões serão cancelados. As inscrições serão mantidas.'): 
      m.ativo?'O código anterior deixará de funcionar e as sessões abertas serão encerradas. Se quiser apenas reenviar o código atual, volte e toque em Ver código.':
      'Um novo código vai liberar o acesso desta pessoa à escala.'),
      botao(bloquear?'Bloquear acesso':'Gerar novo código',()=>salvar(()=>db.gerir(acao,m.nome),valor=>{
        gerados.delete(m.nome);
        if(!bloquear)lembrar(m.nome,valor);
        filtro='Todos';
      },bloquear?'Acesso bloqueado.':'Novo código pronto para '+m.nome+'.'),bloquear?'cta destructive':'cta'),voltar());
  }
  function lista(mensagem=''){
    abrir('Planilha da equipe',true);
    const membros=db.membros(),topo=el('div','roster-bar'),contagem=el('div','roster-total');
    const entraram=membros.filter(m=>m.ativo&&m.ultimoAcesso).length;
    contagem.append(el('strong','',membros.length===1?'1 participante':membros.length+' participantes'),
      el('span','',entraram===1?'1 já entrou':entraram+' já entraram'));
    topo.append(contagem,botao('Importar lista',()=>importar(),'outline','download'),botao('Adicionar',adicionar,'cta','plus'));
    const ferramentas=el('div','roster-tools'),pesquisa=el('div','team-search'),busca=el('input','field');
    busca.id='rosterSearch';busca.type='search';busca.value=termo;busca.autocomplete='off';
    busca.placeholder='Buscar por nome ou número';busca.setAttribute('aria-label','Buscar por nome ou número');
    pesquisa.append(icon('search'),busca);
    const escolha=el('select','field');
    escolha.setAttribute('aria-label','Filtrar a planilha');
    for(const f of ['Todos','Pendente','Aguardando','Já entrou','Bloqueado','Acólito','Coroinha'])
      escolha.append(new Option(f,f));
    escolha.value=filtro;
    const atualizarB=botao('Atualizar',atualizar,'outline','repeat');
    ferramentas.append(pesquisa,escolha,atualizarB);
    const status=el('p','roster-status',mensagem);status.setAttribute('role','status');
    const ajuda=el('p','roster-tip',gerados.size?
      'Use Ver código para consultar o acesso atual e Gerar novo para substituí-lo. O link do WhatsApp pode ficar no histórico.':
      'Só a coordenação vê esta planilha. Sem número salvo, escolha a conversa no WhatsApp.');
    const pend=el('div','roster-pending');
    const barraGrupo=el('div');
    if(temGrupo()){barraGrupo.append(atalhosGrupo());body.append(barraGrupo);}
    body.append(topo,ferramentas,pend,status,ajuda);
    const {tabela,tbody}=grade(['Nome','Função','WhatsApp','Acesso','Código','Envio'],'Participantes da escala');
    const vazio=el('div','roster-empty');
    body.append(vazio);
    let pedidos=solicitantes();
    function desenhar(){
      const consulta=chaveNome(termo),numeros=termo.replace(/\D/g,'');
      const visiveis=membros.filter(m=>(filtro==='Todos'||filtro===situacao(m)||filtro===tipoEquipe(m.tipo))&&
        (chaveNome(m.nome).includes(consulta)||(numeros&&!/[a-z]/.test(consulta)&&m.telefone?.includes(numeros))));
      const semCodigo=visiveis.filter(m=>m.pendente&&!pedidos.has(chaveNome(m.nome)));
      pend.replaceChildren();pend.hidden=!semCodigo.length;
      if(semCodigo.length){
        pend.append(el('span','',semCodigo.length===1?'1 pessoa sem código':semCodigo.length+' pessoas sem código'));
        if(semCodigo.length>1)pend.append(botao(semCodigo.length>100?'Gerar os primeiros 100':'Gerar pendentes',()=>lote(semCodigo),'roster-link'));
      }
      tabela.hidden=!visiveis.length;vazio.hidden=!!visiveis.length;vazio.replaceChildren();
      if(!visiveis.length){
        vazio.append(icon('table'),el('h3','',membros.length?'Nenhum resultado':'Comece sua lista'),
          el('p','muted',membros.length?'Tente outro nome, número ou filtro.':'Adicione uma pessoa ou importe várias linhas da sua planilha.'));
      }
      tbody.replaceChildren();
      for(const m of visiveis){
        const linha=el('tr'),nome=el('th','r-name',m.nome),tipo=el('td','r-type',tipoEquipe(m.tipo)+(m.coordenador?' · Coordenador':''));
        nome.setAttribute('scope','row');
        const contato=el('td','r-phone'),acesso=el('td','r-access'),cod=el('td','r-code'),envio=el('td','r-send');
        function acao(rotulo,fn,cls,simbolo){
          return botao(rotulo,()=>{posicao=modal.scrollTop;return fn();},cls,simbolo);
        }
        const editarFone=acao(mostrarFone(m.telefone),()=>editar(m),'roster-link phone-link');
        editarFone.setAttribute('aria-label','Editar WhatsApp de '+m.nome);
        editarFone.title='Editar WhatsApp';
        contato.append(editarFone);
        const pronto=!!codigo(m);
        acesso.append(el('span','r-badge '+(m.pendente?'access-pending':!m.ativo?'access-blocked':m.ultimoAcesso?'access-active':'access-issued'),situacao(m)));
        if(m.ativo&&m.ultimoAcesso)acesso.append(el('small','','Último acesso '+ultima(m.ultimoAcesso)));
        const temPedido=m.pendente&&pedidos.has(chaveNome(m.nome));
        if(temPedido)cod.append(acao('Ver pedido',()=>pedidosPrimeiro(),'outline'));
        else if(m.pendente)cod.append(acao('Gerar código',()=>emitir([m.nome]),'outline'));
        else if(!m.ativo)cod.append(acao('Reativar',()=>alterar(m,'renovar'),'outline'));
        else if(m.acessoGoogle)cod.append(el('strong','','Conta Google'));
        else{
          cod.className='r-code r-code-active';
          envio.className='r-send r-send-active';
          const acoesCodigo=el('div','roster-code-buttons');
          acoesCodigo.append(acao('Ver código',()=>consultar(m),'outline'),acao('Gerar novo',()=>alterar(m,'renovar'),'outline'));
          cod.append(acoesCodigo);
          if(pronto)cod.append(acao('Copiar convite',async()=>{
            const original=codigo(membro(m.nome));
            if(!original)return;
            try{
              await navigator.clipboard.writeText(mensagemConvite(original));
              status.textContent='Link e código de '+m.nome+' copiados. Cole na conversa particular.';
            }catch{
              if(!ativa()||!codigo(membro(m.nome)))return;
              abrir('Copiar convite');
              const txt=campo('textarea','rosterCopy','Mensagem para '+m.nome,mensagemConvite(original));
              copiaManual=txt;txt.readOnly=true;txt.rows=8;body.append(voltar());txt.focus();txt.select?.();
            }
          },'roster-link'));
        }
        if(m.ativo&&m.acessoGoogle){
          const link='https://brunoserra123.github.io/versao-nova-escala-de-acolitos-2027/?modo=online';
          const mensagem='Escala 2027 · Coordenação\n'+link+'\nToque em Entrar com Google e escolha a conta autorizada.';
          envio.append(acao('WhatsApp',()=>{
            const destino=/^[1-9][0-9]{7,14}$/.test(m.telefone||'')?m.telefone:'';
            window.open('https://wa.me/'+destino+'?text='+encodeURIComponent(mensagem),'_blank','noopener,noreferrer');
            status.textContent='Confira a conversa antes de enviar o link da escala.';
          },'r-whats','chat'),acao('Bloquear',()=>alterar(m,'bloquear'),'roster-link block-link'));
        }else if(m.ativo){
          const retorno=el('small','');retorno.hidden=true;
          const whats=acao('WhatsApp',()=>{
            const atual=membro(m.nome),valor=codigo(atual);
            if(!valor)return consultar(m);
            const ok=abrirWhatsApp(valor,atual.telefone);
            status.textContent=ok?'Confira a conversa de '+m.nome+' antes de enviar. Se o WhatsApp não abrir, use Copiar convite.':
              'Use Copiar convite e cole a mensagem na conversa particular.';
            retorno.textContent=ok?'Confira o envio no WhatsApp.':'Use Copiar convite.';
            retorno.hidden=false;
          },pronto?'r-whats':'outline r-whats r-wait','chat');
          whats.title=pronto?'Enviar convite de '+m.nome:'Ver código de '+m.nome+' antes de enviar';
          envio.append(whats,retorno,acao('Bloquear',()=>alterar(m,'bloquear'),'roster-link block-link'));
        }else envio.append(el('small','',temPedido?'Aguarda aprovação':m.pendente?'Gere o código':'Sem acesso'));
        if(!temPedido&&db.coord&&db.googleConfirmado&&typeof ctx.excluirParticipante==='function'){
          const excluir=acao('Excluir participante',()=>{
            if(!db.coord||!db.googleConfirmado)return;
            if(m.pendente&&solicitantes().has(chaveNome(m.nome)))return pedidosPrimeiro();
            abrir('Excluir participante');
            const versao=tela;
            return ctx.excluirParticipante(m,()=>{if(ativa()&&versao===tela)lista();});
          },'roster-link block-link delete-member');
          excluir.setAttribute('aria-label','Excluir participante '+m.nome);
          envio.append(excluir);
        }
        linha.append(nome,tipo,contato,acesso,cod,envio);tbody.append(linha);
      }
    }
    busca.oninput=()=>{termo=busca.value;posicao=0;desenhar();};
    escolha.onchange=()=>{filtro=escolha.value;posicao=0;desenhar();};
    desenhar();
    if(posicao>0)modal.scrollTop=posicao;
    refletirFila=()=>{
      pedidos=solicitantes();
      if(temGrupo())barraGrupo.replaceChildren(atalhosGrupo());
      desenhar();
    };
  }
  if(ctx.abrirPedidos&&temGrupo())pedidosPrimeiro();
  else if(ctx.abrirGrupo&&temGrupo())grupo();
  else lista();
  const limpar=()=>{esquecerConsulta();aberta=false;gerados.clear();refletirFila=null;};
  limpar.atualizarFila=()=>{if(ativa()&&!espera)refletirFila?.();};
  return limpar;
};
})();
