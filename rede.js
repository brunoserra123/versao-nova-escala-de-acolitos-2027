// Convites, sessões e equipes da escala compartilhada ficam só na memória desta página.
(() => {
  'use strict';
  const site='https://brunoserra123.github.io';
  const caminho='/versao-nova-escala-de-acolitos-2027/';
  const origemValida=window.location?.origin===site;
  const params=origemValida?new URLSearchParams(window.location.search):null;
  const retorno=origemValida&&(window.location.pathname===caminho+'index.html'||window.location.pathname===caminho)&&
    (params.has('code')||params.has('error')||/(?:^#|&)(?:access_token|error|error_code)=/.test(window.location.hash||''));
  const online=retorno||origemValida&&params.get('modo')==='online';
  const paginaEquipe=['equipe','grupo','presencial'].includes(params?.get('acesso'));
  const paginaQR=params?.get('acesso')==='presencial';
  const chavePKCE='escala2027:google:pkce';
  let codigoGoogle='',codigoEmail='',retornoEmail=false;
  if(retorno){
    if(!params.has('error')&&!window.location.hash)codigoGoogle=params.get('code')||'';
    window.history.replaceState(null,'',caminho+'?modo=online');
    if(/^[A-Za-z0-9._~-]{16,512}$/.test(codigoGoogle)){
      let loginIniciado=false;
      try{loginIniciado=!!window.sessionStorage.getItem(chavePKCE);}catch{}
      if(!loginIniciado){
        retornoEmail=true;codigoEmail=codigoGoogle;codigoGoogle='';
      }
    }
  }
  if(online)window.ESCALA_SERVIDOR=true;
  window.ESCALA_ONLINE=online;
  if(window.ESCALA_SERVIDOR!==true)return;
  const base='https://cfkoghqscgbfgfxjduen.supabase.co';
  let estado=null,sessao='',googleConfirmado=false;
  function limpar(){estado=null;sessao='';googleConfirmado=false;}
  const titularGoogle=()=>googleConfirmado&&estado?.coord===true&&estado?.titular!==false&&estado?.coordenador!==true;
  const podeUsarQR=()=>online&&!!sessao&&(titularGoogle()||(estado?.coord===true&&
    estado.coordenador===true&&estado.titular===false&&estado.podeUsarQR===true));
  const acolitoAdmin=(m,nome,edicao)=>m?.nome===nome&&m.edicao===edicao&&m.tipo==='acolito'&&
    m.ativo===true&&m.pendente===false&&m.coordenador===true;
  // Uma operação iniciada pela pessoa tem prioridade sobre qualquer consulta automática.
  let geracao=0,consulta=null;
  const emEdicao=()=>document.hidden||!!document.querySelector('dialog[open]');
  function interromperConsulta(){
    geracao++;
    consulta?.abort();
    consulta=null;
  }
  async function atualizarFundo(){
    if(!online||!sessao||consulta||emEdicao())return false;
    const inicio=geracao;
    try{
      return await solicitar('estado',undefined,false,true);
    }catch(err){
      // Só uma consulta pode ser repetida. Nunca reenvie uma inscrição.
      if(!err.incerto||err.status===429)throw err;
      await new Promise(resolve=>setTimeout(resolve,800));
      if(inicio!==geracao||!sessao||consulta||emEdicao())return false;
      return solicitar('estado',undefined,false,true);
    }
  }
  const segredoQR=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const numeroQR=x=>typeof x==='string'&&/^\d{4}$/.test(x);
  const pessoaQR=(nome,tipo)=>typeof nome==='string'&&
    /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(nome)&&
    !/vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(nome)&&
    (tipo==='acolito'||tipo==='coroinha');
  function respostaQR(acao,resultado){
    const {situacao,segundos,nome,tipo,numero,ticket,recibo,codigo,ok}=resultado;
    if(acao==='cancelarQR'&&ok===true)return {ok};
    if(acao==='retirarQR'&&situacao==='entregue'&&typeof codigo==='string'&&/^[a-f0-9]{32}$/.test(codigo))
      return {situacao,codigo};
    if(!Number.isSafeInteger(segundos)||segundos<0||segundos>300)throw Error('Prazo inválido.');
    if(acao==='abrirQR'&&segredoQR(ticket))return {ticket,segundos};
    if(acao==='pedirQR'&&segredoQR(recibo)&&numeroQR(numero))return {recibo,numero,segundos};
    if(acao==='consultarQR'){
      if(situacao==='aguardando'&&pessoaQR(nome,tipo)&&numeroQR(numero))
        return {situacao,segundos,nome,tipo,numero};
      if(['aberto','autorizado','entregue'].includes(situacao))return {situacao,segundos};
    }
    if((acao==='autorizarQR'&&situacao==='autorizado'&&segundos<=120)||
       (acao==='retirarQR'&&situacao==='aguardando'))return {situacao,segundos};
    throw Error('Resposta do QR inválida.');
  }
  async function solicitar(acao,body,apenasPedidos=false,fundo=false){
    const anterior=estado,identidade=sessao;
    const visitaQR=acao==='pedirQR'||acao==='retirarQR';
    const qr=visitaQR||['abrirQR','consultarQR','autorizarQR','cancelarQR'].includes(acao);
    if(qr){
      if(visitaQR){
        if(!online||!paginaQR||retorno||estado||sessao)throw Error('Abra o QR de primeiro acesso em uma página sem sessão.');
      }else if(!podeUsarQR())throw Error('Só o Bruno ou um acólito administrador autorizado por ele pode usar esse método.');
      if(acao!=='abrirQR'&&!segredoQR(acao==='retirarQR'?body.recibo:body.ticket))throw Error('Peça outro QR ao Bruno ou a um acólito administrador autorizado.');
      if(acao==='autorizarQR'&&!numeroQR(body.numero))throw Error('Confira o número nos dois aparelhos.');
      if(acao==='pedirQR'&&!pessoaQR(body.nome,body.tipo))throw Error('Confira o nome e escolha Acólito ou Coroinha.');
    }
    const porGoogle=['google','disponivel','vincular'].includes(acao);
    const exclusao=['solicitar','consultar','validar','excluir','cancelar'].includes(acao);
    if(exclusao&&(!online||paginaEquipe||(acao==='validar'?!retornoEmail||!!estado:!titularGoogle()||!sessao)))
      throw Error('Acesso exclusivo do coordenador pelo Google.');
    if(porGoogle&&(!online||((params?.get('acesso')==='grupo'||paginaQR)&&!sessao)))throw Error('Use o código da equipe.');
    if(online&&!sessao&&acao==='estado')return;
    if(online&&!fundo&&!apenasPedidos)interromperConsulta();
    const inicio=geracao;
    const obsoleta=()=>(apenasPedidos||fundo)&&
      (inicio!==geracao||anterior!==estado||identidade!==sessao);
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
    if(fundo)consulta=ctrl;
    let recebeu=false;
    try{
      let url='/api/'+acao;
      const op={method:body?'POST':'GET',credentials:'same-origin',mode:'same-origin',
        cache:'no-store',redirect:'error',signal:ctrl.signal,headers:{'X-Escala':'1'}};
      if(online){
        if(document.querySelector('meta[name="escala-api"]')?.content!==base)throw Error('Servidor inválido.');
        url=base+'/functions/v1/'+(porGoogle?'escala-acesso':exclusao?'escala-exclusao':'escala-2027');
        Object.assign(op,{method:'POST',credentials:'omit',mode:'cors',referrerPolicy:'no-referrer',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({acao,...body,...(porGoogle||visitaQR||acao==='entrar'||acao==='validar'?{}:{sessao})})});
      }else if(body){
        op.headers['Content-Type']='application/json';
        op.body=JSON.stringify(body);
      }
      const response=await fetch(url,op);
      if(obsoleta())return false;
      recebeu=true;
      let result;
      try{result=await response.json();}
      catch(erro){if(response.ok)throw erro;}
      if(obsoleta())return false;
      if(!response.ok){
        const erro=new Error(response.status===409&&!online?
          'Alguém alterou a escala. Feche a janela e atualize antes de tentar novamente.':
          result?.erro||(response.status===401?'Sessão encerrada. Entre novamente.':'Não foi possível confirmar a operação.'));
        erro.status=response.status;
        erro.incerto=response.status===408||response.status>=500;
        throw erro;
      }
      if(fundo&&emEdicao())return false;
      if(qr){
        if(identidade!==sessao||(visitaQR?!!estado:!podeUsarQR()))throw Error('A sessão mudou.');
        return respostaQR(acao,result);
      }
      if(acao==='resumoMes'||acao==='presenca'){
        if(identidade!==sessao||!estado?.coord||estado.nome!==body.nomeEsperado)
          throw Error('Confira sua sessão.');
        if(acao==='resumoMes'){
          if(result.mes!==body.mes||!Array.isArray(result.ativos)||!Array.isArray(result.missas)||
            !Number.isSafeInteger(result.pendentes)||result.missas.some(m=>!m.chave.startsWith(body.mes+'-')||!Array.isArray(m.equipe)))
            throw Error('Dados do mês incompletos.');
        }else if(result.salvo!==true||result.chave!==body.chave||result.nome!==body.nome||result.presente!==body.presente)
          throw Error('Confira a chamada.');
        return result;
      }
      if(acao==='historico'){
        if(anterior!==estado||identidade!==sessao||!estado?.coord||result.nome!==body.nome||!Array.isArray(result.historico))
          throw Error('Confira o nome e atualize a escala.');
        return result.historico;
      }
      if(exclusao){
        if(identidade!==sessao||anterior!==estado)throw Error('A sessão mudou.');
        if(acao==='validar'){
          if(result.ok!==true||typeof result.nome!=='string')throw Error('Confirmação inválida.');
          return result.nome;
        }
        if(acao==='solicitar'){
          if(result.nome!==body.nome||typeof result.pedido!=='string'||!/^[0-9a-f]{32}$/.test(result.pedido))throw Error('Pedido inválido.');
          return result.pedido;
        }
        if(acao==='consultar'){
          if(typeof result.pronto!=='boolean'||typeof result.nome!=='string')throw Error('Pedido inválido.');
          return result;
        }
        if(acao==='cancelar'){
          if(result.ok!==true)throw Error('Resposta inválida.');
          return;
        }
        if(result.coord!==true||result.nome!==estado.nome||!Array.isArray(result.membros)||
           result.membros.some(m=>m.nome===body.nome))throw Error('Confira a planilha.');
      }
      if(acao==='verCodigo'){
        if(anterior!==estado||identidade!==sessao||!estado?.coord||result.nome!==body.nome||
           result.edicao!==body.edicao||typeof result.codigo!=='string'||!/^[a-f0-9]{32}$/.test(result.codigo))
          throw Error('Resposta inválida.');
        return result.codigo;
      }
      if(apenasPedidos){
        // Preserve a revisão e os dados que o coordenador está editando.
        if(anterior!==estado||identidade!==sessao)return false;
        if(!result.coord||result.nome!==estado.nome||!Array.isArray(result.pedidos))return false;
        estado.pedidos=result.pedidos;
        if(titularGoogle()&&result.titular===true&&Array.isArray(result.vinculosGoogle))
          estado.vinculosGoogle=result.vinculosGoogle;
        return true;
      }
      if(acao==='iniciarVinculo'){
        if(anterior!==estado||identidade!==sessao||typeof result.vinculo!=='string'||!/^[a-f0-9]{64}$/.test(result.vinculo))
          throw Error('Pedido inválido.');
        return result.vinculo;
      }
      if(acao==='vincular'){
        if(result.enviado!==true)throw Error('Pedido inválido.');
        return true;
      }
      if(['aprovarGoogle','recusarGoogle','removerGoogle'].includes(acao)){
        if(anterior!==estado||identidade!==sessao||!titularGoogle()||result.titular!==true||
            result.coord!==true||result.nome!==estado.nome||!Array.isArray(result.vinculosGoogle))
          throw Error('Atualize a lista de vínculos.');
        const vinculo=result.vinculosGoogle.find(v=>v.id===body.id);
        if(acao==='aprovarGoogle'?vinculo?.aprovado!==true:!!vinculo)throw Error('Confira o vínculo.');
      }
      if(acao==='disponivel')return result.google===true;
      if(acao==='pedir'){
        if(result.pedido!==true||typeof result.ref!=='string'||!/^\d{6}$/.test(result.ref)||
           typeof result.codigo!=='string'||!/^[0-9a-f]{32}$/.test(result.codigo))throw Error('Resposta inválida.');
        return {codigo:result.codigo,ref:result.ref};
      }
      if(acao==='sair'){limpar();return;}
      if(!Array.isArray(result.rows)||!Array.isArray(result.nomes)||!result.nomes.includes(result.nome)||
        !result.grade||result.versao==null)throw Error('Resposta inválida.');
      const {sessao:nova,codigo,codigos,...dados}=result;
      if(acao==='permissaoQR'){
        if(anterior!==estado||identidade!==sessao||!titularGoogle()||dados.titular!==true||
           dados.coord!==true||dados.coordenador!==false||dados.nome!==estado.nome||
           !Number.isSafeInteger(dados.versao)||dados.versao<=body.versao||
           !Array.isArray(dados.membros)||!dados.membros.some(m=>acolitoAdmin(m,body.nome,body.edicao)&&m.podeUsarQR===body.permitir))
          throw Error('Atualize a escala para conferir a permissão do QR Code.');
      }
      if(online&&(acao==='entrar'||acao==='google')){
        const titular=result.coord===true&&result.titular===true&&result.coordenador!==true;
        const delegado=result.coord===true&&result.titular===false&&result.coordenador===true;
        const vinculado=result.coord===false&&result.titular===false&&result.coordenador===false&&result.vinculoGoogle==='aprovado';
        if(acao==='google'&&!titular&&!delegado&&!vinculado)throw Error('Acesso restrito.');
        if(!/^[a-f0-9]{64}$/.test(nova))throw Error('Sessão inválida.');
        sessao=nova;googleConfirmado=acao==='google'&&titular;
      }
      if(acao==='delegar'||(acao==='convidar'&&body.coordenador===true)){
        const alterado=dados.membros?.find(m=>m.nome===body.nome);
        const porConta=!!body.emailGoogle;
        const precisaCodigo=!porConta&&(body.coordenador||estado.membros?.some(m=>m.nome===body.nome&&m.acessoGoogle));
        if(anterior!==estado||identidade!==sessao||!titularGoogle()||!dados.coord||dados.titular===false||dados.coordenador===true||
           dados.nome!==estado.nome||alterado?.coordenador!==body.coordenador||!alterado.ativo||
           !!alterado.acessoGoogle!==porConta||(porConta&&codigo!=null)||
           (precisaCodigo&&!/^[a-f0-9]{32}$/.test(codigo||'')))throw Error('Confira a permissão após atualizar a escala.');
      }
      estado=dados;
      if(acao==='emitir'){
        if(!estado.coord||!Array.isArray(codigos)||codigos.length!==body.nomes.length||
          codigos.some((p,i)=>p.nome!==body.nomes[i]||!/^[a-f0-9]{32}$/.test(p.codigo)))throw Error('Resposta inválida.');
        return codigos;
      }
      return fundo?true:codigo||'';
    }catch(err){
      if(obsoleta())return false;
      if(err.status===401&&!qr)limpar();
      if(err.status)throw err;
      const motivo=navigator.onLine===false?'Você está sem conexão.':
        ctrl.signal.aborted?'O servidor demorou a responder.':
        recebeu?'A resposta da escala veio incompleta.':'Não foi possível conectar à escala.';
      const erro=new Error(motivo+' Confira a conexão e atualize a escala.');
      erro.incerto=true;
      throw erro;
    }finally{
      clearTimeout(timeout);
      if(consulta===ctrl)consulta=null;
      if(online&&acao==='sair')limpar();
    }
  }
  const situacaoGoogle=()=>online&&sessao&&estado?.titular===false&&
    ['disponivel','pendente','aprovado'].includes(estado.vinculoGoogle)?estado.vinculoGoogle:'';
  const vinculosGoogle=()=>titularGoogle()&&Array.isArray(estado.vinculosGoogle)?estado.vinculosGoogle:[];
  async function decidirVinculo(acao,id){
    if(!online||!sessao||!titularGoogle())throw Error('Entre com a conta Google do titular.');
    const v=vinculosGoogle().find(item=>item.id===id);
    if(!['aprovarGoogle','recusarGoogle','removerGoogle'].includes(acao)||!v||
        v.aprovado!==(acao==='removerGoogle'))throw Error('Atualize a lista de vínculos.');
    return solicitar(acao,{id,versao:estado.versao,nomeEsperado:estado.nome});
  }
  async function iniciarGoogle(vincular){
    const identidade=sessao;
    if(!online||(vincular?situacaoGoogle()!=='disponivel':params?.get('acesso')==='grupo'||paginaQR||!!estado))
      throw Error('Confira seu acesso e atualize a escala.');
    if(!await solicitar('disponivel',{}))
      throw Error('O acesso pelo Google ainda aguarda ativação. Use seu código pessoal.');
    try{
      const verificador=Array.from(window.crypto.getRandomValues(new Uint8Array(32)),
        n=>n.toString(16).padStart(2,'0')).join('');
      const hash=await window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(verificador));
      const desafio=btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
      const consulta=new URLSearchParams({provider:'google',scopes:'openid',prompt:'select_account',redirect_to:site+caminho+'index.html',
        code_challenge:desafio,code_challenge_method:'s256'});
      if(identidade!==sessao)throw Error('Sessão alterada.');
      const pedido={verificador,criado:Date.now()};
      if(vincular){
        const prova=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
        pedido.vinculo=await solicitar('iniciarVinculo',{desafio:prova,nomeEsperado:estado.nome});
      }
      window.sessionStorage.setItem(chavePKCE,JSON.stringify(pedido));
      window.location.assign(base+'/auth/v1/authorize?'+consulta.toString());
    }catch(err){if(err.status||err.incerto)throw err;throw Error('Abra a escala no navegador do seu celular ou computador e permita o armazenamento da sessão.');}
  }
  async function concluirGoogle(){
    const codigo=codigoGoogle;codigoGoogle='';
    let pedido;
    try{
      const gravado=window.sessionStorage.getItem(chavePKCE);
      window.sessionStorage.removeItem(chavePKCE);
      pedido=JSON.parse(gravado||'null');
    }catch{}
    const tempo=Date.now()-pedido?.criado;
    if(!codigo||!/^[a-f0-9]{64}$/.test(pedido?.verificador)||!Number.isFinite(tempo)||tempo<0||tempo>600000)
      throw Error('O login foi cancelado ou expirou. Toque em Entrar com Google para tentar de novo.');
    if(Object.hasOwn(pedido,'vinculo')){
      if(typeof pedido.vinculo!=='string'||!/^[0-9a-f]{64}$/.test(pedido.vinculo))throw Error('Inicie o pedido novamente.');
      await solicitar('vincular',{codigo,verificador:pedido.verificador,vinculo:pedido.vinculo});
      const aviso=Error('Pedido enviado para aprovação. Continue usando seu código até a liberação do Google.');
      aviso.vinculoEnviado=true;
      throw aviso;
    }
    return solicitar('google',{codigo,verificador:pedido.verificador});
  }
  function equipe(rows,versao,nomeEsperado){
    if(!online)return solicitar('equipe',{rows,versao,nomeEsperado});
    // A coordenação edita uma só missa por vez. Enviar apenas a equipe alterada.
    const porHorario=new Map(estado.rows.map(r=>[r.data+' '+r.horario,r]));
    const alteradas=rows.filter(r=>JSON.stringify(r)!==JSON.stringify(porHorario.get(r.data+' '+r.horario)));
    if(versao!==estado.versao||alteradas.length>1)throw Error('Atualize a escala antes de salvar.');
    if(!alteradas.length)return Promise.resolve();
    return solicitar('equipe',{registro:alteradas[0],versao,nomeEsperado});
  }
  window.escalaRede=Object.freeze({
    get nome(){return estado?.nome||'';},
    get coord(){return estado?.coord===true;},
    get versao(){return estado?.versao;},
    ler:()=>estado?.rows||[],grade:()=>estado?.grade||{},nomes:()=>estado?.nomes||[],
    entrar:convite=>solicitar('entrar',{convite}),sair:()=>solicitar('sair',{}),
    retornoGoogle:retorno&&!retornoEmail,entrarGoogle:()=>iniciarGoogle(false),concluirGoogle,
    get vinculoGoogle(){return situacaoGoogle();},
    vincularGoogle:()=>iniciarGoogle(true),vinculosGoogle,decidirVinculo,
    get googleConfirmado(){return titularGoogle();},
    get podeUsarQR(){return podeUsarQR();},
    get coordenador(){return estado?.coordenador===true&&estado?.coord===true;},
    retornoEmail,
    validarEmail:async()=>{
      if(!retornoEmail||!codigoEmail)throw Error('Este link não está disponível.');
      const nome=await solicitar('validar',{codigo:codigoEmail});
      codigoEmail='';return nome;
    },
    solicitarExclusao:(nome,edicao)=>solicitar('solicitar',{nome,edicao,versao:estado?.versao}),
    consultarExclusao:pedido=>solicitar('consultar',{pedido}),
    cancelarExclusao:pedido=>solicitar('cancelar',{pedido}),
    excluirParticipante:(pedido,nome)=>solicitar('excluir',{pedido,nome}),
    atualizar:()=>solicitar('estado'),
    atualizarFundo,
    atualizarPedidos:()=>online&&estado?.coord&&sessao?solicitar('estado',undefined,true):false,
    marcar:(remove,add,funcoes)=>solicitar('marcar',{...(online&&funcoes?{funcoes}:{}),tirar:remove.map(s=>s.key),incluir:add.map(s=>s.key),
      versao:estado.versao,nomeEsperado:estado.nome}),
    salvar:equipe,
    get limiteDiario(){return estado?.limiteDiario??null;},
    definirLimite:limiteDiario=>{
      if(!online||!estado?.coord||!sessao)throw Error('Acesso da coordenação.');
      return solicitar('limiteDiario',{limiteDiario,versao:estado.versao,nomeEsperado:estado.nome});
    },
    resumoMes:mes=>{
      if(!online||!estado?.coord||!sessao)throw Error('Acesso da coordenação.');
      return solicitar('resumoMes',{mes,nomeEsperado:estado.nome});
    },
    presenca:(chave,nome,presente,anterior)=>{
      if(!online||!estado?.coord||!sessao)throw Error('Acesso da coordenação.');
      if(![true,false,null].includes(presente)||![true,false,null].includes(anterior))throw Error('Confira a chamada.');
      return solicitar('presenca',{chave,nome,presente,anterior,nomeEsperado:estado.nome});
    },
    historico:nome=>{
      if(!online||!estado?.coord||!sessao)throw Error('Acesso da coordenação.');
      return solicitar('historico',{nome,nomeEsperado:estado.nome});
    },
    membros:()=>titularGoogle()?estado.membros||[]:(estado?.membros||[]).filter(m=>!m.coordenador),
    grupo:()=>estado?.coord===true?estado.grupo||'':'',
    pedidos:()=>estado?.coord===true?estado.pedidos||[]:[],
    permissaoQR:async(nome,edicao,permitir)=>{
      if(!online||!sessao||!titularGoogle())throw Error('Só o Bruno pode alterar esta permissão pela conta Google.');
      if(typeof permitir!=='boolean'||!Number.isSafeInteger(edicao)||edicao<0||
         !estado.membros?.some(m=>acolitoAdmin(m,nome,edicao)))
        throw Error('Escolha um acólito administrador ativo e confira o cadastro.');
      await solicitar('permissaoQR',{nome,edicao,permitir,versao:estado.versao});
    },
    abrirQR:()=>solicitar('abrirQR',{}),
    consultarQR:ticket=>solicitar('consultarQR',{ticket}),
    autorizarQR:(ticket,numero)=>solicitar('autorizarQR',{ticket,numero}),
    cancelarQR:ticket=>solicitar('cancelarQR',{ticket}),
    pedirQR:(ticket,nome,tipo)=>solicitar('pedirQR',{ticket,tipo,
      nome:typeof nome==='string'?nome.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'"):''}),
    retirarQR:recibo=>solicitar('retirarQR',{recibo}),
    pedir:(grupo,nome,tipo)=>{
      if(!online||params?.get('acesso')!=='grupo'||estado||sessao||!/^[a-f0-9]{32}$/.test(grupo))
        throw Error('Abra o link completo do grupo.');
      return solicitar('pedir',{grupo,nome,tipo});
    },
    verCodigo:(nome,edicao)=>{
      if(!online||!estado?.coord||!sessao)throw Error('Acesso da coordenação.');
      if(!Number.isSafeInteger(edicao)||!estado.membros?.some(m=>m.ativo&&!m.pendente&&!m.acessoGoogle&&m.nome===nome&&m.edicao===edicao))
        throw Error('Atualize a planilha antes de consultar o código.');
      return solicitar('verCodigo',{nome,edicao,nomeEsperado:estado.nome});
    },
    planilha:(acao,dados)=>{
      if(!online||!estado?.coord||!['cadastrar','contato','emitir','abrirGrupo','pausarGrupo','aprovarPedido','recusarPedido'].includes(acao))throw Error('Acesso da coordenação.');
      return solicitar(acao,{...dados,versao:estado.versao,nomeEsperado:estado.nome});
    },
    gerir:(acao,nome,tipo,coordenador=false,edicao,emailGoogle)=>{
      if(!online||!estado?.coord||!sessao||!['convidar','renovar','bloquear','delegar'].includes(acao))
        throw Error('Acesso da coordenação.');
      if((coordenador||acao==='delegar'||estado.membros?.some(m=>m.nome===nome&&m.coordenador))&&!titularGoogle())
        throw Error('Entre com a conta Google do titular.');
      if(acao==='delegar'&&(!Number.isSafeInteger(edicao)||!estado.membros?.some(m=>m.nome===nome&&m.ativo&&!m.pendente&&m.edicao===edicao)))
        throw Error('Atualize a equipe antes de alterar a permissão.');
      const dados=acao==='convidar'?{tipo,...(coordenador?{coordenador:true}:{})}:acao==='delegar'?{coordenador,edicao}:{};
      if(acao==='renovar'&&estado.membros?.some(m=>m.nome===nome&&m.acessoGoogle))
        throw Error('Acesso pelo Google. Use Alterar acesso para mudar para código.');
      if(emailGoogle!==undefined){
        if(!titularGoogle()||!coordenador||!['delegar','convidar'].includes(acao)||typeof emailGoogle!=='string')
          throw Error('Só o titular pode cadastrar a conta Google de um coordenador.');
        const email=emailGoogle.trim().toLowerCase();
        if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Confira o e-mail da conta Google.');
        dados.emailGoogle=email;
      }
      return solicitar(acao,{nome,...dados,versao:estado.versao,nomeEsperado:estado.nome});
    }
  });
})();
