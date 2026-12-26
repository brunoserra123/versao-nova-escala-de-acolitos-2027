// O convite e o recibo só existem enquanto esta tela estiver aberta.
(() => {
  'use strict';
  const destino='https://brunoserra123.github.io/versao-nova-escala-de-acolitos-2027/?modo=online&acesso=presencial#';
  const chave=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
  const temporario=e=>!e?.status||e.status>=500||e.status===408||e.status===429;
  function el(tag,classe='',texto=''){
    const n=document.createElement(tag);
    if(classe)n.className=classe;
    if(texto)n.textContent=texto;
    return n;
  }
  function botao(texto,acao,classe='cta'){
    const b=el('button',classe,texto);
    b.type='button';b.onclick=acao;return b;
  }
  const dica=texto=>el('p','pr-dica',texto);
  function prepararAjuda(){
    const abrir=document.getElementById('ajudaPrimeiroQR'),passos=document.getElementById('passosPrimeiroQR');
    if(!abrir||!passos)return;
    abrir.onclick=()=>{
      passos.hidden=!passos.hidden;
      abrir.setAttribute('aria-expanded',String(!passos.hidden));
    };
  }
  function conferencia(numero){
    const box=el('div','pr-conferencia');
    const valor=el('strong','',numero);
    valor.setAttribute('aria-label',numero.split('').join(' '));
    box.append(el('span','','Número de conferência'),valor);
    return box;
  }
  function tela(raiz,admin){
    const etapa=el('div','pr-etapa'),prazo=el('p','pr-tempo'),aviso=el('p','pr-aviso');
    prazo.setAttribute('role','timer');prazo.hidden=true;
    aviso.setAttribute('role','status');
    raiz.replaceChildren(etapa,prazo,aviso);
    let timer,espera,fim=0,geracao=0;
    function parar(){
      geracao++;clearInterval(timer);clearTimeout(espera);prazo.hidden=true;
    }
    function mensagem(texto,ok=false){
      aviso.className=ok?'pr-aviso pr-ok':'pr-aviso';
      if(aviso.textContent!==texto)aviso.textContent=texto;
    }
    function mostrar(titulo,...partes){
      mensagem('');
      const h=el(admin?'h3':'h2','',titulo);h.tabIndex=-1;
      etapa.replaceChildren(h,...partes);
      h.focus({preventScroll:true});
    }
    function contar(segundos,rotulo='Expira em'){
      clearInterval(timer);
      fim=Date.now()+Math.max(0,segundos)*1000;
      const exibir=()=>{
        const n=Math.max(0,Math.ceil((fim-Date.now())/1000));
        prazo.textContent=n?rotulo+' '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Verificando validade…';
        if(!n)clearInterval(timer);
      };
      prazo.hidden=false;timer=setInterval(exibir,1000);exibir();
    }
    // Só repete leituras. Um único pedido por vez e nenhum resultado após sair ou mudar de convite.
    function acompanhar(ler,atualizar,falhou,rapido=false){
      const agora=++geracao;
      async function conferir(){
        if(agora!==geracao)return;
        let demora=3000;
        try{
          const dados=await ler();
          if(agora!==geracao)return;
          mensagem('');atualizar(dados);
        }catch(e){
          if(agora!==geracao)return;
          if(!temporario(e)||Date.now()>fim+125000){parar();falhou(e);return;}
          demora=e.status===429?12000:5000;
          mensagem('Sem confirmação. Mantenha esta tela aberta. Vamos consultar de novo assim que possível.');
        }
        if(agora===geracao)espera=setTimeout(conferir,demora);
      }
      espera=setTimeout(conferir,rapido?100:3000);
    }
    return {mostrar,parar,mensagem,contar,acompanhar};
  }

  let aberto=false;
  function abrir({db,aoFechar}){
    if(aberto||!(db.googleConfirmado===true||db.podeUsarQR===true))return;
    aberto=true;
    const janela=el('dialog','pr-janela'),topo=el('div','sheet-head'),corpo=el('div','pr-corpo');
    const titulo=el('h2','','QR Code de primeiro acesso'),x=botao('×',()=>sair(),'iconbutton');
    x.setAttribute('aria-label','Fechar');titulo.id='presencialTitulo';
    janela.setAttribute('aria-labelledby',titulo.id);
    topo.append(titulo,x);janela.append(topo,corpo);document.body.append(janela);
    const ui=tela(corpo,true);
    let ticket='',fase='',ocupado=false,fechado=false;
    function travar(valor){ocupado=x.disabled=valor;}
    function sair(){
      if(fechado||ocupado)return;
      fechado=true;ui.parar();
      if(ticket&&fase!=='autorizado')db.cancelarQR(ticket).catch(()=>{});
      ticket='';janela.close();janela.remove();aberto=false;aoFechar();
    }
    janela.oncancel=e=>{e.preventDefault();sair();};
    janela.onclose=sair;
    function concluir(titulo,texto,proximo=true){
      ui.parar();ticket='';fase='fim';travar(false);
      const botoes=proximo?[botao('Gerar novo QR',gerar),botao('Fechar',sair,'quiet')]:[botao('Fechar',sair)];
      ui.mostrar(titulo,dica(texto),...botoes);
    }
    function falhou(e){
      if(e.status===401)return concluir('Sessão encerrada','Entre novamente com sua conta autorizada para usar o QR Code.',false);
      if(fase==='autorizando'&&e.status===409){
        concluir('Não foi possível autorizar',e.message);
      }else if(fase==='autorizado'||fase==='autorizando'){
        concluir('Confira a entrega','Se o código não apareceu no celular da pessoa, confira o cadastro em “Cadastrar usuários” antes de criar outro convite.');
      }else concluir('Convite indisponível',temporario(e)?'Confira a conexão e gere outro QR.':e.message);
    }
    function acompanhar(rapido=false){
      ui.acompanhar(()=>db.consultarQR(ticket),atualizar,falhou,rapido);
    }
    async function decidir(autorizar,numero){
      if(ocupado||fechado||!ticket||!['aberto','aguardando'].includes(fase))return;
      ui.parar();travar(true);fase=autorizar?'autorizando':'cancelando';
      ui.mostrar(autorizar?'Autorizando…':'Cancelando…');
      try{
        if(autorizar){
          atualizar(await db.autorizarQR(ticket,numero));
          if(ticket)acompanhar();
        }else{
          await db.cancelarQR(ticket);
          concluir('Convite cancelado','Esse QR não pode mais ser usado. Nenhum código foi liberado.');
        }
      }catch(e){
        if(!temporario(e))return falhou(e);
        ui.mostrar('Conferindo a resposta…',dica('Não repita a ação. Vamos consultar o pedido.'));
        ui.contar(10);acompanhar(true);
      }finally{travar(false);}
    }
    function atualizar(dados){
      const {situacao,segundos,nome,tipo,numero}=dados;
      if(situacao==='entregue')return concluir('Código entregue','A pessoa já pode guardar o código e entrar pelo próprio celular.');
      if(segundos<=0)return falhou({status:409,message:'O tempo de leitura acabou. Gere outro QR para continuar.'});
      ui.contar(segundos,situacao==='autorizado'?'Prazo para receber':'Expira em');
      if(fase===situacao)return;
      fase=situacao;
      if(fase==='aberto'){
        const figura=el('div','pr-figura');
        try{
          new window.QRCode(figura,{text:destino+ticket,width:530,height:530,correctLevel:window.QRCode.CorrectLevel.M});
          figura.removeAttribute('title');
          figura.setAttribute('role','img');figura.setAttribute('aria-label','QR Code de primeiro acesso');
        }catch{
          db.cancelarQR(ticket).catch(()=>{});
          return concluir('QR indisponível','Atualize a página e tente de novo.',false);
        }
        ui.mostrar('Mostre à pessoa ao seu lado',dica('Peça que ela aponte a câmera do celular para este QR Code e abra o link. Cada convite vale para uma pessoa.'),figura,botao('Cancelar convite',()=>decidir(false),'outline'));
      }else if(fase==='aguardando'){
        const pessoa=el('div','pr-pessoa');
        pessoa.append(el('strong','',nome),el('span','pr-selo',tipo==='acolito'?'Acólito':'Coroinha'));
        ui.mostrar('Confira os dois celulares',pessoa,conferencia(numero),
          dica('Só autorize se o nome e a função estiverem certos e o mesmo número aparecer no celular da pessoa ao seu lado.'),
          botao('Autorizar',()=>decidir(true,numero)),botao('Recusar',()=>decidir(false),'outline pr-negar'));
      }else if(fase==='autorizado'){
        ui.mostrar('Acesso autorizado',dica('Peça à pessoa que mantenha a tela aberta até receber o código. Você pode fechar esta janela sem cancelar o acesso.'),botao('Fechar',sair,'outline'));
      }else falhou({status:409,message:'Gere outro QR para continuar.'});
    }
    async function gerar(){
      if(ocupado||fechado||ticket)return;
      travar(true);ui.mostrar('Preparando o QR…');
      try{
        const resposta=await db.abrirQR();
        ticket=resposta.ticket;
        atualizar({situacao:'aberto',segundos:resposta.segundos});
        if(ticket)acompanhar();
      }catch(e){falhou(e);}
      finally{travar(false);}
    }
    janela.showModal();gerar();
  }

  function receber({db,ticket,entrar,voltar}){
    const raiz=document.getElementById('presencialEntrada');
    raiz.hidden=false;
    const ui=tela(raiz,false);
    const sair=botao('Voltar ao login',()=>{limpar();voltar();},'quiet pr-voltar');
    raiz.append(sair);
    function limpar(){ui.parar();raiz.hidden=true;raiz.replaceChildren();ticket='';}
    function erro(e){
      ui.parar();
      ui.mostrar('Fale com quem mostrou o QR Code',dica(temporario(e)?'Confira a conexão e pergunte se seu acesso foi liberado antes de tentar novamente.':e.message));
    }
    function entregue(codigo){
      ui.parar();
      const cartao=el('div','join-ticket'),rotulo=el('label','fieldlabel','Seu código pessoal');
      const campo=el('input','field');rotulo.htmlFor=campo.id='presencialCodigo';
      campo.type='password';campo.readOnly=true;campo.autocomplete='off';campo.value=codigo;
      const acoes=el('div','join-actions');
      const mostrar=botao('Mostrar',()=>{
        campo.type=campo.type==='password'?'text':'password';
        mostrar.textContent=campo.type==='text'?'Ocultar':'Mostrar';
        if(campo.type==='text')campo.select();
      },'quiet');
      const copiar=botao('Copiar código',async()=>{
        try{
          await navigator.clipboard.writeText(campo.value);
          ui.mensagem('Código copiado. Guarde em um lugar privado.',true);
        }catch{
          ui.mensagem('Toque em Mostrar e use a opção Copiar do celular.');
        }
      },'outline');
      acoes.append(copiar,mostrar);cartao.append(rotulo,campo,acoes);
      const acessar=botao('Entrar na escala',async()=>{
        if(acessar.disabled)return;
        sair.disabled=acessar.disabled=true;acessar.textContent='Entrando…';ui.mensagem('');
        try{
          if(await entrar(campo.value)){campo.value='';limpar();return;}
        }catch{}
        ui.mensagem('Não foi possível entrar. Guarde seu código, confira a conexão e tente novamente.');
        sair.disabled=acessar.disabled=false;acessar.textContent='Entrar na escala';
      });
      ui.mostrar('Acesso autorizado',dica('Guarde o código antes de entrar. Você vai usá-lo nos próximos acessos. Não o envie no grupo.'),cartao,acessar);
    }
    function aguardar({numero,recibo,segundos}){
      ticket='';
      ui.mostrar('Mostre este número ao administrador',conferencia(numero),dica('Confira se os quatro dígitos são iguais nos dois celulares. Mantenha a página aberta até receber seu código pessoal.'));
      ui.contar(segundos);
      ui.acompanhar(()=>db.retirarQR(recibo),dados=>{
        if(dados.situacao==='entregue')entregue(dados.codigo);
        else if(dados.segundos>0)ui.contar(dados.segundos);
        else erro({status:409,message:'O convite expirou. Peça um novo QR.'});
      },erro);
    }
    if(!chave(ticket))return ui.mostrar('QR incompleto',dica('Aponte a câmera para o QR Code no celular do Bruno ou do acólito administrador autorizado e abra o link completo.'));
    const grupoNome=el('div'),nome=el('input','field'),rotulo=el('label','fieldlabel','Nome e sobrenome');
    rotulo.htmlFor=nome.id='presencialNome';nome.maxLength=60;nome.autocapitalize='words';nome.autocomplete='off';
    nome.spellcheck=false;nome.placeholder='Ex. Maria Clara';grupoNome.append(rotulo,nome);
    const grupoTipo=el('div'),tipoTexto=el('p','fieldlabel','Como você serve?'),seletor=el('div','type-picker');
    tipoTexto.id='presencialTipo';seletor.setAttribute('role','group');seletor.setAttribute('aria-labelledby',tipoTexto.id);
    let tipo='';
    const botoes=['acolito','coroinha'].map(valor=>{
      const b=botao(valor==='acolito'?'Acólito':'Coroinha',()=>{
        tipo=valor;botoes.forEach(outro=>outro.setAttribute('aria-pressed',String(outro===b)));
      },'');
      b.setAttribute('aria-pressed','false');return b;
    });
    seletor.append(...botoes);grupoTipo.append(tipoTexto,seletor);
    function travar(v){
      for(const b of [sair,nome,enviar,...botoes])b.disabled=v;
      enviar.textContent=v?'Enviando…':'Pedir autorização';
    }
    const enviar=botao('Pedir autorização',async()=>{
      if(enviar.disabled)return;
      const valor=nome.value.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'");
      if(!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(valor)||/vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(valor)){
        ui.mensagem('Confira seu nome e sobrenome. Use apenas letras, espaços, ponto, apóstrofo ou hífen.');nome.focus();return;
      }
      if(!tipo){ui.mensagem('Escolha Acólito ou Coroinha.');botoes[0].focus();return;}
      travar(true);ui.mensagem('');
      try{
        const resposta=await db.pedirQR(ticket,valor,tipo);
        nome.value='';aguardar(resposta);
      }catch(e){
        if(e.status===400||e.status===409)ui.mensagem(e.message);
        else erro(e);
      }finally{travar(false);}
    });
    ui.mostrar('Primeiro acesso por QR Code',dica('Só o Bruno ou um acólito administrador autorizado por ele pode mostrar o QR Code e liberar seu acesso.'),grupoNome,grupoTipo,enviar,
      dica('Ao marcar uma missa, seu nome aparecerá na escala da equipe.'));
  }
  window.presencialEscala=Object.freeze({prepararAjuda,abrir,receber});
})();
