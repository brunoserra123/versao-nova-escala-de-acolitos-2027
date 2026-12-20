// Modo de teste com servidor. Não grava convites, sessões ou equipes no localStorage.
(() => {
  'use strict';
  if(window.ESCALA_SERVIDOR!==true)return;
  let estado=null;
  async function solicitar(acao,body){
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
    try{
      const op={method:body?'POST':'GET',credentials:'same-origin',mode:'same-origin',
        cache:'no-store',redirect:'error',signal:ctrl.signal,headers:{'X-Escala':'1'}};
      if(body){
        op.headers['Content-Type']='application/json';
        op.body=JSON.stringify(body);
      }
      const response=await fetch('/api/'+acao,op);
      const result=await response.json();
      if(!response.ok){
        if(response.status===401)estado=null;
        const erro=new Error(response.status===409?
          'Alguém alterou a escala. Feche a janela e atualize antes de tentar novamente.':
          result.erro||'Não foi possível confirmar a operação.');
        erro.status=response.status;
        throw erro;
      }
      if(acao==='sair'){estado=null;return;}
      if(!Array.isArray(result.rows)||!Array.isArray(result.nomes)||!result.nomes.includes(result.nome)||
        !result.grade||result.versao==null)throw Error('Resposta inválida.');
      estado=result;
    }catch(err){
      if(err.status)throw err;
      throw Error('Sem confirmação do servidor. Confira a conexão e atualize a escala.');
    }finally{clearTimeout(timeout);}
  }
  window.escalaRede=Object.freeze({
    get nome(){return estado?.nome||'';},
    get coord(){return estado?.coord===true;},
    get versao(){return estado?.versao;},
    ler:()=>estado?.rows||[],grade:()=>estado?.grade||{},nomes:()=>estado?.nomes||[],
    entrar:convite=>solicitar('entrar',{convite}),sair:()=>solicitar('sair',{}),
    atualizar:()=>solicitar('estado'),
    marcar:(remove,add)=>solicitar('marcar',{tirar:remove.map(s=>s.key),incluir:add.map(s=>s.key),
      versao:estado.versao,nomeEsperado:estado.nome}),
    salvar:(rows,versao,nomeEsperado)=>solicitar('equipe',{rows,versao,nomeEsperado})
  });
})();
