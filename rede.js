// Convites, sessões e equipes da escala compartilhada ficam só na memória desta página.
(() => {
  'use strict';
  const site='https://brunoserra123.github.io';
  const caminho='/versao-nova-escala-de-acolitos-2027/';
  const retorno=window.location?.origin===site && window.location.pathname===caminho+'index.html'
    && /(?:^#|&)(?:access_token|error|error_code)=/.test(window.location.hash||'');
  const online=retorno||window.location?.origin===site && new URLSearchParams(window.location.search).get('modo')==='online';
  let tokenEmail='';
  if(retorno){
    tokenEmail=new URLSearchParams(window.location.hash.slice(1)).get('access_token')||'';
    window.history.replaceState(null,'',caminho+'?modo=online');
  }
  if(online)window.ESCALA_SERVIDOR=true;
  window.ESCALA_ONLINE=online;
  if(window.ESCALA_SERVIDOR!==true)return;
  const base='https://cfkoghqscgbfgfxjduen.supabase.co';
  let estado=null,sessao='';
  function limpar(){estado=null;sessao='';}
  async function solicitar(acao,body){
    const porEmail=acao==='solicitar'||acao==='confirmar';
    if(porEmail&&!online)throw Error('Acesse a Escala 2027 online.');
    if(online&&!sessao&&acao==='estado')return;
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
    try{
      let url='/api/'+acao;
      const op={method:body?'POST':'GET',credentials:'same-origin',mode:'same-origin',
        cache:'no-store',redirect:'error',signal:ctrl.signal,headers:{'X-Escala':'1'}};
      if(online){
        if(document.querySelector('meta[name="escala-api"]')?.content!==base)throw Error('Servidor inválido.');
        url=base+'/functions/v1/'+(porEmail?'escala-acesso':'escala-2027');
        Object.assign(op,{method:'POST',credentials:'omit',mode:'cors',referrerPolicy:'no-referrer',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({acao,...body,...(porEmail||acao==='entrar'?{}:{sessao})})});
      }else if(body){
        op.headers['Content-Type']='application/json';
        op.body=JSON.stringify(body);
      }
      const response=await fetch(url,op);
      if(response.status===401)limpar();
      const result=await response.json();
      if(!response.ok){
        const erro=new Error(response.status===409&&!online?
          'Alguém alterou a escala. Feche a janela e atualize antes de tentar novamente.':
          result.erro||'Não foi possível confirmar a operação.');
        erro.status=response.status;
        throw erro;
      }
      if(acao==='solicitar'){
        if(result.ok!==true)throw Error('Resposta inválida.');
        return;
      }
      if(acao==='sair'){limpar();return;}
      if(!Array.isArray(result.rows)||!Array.isArray(result.nomes)||!result.nomes.includes(result.nome)||
        !result.grade||result.versao==null)throw Error('Resposta inválida.');
      const {sessao:nova,codigo,...dados}=result;
      if(online&&(acao==='entrar'||acao==='confirmar')){
        if(acao==='confirmar'&&result.coord!==true)throw Error('Acesso restrito.');
        if(!/^[a-f0-9]{64}$/.test(nova))throw Error('Sessão inválida.');
        sessao=nova;
      }
      estado=dados;
      return codigo||'';
    }catch(err){
      if(err.status)throw err;
      throw Error('Sem confirmação do servidor. Confira a conexão e atualize a escala.');
    }finally{clearTimeout(timeout);if(online&&acao==='sair')limpar();}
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
    retornoEmail:retorno,
    pedirLink:email=>solicitar('solicitar',{email}),
    confirmarEmail:async()=>{
      const token=tokenEmail;tokenEmail='';
      if(!token)throw Error('O link expirou ou já foi usado. Solicite outro link.');
      return solicitar('confirmar',{token});
    },
    atualizar:()=>solicitar('estado'),
    marcar:(remove,add)=>solicitar('marcar',{tirar:remove.map(s=>s.key),incluir:add.map(s=>s.key),
      versao:estado.versao,nomeEsperado:estado.nome}),
    salvar:equipe,
    membros:()=>estado?.membros||[],
    gerir:(acao,nome,tipo)=>solicitar(acao,{nome,...(acao==='convidar'?{tipo}:{}),versao:estado.versao,nomeEsperado:estado.nome})
  });
})();
