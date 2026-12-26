// Guia local. Nenhum nome, contato ou credencial é gravado neste controle.
(() => {
  'use strict';
  const porId=id=>document.getElementById(id);
  const el=(tipo,classe,texto)=>{
    const no=document.createElement(tipo);
    if(classe)no.className=classe;
    if(texto)no.textContent=texto;
    return no;
  };
  let janela,etapa=0,recurso='',voltarAoFoco;
  const chave=tipo=>'escala2027:guia:v24:'+tipo;
  function visto(tipo){try{return window.sessionStorage.getItem(chave(tipo))==='sim';}catch{return false;}}
  function dispensar(){
    porId('guiaDica').hidden=true;
    try{window.sessionStorage.setItem(chave(recurso),'sim');}catch{}
  }
  function fechar(){
    if(!janela)return;
    janela.close();janela.remove();janela=null;
    voltarAoFoco?.focus?.({preventScroll:true});
  }
  function botao(rotulo,classe,acao){
    const b=el('button',classe,rotulo);b.type='button';b.onclick=acao;return b;
  }
  function configurar(admin,online,abrirPainel){
    const tipo=admin?'coord':'equipe';
    const opcoes=[
      ['Escolha uma missa','Escolha o mês e o dia. Ative Com vagas para ver só os horários disponíveis para você.','Fim de semana','Com vagas','Domingo · 08:00','1 vaga livre','calendario'],
      ['Marque o horário','Toque no horário desejado. Se puder escolher uma função, você também pode deixar para decidir depois. Confira se a missa ficou marcada.','Domingo','08:00','Minha escala','Missa marcada','days'],
      ['Confira em Minhas missas','Consulte seus horários e adicione a missa ao calendário do celular. Se mudar de horário, atualize também a sua agenda.','Minhas missas','1','Domingo · 08:00','Adicionar ao calendário','showMine'],
      ['Precisa mudar?','Em Minhas missas, use Trocar para mudar de horário ou Pedir troca para escrever no WhatsApp. A mensagem não cancela a inscrição.','Trocar','Pedir troca','WhatsApp','Revise antes de enviar','showMine']
    ];
    if(online&&!admin)opcoes.push(['Guarde seu código','Em Minha conta, você pode pedir o vínculo com o Google. Enquanto aguarda a aprovação, continue usando o código pessoal.','Minha conta','Google','Vincular Google','Opcional','profile']);
    if(admin)opcoes.push(
      ['Organize a equipe','Abra o Painel para ver missas sem equipe e quem ainda não se inscreveu. Em Compartilhar, você encontra o QR Code e a escala do fim de semana.','Painel','Visão geral','Compartilhar','Escala do fim de semana','openPanel'],
      ['Confirme quem serviu','Depois do início da missa, abra Presença e registre a chamada. Em Frequência, consulte o histórico do mês. Só contam as presenças confirmadas.','Presença','Frequência','Participante','Presente','openPanel']
    );
    const foco=porId('openGuide');
    porId('openPanel').hidden=!admin;
    if(recurso!==tipo){
      recurso=tipo;
      porId('guiaDica').hidden=visto(tipo);
    }
    porId('guiaPular').onclick=dispensar;
    function mostrar(){
      const [titulo,descricao,a,b,c,d,destino]=opcoes[etapa],final=etapa===opcoes.length-1;
      const topo=el('div','guia-topo');
      topo.append(el('span','','Como usar  ·  '+(etapa+1)+' de '+opcoes.length),botao('Fechar','guia-sair',fechar));
      const progresso=el('div','guia-progresso');progresso.setAttribute('aria-hidden','true');
      opcoes.forEach((_,i)=>progresso.append(el('i',i<=etapa?'guia-feito':'')));
      const exemplo=el('div','guia-exemplo');exemplo.setAttribute('aria-hidden','true');
      const abas=el('div','guia-abas'),cartao=el('div','guia-cartao');
      abas.append(el('span','',a),el('strong','',b));cartao.append(el('strong','',c),el('span','',d));
      exemplo.append(abas,cartao);
      const t=el('h2','',titulo);t.id='passoTitulo';t.tabIndex=-1;
      const detalhe=el('p','guia-explica',descricao);detalhe.id='passoTexto';
      const rodape=el('div','guia-nav');
      rodape.append(botao(etapa?'Voltar':'Pular guia','outline',()=>{if(!etapa)return fechar();etapa--;mostrar();}),
        botao(final?(admin?'Abrir painel':'Ver horários'):'Próximo','cta',()=>{
          if(!final){etapa++;mostrar();return;}
          fechar();
          if(admin)abrirPainel();else porId('calendario').scrollIntoView?.({block:'start'});
        }));
      const ir=botao('Ver na escala','guia-ir',()=>{
        fechar();
        const alvo=porId(destino);
        if(destino==='showMine'||destino==='profile'||destino==='openPanel'){alvo.click();return;}
        alvo.scrollIntoView?.({block:'center'});alvo.querySelector('button:not([disabled])')?.focus?.({preventScroll:true});
      });
      janela.replaceChildren(topo,progresso,exemplo,t,detalhe,rodape);
      if(!final)janela.append(ir);
      if(janela.open)t.focus({preventScroll:true});
    }
    foco.onclick=()=>{
      if(janela)return;
      dispensar();etapa=0;voltarAoFoco=foco;
      janela=el('dialog','guia-janela');janela.id='guiaEscala';
      janela.setAttribute('aria-labelledby','passoTitulo');janela.setAttribute('aria-describedby','passoTexto');
      janela.oncancel=e=>{e.preventDefault();fechar();};
      document.body.append(janela);mostrar();janela.showModal();
    };
  }
  window.guiaEscala=Object.freeze({configurar,fechar});
})();
