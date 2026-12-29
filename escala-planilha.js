// Escala da Paróquia Nossa Senhora do Perpétuo Socorro.
(() => {
'use strict';
const $=id=>document.getElementById(id);
if(typeof window.ESCALA_SERVIDOR!=='boolean'){
  $('appBody').hidden=$('endbar').hidden=$('tabs').hidden=true;
  $('access').hidden=false;$('login').disabled=true;
  $('loginStatus').textContent='Não foi possível carregar a configuração da escala. Reabra o aplicativo.';
  return;
}
const shared=window.ESCALA_SERVIDOR,online=shared&&window.ESCALA_ONLINE===true;
const acessoGrupo=online&&new URLSearchParams(window.location.search).get('acesso')==='grupo';
const viaPresencial=online&&!window.escalaRede?.retornoGoogle&&!window.escalaRede?.retornoEmail&&
  new URLSearchParams(window.location.search).get('acesso')==='presencial';
let recebendoQR=viaPresencial,mostrandoQR=false;
const acessoEquipe=acessoGrupo||online&&new URLSearchParams(window.location.search).get('acesso')==='equipe';
const enderecoEquipe='https://brunoserra123.github.io/versao-nova-escala-de-acolitos-2027/?modo=online&acesso=equipe';
const orientacao=acessoEquipe?'Digite o código pessoal que recebeu da coordenação. Seu nome aparecerá na escala assim que você entrar.':
  'Use o código pessoal que você recebeu da coordenação.';
const saudacao=nome=>'Olá, '+nome+'!';
const tituloGerador='Cadastrar usuários';
const mensagemConvite=codigo=>[
  'Escala de Acólitos e Coroinhas 2027',enderecoEquipe,'',
  'Seu código pessoal',codigo,'',
  'Abra o link, cole o código e toque em Entrar. Guarde o código só para você.'
].join('\n');
function abrirWhatsApp(codigo,telefone=''){
  if(!online||!user||!db.coord||!codigo||!/^(?:[1-9][0-9]{7,14})?$/.test(telefone))return false;
  try{
    window.open('https://wa.me/'+telefone+'?text='+encodeURIComponent(mensagemConvite(codigo)),'_blank','noopener,noreferrer');
    return true;
  }catch{return false;}
}
const A=window.agenda,db=shared?window.escalaRede:window.escalaLocal;
let concluirPedido;
if(online){
  document.title='Escala do Altar 2027';
  $('accessTitle').textContent='Escala 2027';
  $('accessText').textContent=orientacao;
  $('inviteLabel').textContent='Código pessoal';
  $('examplesLink').hidden=acessoEquipe;
  $('accessGoogle').hidden=$('googleLogin').hidden=acessoGrupo||viaPresencial;
  if($('groupGoogleHelp'))$('groupGoogleHelp').hidden=!acessoGrupo;
}
if(!shared&&window.location?.origin==='https://brunoserra123.github.io'){
  $('onlineLink').hidden=false;
}
function startMonth(now=A.localNow()){
  const current=now.slice(0,7);
  if(online&&current<'2027-01')return '2027-01';
  if(online&&current>'2027-12')return '2027-12';
  return current;
}
let people=db.nomes(), grade=db.grade(),busy=false,offline=false;
const profileKey='perpetuo-socorro:escala-mobile:demonstracao:v1:nome';
let month=startMonth(), filter='weekend', user='Bruno', groups=[],slots=[],mine=[],timer,installEvent;
let somenteVagas=false,oferecerGoogle=false;
if(shared)user='';
else try { const saved=localStorage.getItem(profileKey);if(saved===''||people.includes(saved)) user=saved; } catch {}
const icons={
 qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6.5 6.5h.1m10.4 0h.1M6.5 17.5h.1M14 14h3v3h4v4h-3m-4-3v3m7-7h.1',
 bell:'M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 9h17C20.5 15 18 14 18 8ZM10 21a3 3 0 0 0 4 0',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
 link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 table:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM3 9h18M3 15h18M10 9v12',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1',
 bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 people:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M12.5 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3.7a4 4 0 0 1 0 7.4M18 14.5a5 5 0 0 1 4 4.9v.6',
 down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
 menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M6 18 18 6',
 logout:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5',
 chat:'M4.2 17.1A9.4 9.4 0 1 1 7 20L2.6 21.4Z M8.8 7.5c.4-.2.7 0 .9.4l.8 1.8c.2.4-.2.8-.8 1.4.7 1.4 1.9 2.5 3.4 3.1l.9-1.1c.3-.3.5-.3.9-.1l1.7.8c.5.3.4 1.1 0 1.7-.6.9-1.7 1.2-2.9.9-3.4-1-6.1-3.9-6.4-6.1-.2-1.2.4-2.4 1.5-2.8Z',
 check:'m5 12 4 4L19 6',plus:'M5 12h14M12 5v14',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.3',
 settings:'M4 7h7m4 0h5M4 17h4m4 0h8M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 refresh:'M20 11a8 8 0 0 0-13.7-4.6L4 9m0 0V4m0 5h5M4 13a8 8 0 0 0 13.7 4.6L20 15m0 0v5m0-5h-5',
 repeat:'m16 2 4 4-4 4m4-4H8a5 5 0 0 0-5 5v1m5 10-4-4 4-4m-4 4h12a5 5 0 0 0 5-5v-1',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5'
};
function el(tag,cls='',txt=''){
  const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=='')e.textContent=txt;return e;
}
function icon(key){
  const e=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(e.namespaceURI,'path');
  e.setAttribute('viewBox','0 0 24 24');e.setAttribute('aria-hidden','true');e.setAttribute('class','ico');
  p.setAttribute('d',icons[key]);e.append(p);return e;
}
document.querySelectorAll('[data-icon]').forEach(e=>e.replaceWith(icon(e.dataset.icon)));
function button(label,fn,cls=''){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
const modal=$('sheet'), body=$('sheetBody');
let personalCode=null,managing=false,aoFecharExclusao=null;
let limparPlanilha;
function descartarPlanilha(){
  if(!limparPlanilha)return;
  limparPlanilha();limparPlanilha=null;
  modal.className='';body.replaceChildren();
}
function forgetCode(){
  if(!personalCode)return;
  personalCode.value='';personalCode.remove();personalCode=null;
}
function dialog(title){
  aoFecharExclusao?.();
  forgetCode();
  if($('accountAlerts'))$('accountAlerts').hidden=true;
  body.replaceChildren();$('dialogTitle').textContent=title;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;$('closeSheet').focus({preventScroll:true});
}
function close(){if(managing)return;aoFecharExclusao?.();descartarPlanilha();forgetCode();if(modal.open)modal.close();}
modal.addEventListener('cancel',e=>{if(managing)e.preventDefault();else forgetCode();});
modal.addEventListener('close',()=>{if(!modal.open){
  aoFecharExclusao?.();
  if($('accountAlerts'))$('accountAlerts').hidden=true;
  descartarPlanilha();forgetCode();
}});
$('closeSheet').onclick=close;
modal.onclick=e=>{if(e.target===modal){
  const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
}};
function notify(msg,undo){
  const t=$('toast');clearTimeout(timer);t.replaceChildren(el('span','',msg));t.hidden=false;
  if(undo)t.append(button('Desfazer',()=>{t.hidden=true;undo();}));
  timer=setTimeout(()=>t.hidden=true,undo?5500:3200);
}
function confirmAction(title,msg,action,fn){
  dialog(title);body.append(el('p','explain',msg),button(action,fn,'cta destructive'),button('Cancelar',close,'outline'));
}
const selected=s=>!!user&&s.names.includes(user);
const when=s=>s.day+', '+s.date.slice(0,5)+' às '+s.time;
const shortMonth=s=>new Date(s.key.slice(0,10)+'T12:00:00Z').toLocaleDateString('pt-BR',{month:'short',timeZone:'UTC'}).replace('.','');
const serverCount=n=>n===1?'1 pessoa':n+' pessoas';
function dateTile(s){
  const tile=el('div','date-tile');tile.append(el('strong','',s.date.slice(0,2)),el('span','',shortMonth(s)));return tile;
}
function save(rows){if(shared)throw Error('Use o servidor da escala.');db.salvar(rows);render();}
function syncNote(message,withRetry=false){
  const status=$('syncStatus');status.hidden=!message;status.replaceChildren();
  if(message)status.append(el('span','',message));
  if(withRetry)status.append(button(online?'Atualizar escala':'Atualizar',()=>sync('estado'),'outline'));
}
let pedidosVistos=new Set(),audioPedidos=null,consultandoPedidos=false;
const adminOnline=()=>online&&!!user&&db.coord;
const textoSom='Receba um aviso sonoro para cada novo pedido enquanto a escala estiver aberta.';
function exibirSom(mensagem){
  const ativo=!!audioPedidos;
  $('adminRequestSound').setAttribute('aria-pressed',String(ativo));
  $('soundAction').textContent=ativo?'Desativar som':'Ativar som';
  $('soundNote').textContent=mensagem||(ativo?'Som ligado nesta sessão. Mantenha a escala aberta para ouvir os avisos.':textoSom);
}
function desligarSom(mensagem){
  const anterior=audioPedidos;
  audioPedidos=null;
  anterior?.close?.()?.catch?.(()=>{});
  exibirSom(mensagem);
}
function tocarAviso(){
  const audio=audioPedidos;
  if(!adminOnline()||!audio)return;
  try{
    for(const [i,hz] of [659,880].entries()){
      const tom=audio.createOscillator(),volume=audio.createGain(),inicio=audio.currentTime+i*0.16;
      tom.frequency.value=hz;
      volume.gain.setValueAtTime(0.0001,inicio);
      volume.gain.exponentialRampToValueAtTime(0.095,inicio+0.018);
      volume.gain.exponentialRampToValueAtTime(0.0001,inicio+0.36);
      tom.connect(volume);volume.connect(audio.destination);
      tom.start(inicio);tom.stop(inicio+0.38);
    }
  }catch{desligarSom('Não foi possível tocar o aviso. Os alertas visuais continuam ativos.');}
}
async function alternarSom(){
  if(!adminOnline()||!modal.open||$('accountAlerts').hidden)return;
  if(audioPedidos)return desligarSom();
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    const audio=audioPedidos=new Audio();
    if(audio.state==='suspended')await audio.resume();
    if(audioPedidos!==audio||!adminOnline())return;
    exibirSom();tocarAviso();
  }catch{desligarSom('Este navegador não liberou o som. Os alertas visuais continuam ativos.');}
}
function avisarPedidos(){
  if(!online||!$('adminRequestAlert'))return;
  const ativo=adminOnline(),pedidos=ativo?db.pedidos?.()||[]:[];
  const ids=new Set(pedidos.map(p=>p.id)),n=ids.size;
  const novo=pedidos.some(p=>!pedidosVistos.has(p.id));
  const mudou=novo||pedidosVistos.size!==n;
  pedidosVistos=ids;
  const texto=n===1?'1 pedido de acesso':n+' pedidos de acesso';
  document.title=(n?'('+n+') ':'')+'Escala do Altar 2027';
  $('adminRequestAlert').hidden=$('avatarBadge').hidden=$('requestBadge').hidden=$('sheetRequest').hidden=!n;
  $('adminRequestSound').hidden=!ativo;
  if(!ativo){
    $('accountAlerts').hidden=true;
    if(audioPedidos)desligarSom();
  }
  if(n)$('profile').setAttribute('aria-describedby','adminRequestCount');
  else $('profile').removeAttribute('aria-describedby');
  $('openRoster').title=n?texto:'Planilha da equipe';
  $('sheetRequest').setAttribute('aria-label',texto);
  $('sheetRequest').title=texto;
  $('avatarBadge').textContent=$('requestBadge').textContent=$('sheetRequestCount').textContent=n?String(n):'';
  $('accountRequestLabel').textContent='Pedidos de acesso ('+n+')';
  if(mudou){
    $('adminRequestCount').textContent=n?texto:'';
    if(novo){
      const destaque=$('adminRequestAlert');
      if(destaque.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        destaque.animate([{boxShadow:'0 0 0 0 #bc560c66'},{boxShadow:'0 0 0 8px #bc560c00'}],{duration:820,iterations:3});
      tocarAviso();
    }
    if(!busy)limparPlanilha?.atualizarFila?.();
  }
}
async function conferirPedidos(){
  if(consultandoPedidos||!adminOnline()||busy||!db.atualizarPedidos)return;
  consultandoPedidos=true;
  try{
    if(await db.atualizarPedidos()&&adminOnline()&&!busy){avisarPedidos();atualizarVinculos();}
  }catch(err){
    if(user&&!db.nome&&!busy){updateShared(true);$('loginStatus').textContent=err.message;}
  }finally{consultandoPedidos=false;}
}
function clearSessionView(){
  window.painelEscala?.fechar();
  window.guiaEscala?.fechar();
  close();
  for(const d of [...document.querySelectorAll('dialog.coord-dialog[open]')].reverse()){
    d.close();d.remove();
  }
  clearTimeout(timer);
  for(const id of ['days','myList','nextService','sheetBody','toast','dialogTitle','username','avatar','countPill','sideCount','demoText'])$(id).replaceChildren();
  $('profile').removeAttribute('aria-label');
  if(online)$('welcomeTitle').textContent='';
  $('toast').hidden=$('nextService').hidden=$('manageMine').hidden=$('countPill').hidden=true;
  $('manageMine').textContent='Gerenciar minhas missas';
  syncNote('');
  month=startMonth();filter='weekend';slots=[];groups=[];mine=[];
  somenteVagas=false;oferecerGoogle=false;dispensadoGoogle='';
}
function updateShared(signedOut=false){
  const next=signedOut?'':db.nome;
  if(!next||next!==user)clearSessionView();
  user=next;people=user?db.nomes():[];grade=user?db.grade():{};
  $('appBody').hidden=$('tabs').hidden=$('endbar').hidden=!user;
  if(online&&user&&$('welcomeTitle').textContent!==saudacao(user)){
    $('welcomeTitle').textContent=saudacao(user);
    $('welcomeTitle').className='welcome-name';
  }
  $('access').hidden=!!user||recebendoQR;
  if($('primeiroAcessoQR'))$('primeiroAcessoQR').hidden=!!user||!online||acessoGrupo||recebendoQR||!!db.retornoEmail;
  if($('abrirPresencial'))$('abrirPresencial').hidden=!podeMostrarQR();
  if($('avisoAdminQR')){
    const mostrar=adminOnline()&&!podeMostrarQR();
    $('avisoAdminQR').hidden=!mostrar;
    $('avisoAdminQR').textContent=!mostrar?'':db.coordenador?
      'Primeiro acesso por QR Code · Só o Bruno ou um acólito administrador autorizado por ele pode liberar esse acesso.':
      'Primeiro acesso por QR Code · Bruno, saia e entre com sua conta Google para mostrar o QR Code ou autorizar um acólito administrador.';
  }
  if(user&&concluirPedido)concluirPedido();
  $('logout').hidden=!user;
  $('openRoster').hidden=!(online&&user&&db.coord);
  atualizarLinkGrupo();
  avisarPedidos();
  atualizarVinculos();
  $('goCoord').hidden=$('openRoles').hidden=!db.coord;
  if($('generateCodes'))$('generateCodes').hidden=!(online&&user&&db.coord);
  if(!user)return;
  if(month<startMonth())month=startMonth();
  render();
}
let oferecerAoTerminar;
function travarEntrada(valor){
  busy=valor;$('login').disabled=valor;
  $('logout').disabled=valor;
  if(online)$('googleLogin').disabled=$('invite').disabled=valor;
  if(!valor)oferecerAoTerminar?.();
}
async function entrarGoogle(){
  if(!online||acessoGrupo||busy||user)return;
  travarEntrada(true);
  const aviso=$('loginStatus');
  $('invite').value='';
  aviso.className='is-info';aviso.textContent='Conectando ao Google…';
  try{
    await db.entrarGoogle();
  }catch(err){aviso.className='';aviso.textContent=err.message;}
  finally{travarEntrada(false);}
}
async function sync(acao,operacao,msg,confirmou,inscricao=false){
  if(busy)return notify('Aguarde a atualização da escala.');
  travarEntrada(true);
  const before=user;
  if(acao==='estado'&&user)syncNote('Atualizando a escala…');
  if(acao==='google')$('loginStatus').textContent='Verificando a conta Google…';
  if(acao==='entrar')$('loginStatus').textContent=online?'Validando seu código…':'Validando o convite…';
  if(acao==='sair'){close();syncNote('Saindo da escala…');}
  if(acao==='marcar'||acao==='equipe')syncNote(online?'Salvando na Escala 2027…':'Salvando no servidor de teste…');
  if(acao==='marcar')close();
  try{
    let codigo;
    try{
      codigo=await (operacao?operacao():db.atualizar());
    }catch(err){
      if(!online||acao!=='marcar'||!db.nome||!confirmou||!err.incerto)throw err;
      // A alteração pode já estar salva. Confira o resultado sem reenviar a ação.
      syncNote('Conferindo sua alteração na escala…');
      await db.atualizar();
      if(db.nome!==before||!confirmou())
        msg='A alteração ainda não aparece. Confira Minhas missas antes de tentar de novo.';
    }
    offline=false;syncNote('');
    if(acao==='entrar'||acao==='sair'||before!==db.nome){
      $('invite').value='';$('loginStatus').textContent='';close();
      if(online)$('loginStatus').className='';
    }
    if(online&&inscricao&&before===db.nome&&confirmou())oferecerGoogle=true;
    updateShared(acao==='sair');
    if(online&&acao==='entrar'&&db.coord&&codigo)showPersonalCode(user,codigo,true);
    if(msg&&user)notify(online?msg:msg+' · Confirmado no teste');
  }catch(err){
    if(acao==='google'&&err.vinculoEnviado){
      offline=false;updateShared(true);$('invite').value='';
      $('loginStatus').className='is-info';$('loginStatus').textContent=err.message;
      return;
    }
    if(online)$('loginStatus').className='';
    offline=!online||acao==='estado'||!err.status||err.incerto||err.status===409;
    if(!db.nome||err.status===401||(online&&acao==='sair')){
      if(before||acao==='sair')$('invite').value='';
      if(acao!=='estado'||err.status!==401||before)$('loginStatus').textContent=err.message;
      if(online&&acao==='sair'&&err.status!==401)
        $('loginStatus').textContent='Você saiu neste aparelho. Não foi possível confirmar a saída no servidor.';
      updateShared(true);
    }else{
      const aviso=acao==='marcar'&&err.incerto?
        'Não foi possível confirmar a alteração. Atualize e confira Minhas missas antes de tentar de novo.':err.message;
      syncNote(aviso,true);
      if(acao!=='estado'&&acao!=='equipe'){close();notify(aviso);}
    }
    if(acao==='equipe')throw err;
  }finally{
    travarEntrada(false);
  }
}
function login(){
  if(online)$('loginStatus').className='';
  const code=$('invite').value.trim();
  if(!code){$('loginStatus').textContent=online?'Digite seu código pessoal.':'Cole o código do convite para entrar.';return;}
  return sync('entrar',()=>db.entrar(code));
}
function prepararPedido(){
  const grupo=window.location.hash.slice(1);
  const valido=/^[0-9a-f]{32}$/.test(grupo);
  const nome=$('joinName'),status=$('loginStatus'),codigo=$('joinCode'),salvo=$('joinSaved');
  const alternar=$('joinSwitch'),mostrar=$('joinShow'),copiar=$('joinCopy'),verificar=$('joinCheck');
  const botoes=[['acolito',$('joinAcolito')],['coroinha',$('joinCoroinha')]];
  let tipo='',tela='',enviando=false;
  function escolher(valor){
    tipo=valor;
    for(const [v,b] of botoes)b.setAttribute('aria-pressed',String(v===tipo));
  }
  function abrir(passo){
    tela=passo;
    $('joinAsk').hidden=passo!=='pedido';
    $('joinWait').hidden=passo!=='espera';
    $('viaCode').hidden=passo!=='entrar';
    alternar.hidden=passo==='espera'||!valido;
    alternar.textContent=passo==='pedido'?'Já tenho código':'Pedir meu acesso';
    $('accessTitle').textContent=passo==='pedido'?'Participar da escala':passo==='espera'?'Pedido enviado':'Entrar na escala';
    $('accessText').textContent=passo==='pedido'?'Informe seu nome e sua função. Você receberá um código para usar assim que a coordenação aprovar.':
      passo==='espera'?'A coordenação recebeu seu pedido. Guarde o código abaixo para entrar após a aprovação.':
      valido?'Use o código pessoal que você guardou. Se o pedido estiver pendente, aguarde a aprovação.':
      'Para pedir acesso, abra o link completo enviado no grupo. Se já tem o código, entre por aqui.';
    $('invite').value='';status.className='';status.textContent='';
  }
  for(const [valor,b] of botoes)b.onclick=()=>{if(!enviando)escolher(valor);};
  alternar.onclick=()=>{
    if(!enviando&&!busy&&!user&&tela!=='espera')abrir(tela==='pedido'?'entrar':'pedido');
  };
  $('joinSend').onclick=async()=>{
    if(tela!=='pedido'||enviando||busy||user||!valido)return;
    const valor=nome.value.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'");
    if(!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(valor)||/vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(valor)){
      status.textContent='Confira o nome e o sobrenome. Use apenas letras, espaços, ponto, apóstrofo ou hífen.';nome.focus();return;
    }
    if(!tipo){status.textContent='Escolha Acólito ou Coroinha.';return;}
    const desativar=v=>{
      enviando=nome.disabled=alternar.disabled=$('joinSend').disabled=v;
      for(const [,b] of botoes)b.disabled=v;
      $('joinSend').textContent=v?'Enviando pedido…':'Pedir acesso';
    };
    desativar(true);status.textContent='';
    try{
      const pedido=await db.pedir(grupo,valor,tipo);
      if(user||tela!=='pedido')return;
      nome.value='';escolher('');
      codigo.value=pedido.codigo;$('joinRef').textContent=pedido.ref;
      abrir('espera');copiar.focus();
    }catch(err){status.textContent=err.message;}
    finally{desativar(false);}
  };
  function revelar(sim){
    codigo.type=sim?'text':'password';
    mostrar.textContent=sim?'Ocultar':'Mostrar';
    if(sim)codigo.select?.();
  }
  mostrar.onclick=()=>{if(tela==='espera'&&!user)revelar(codigo.type==='password');};
  copiar.onclick=async()=>{
    if(tela!=='espera'||!codigo.value||user)return;
    try{
      await navigator.clipboard.writeText(codigo.value);
      if(tela==='espera')salvo.textContent='Código copiado. Guarde em um lugar privado.';
    }catch{
      if(tela!=='espera')return;
      revelar(true);salvo.textContent='Selecione o código e use a opção Copiar do aparelho.';
    }
  };
  verificar.onclick=async()=>{
    if(!codigo.value||user||busy||tela!=='espera')return;
    verificar.disabled=true;
    try{await sync('entrar',()=>db.entrar(codigo.value));}
    finally{verificar.disabled=false;}
  };
  concluirPedido=()=>{
    nome.value=codigo.value=salvo.textContent=$('joinRef').textContent='';
    revelar(false);escolher('');abrir('entrar');concluirPedido=null;
  };
  abrir(valido?'pedido':'entrar');
}
let porDia=new Map();
function limiteAtingido(s,origem){
  return db.limiteDiario!=null&&origem?.date!==s.date&&(porDia.get(s.date)||0)>=db.limiteDiario;
}
const lotada=s=>s.limite!=null&&s.names.length>=s.limite;
const ocupacao=s=>s.limite==null?'Sem limite':s.names.length+' de '+s.limite+(lotada(s)?' · Lotada':'');
const disponivelParaMim=s=>!selected(s)&&!lotada(s)&&!limiteAtingido(s);
function vagasLivres(s){
  if(s.limite==null)return 'Sem limite';
  const n=s.limite-s.names.length;
  return n<=0?'Lotada':n===1?'1 vaga livre':n+' vagas livres';
}
function campoFuncao(s){
  const sel=el('select','field');sel.id='minhaFuncao';
  const label=el('label','fieldlabel','Função (opcional)');label.htmlFor=sel.id;
  sel.append(new Option('Decidir na hora',''));
  for(const f of A.funcoesDisponiveis)sel.append(new Option(f,f));
  sel.value=s.funcoes[user]||'';
  body.append(label,sel,el('p','muted role-hint','Você pode alterar sua escolha em Minhas missas.'));
  return sel;
}
function minhaFuncao(s,editar=false){
  dialog('Função (opcional)');
  body.append(el('p','explain',when(s)+' · '+ocupacao(s)));
  const sel=campoFuncao(s);
  body.append(button(editar?'Salvar função':'Marcar missa',()=>change([],editar?[]:[s],
    editar?'Função atualizada.':'Missa marcada · '+s.date.slice(0,5)+' às '+s.time,true,{[s.key]:sel.value}),'cta'),
    button('Voltar',editar?openMine:close,'outline'));
}
function change(remove,add,msg,undoable=true,escolhas){
  if(add.some(s=>limiteAtingido(s,remove[0])))return notify('Limite diário atingido. Use Trocar em Minhas missas.');
  if(add.some(lotada))return notify('Esta missa está lotada. Escolha outro horário.');
  if(!user)return chooseName();
  if(shared){
    if(busy)return notify('Aguarde a atualização da escala.');
    if(offline){close();return sync('estado',null,'Escala atualizada. Confira e tente de novo');}
    const confirmou=()=>{
      const registros=new Map(db.ler().map(r=>[r.data.split('/').reverse().join('-')+' '+r.horario,r]));
      const inscrito=key=>String(registros.get(key)?.acolitos||'').split(',').some(n=>n.trim()===user);
      return remove.every(s=>!inscrito(s.key))&&add.every(s=>inscrito(s.key))&&
        Object.entries(escolhas||{}).every(([key,funcao])=>
          inscrito(key)&&(registros.get(key).funcoes?.[user]||'')===funcao);
    };
    return sync('marcar',()=>db.marcar(remove,add,escolhas),msg,confirmou,add.length>0&&!remove.length);
  }
  try{
    const old=db.ler(),next=A.change(old,user,remove,add,undefined,escolhas,db.limiteDiario),priorUser=user;
    save(next);close();
    notify(msg,undoable?()=>{
      if(user!==priorUser||JSON.stringify(db.ler())!==JSON.stringify(next))return notify('A escala mudou. Confira suas missas.');
      save(old);notify('Alteração desfeita.');
    }:null);
  }catch(err){close();render();notify(err.message);}
}
function toggle(s){
  if(!user)return chooseName();
  if(selected(s))return confirmAction('Desmarcar missa?',when(s)+(s.funcoes[user]?' · '+s.funcoes[user]:''),'Desmarcar',()=>change([s],[],'Missa desmarcada.'));
  if(limiteAtingido(s))return notify('Limite diário atingido. Use Trocar em Minhas missas.');
  if(lotada(s))return notify('Esta missa está lotada. Escolha outro horário.');
  if(s.modoFuncoes==='pessoa')return minhaFuncao(s);
  return change([],[s],'Missa marcada · '+s.date.slice(0,5)+' às '+s.time);
}
function dayCard(group){
  const first=group[0],card=el('article','day'),head=el('div','day-head'), grid=el('div','slots');
  const heading=el('h3','',first.day);
  if(first.key.slice(0,10)===A.localNow().slice(0,10))heading.append(el('span','today','Hoje'));
  const team=button('',()=>showTeam(groups.find(g=>g[0].date===first.date)||group),'team');
  team.append(icon('people'),el('span','','Equipe'),icon('right'));
  team.setAttribute('aria-label','Ver equipe de '+first.day+', '+first.date.slice(0,5));
  head.append(dateTile(first),heading,team);card.append(head,grid);
  for(const s of group){
    const checked=selected(s),b=button('',()=>toggle(s),'slot');
    b.setAttribute('aria-pressed',String(checked));b.dataset.slot=s.key;
    const cheia=lotada(s),vagas=ocupacao(s);
    const diario=!checked&&!cheia&&limiteAtingido(s);
    b.disabled=diario||(cheia&&!checked);
    const resumo=diario?'Limite diário':s.limite!=null?(checked?vagas:vagasLivres(s)):
      s.label||(checked?'Marcada':s.names.length?serverCount(s.names.length):'Sem equipe');
    if(!checked&&!b.disabled&&s.limite!=null)b.dataset.vagas=s.limite-s.names.length===1?'ultima':'livres';
    b.setAttribute('aria-label',when(s)+(checked?', marcada':diario?', limite diário atingido':cheia?'':', disponível')+', '+
      (s.limite!=null?vagasLivres(s)+', '+vagas:serverCount(s.names.length)));
    const line=el('span','time');line.append(el('strong','',s.time));
    if(!b.disabled)line.append(icon(checked?'check':'plus'));
    b.append(line,el('span','slot-sub',resumo));
    if(s.limite!=null&&s.label)b.append(el('span','slot-sub',s.label));
    grid.append(b);
  }
  return card;
}
function choiceRow(s,full){
  const item=el('div','choice'),info=el('div','choice-info');
  info.append(el('strong','',s.day),el('span','',s.time+(s.label?' · '+s.label:'')));
  if(s.funcoes[user])info.append(el('small','',s.funcoes[user]));
  else if(s.modoFuncoes!=='coordenacao')info.append(el('small','','Decidir na hora'));
  item.append(dateTile(s),info);
  if(full){
    const acts=el('div','choice-actions');
    if(s.modoFuncoes==='pessoa')acts.append(button('Minha função',()=>minhaFuncao(s,true),'outline'));
    acts.append(button('Trocar',()=>swap(s),'outline'),button('Pedir troca',()=>requestSwap(s),'outline'),
      button('Desmarcar',()=>toggle(s),'quiet red'));
    acts.append(acaoCalendario(s,openMine));
    item.append(acts);
  }else{
    const edit=button('',openMine,'iconbutton');edit.setAttribute('aria-label','Gerenciar '+when(s));edit.append(icon('right'));item.append(edit);
  }
  return item;
}
function emptyMine(){
  const box=el('div','empty-mine');
  const mark=el('div','empty-mark');mark.append(icon('calendar'),icon('plus'));
  box.append(mark,el('strong','',user?'Nenhuma missa marcada':'Você está como visitante'),
    el('p','',user?'Os horários que você escolher neste mês vão aparecer aqui.':'Escolha seu nome para marcar uma missa.'));
  if(!user)box.append(button('Escolher nome',chooseName,'outline'));
  return box;
}
function requestSwap(s){
  dialog('Pedir troca');
  const role=s.funcoes[user]?' Minha função é '+s.funcoes[user]+'.':'';
  const message='Oi, pessoal! Aqui é '+user+'. Alguém pode me substituir na missa de '+when(s).toLowerCase()+'?'+role+' Por favor, me avise para combinarmos com a coordenação. Obrigado!';
  const draft=el('textarea','field draft');draft.value=(online?'[Escala 2027] ':'[Teste da escala] ')+message;
  draft.setAttribute('aria-label','Mensagem para pedir troca');
  const note=el('p','explain','Sua inscrição continua marcada. Confira a mensagem e escolha a conversa no WhatsApp. Só você confirma o envio.');
  note.setAttribute('role','status');
  const copy=button('Copiar mensagem',async()=>{
    try{
      await navigator.clipboard.writeText(draft.value);
      note.textContent='Mensagem copiada. Cole na conversa que preferir.';
    }catch{
      draft.focus();draft.select();note.textContent='Selecione e copie a mensagem acima.';
    }
  },'outline');
  const whats=button('',()=>{
    const texto=draft.value.trim();
    if(!texto){draft.focus();note.textContent='Escreva a mensagem para pedir a troca.';return;}
    try{window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener,noreferrer');}
    catch{note.textContent='Copie a mensagem e cole na conversa do WhatsApp.';}
  },'cta swap-whatsapp');
  whats.append(icon('chat'),el('span','','Abrir WhatsApp'));
  body.append(draft,note,whats,copy,button('Voltar',openMine,'quiet full'));
}
// Cada data vem do relógio da paróquia. A agenda recebe horários UTC, inclusive fora de Brasília.
function instanteMissa(key){
  const base=Date.parse(key.replace(' ','T')+':00Z');
  const local=Date.parse(A.localNow(new Date(base)).replace(' ','T')+':00Z');
  return base+(base-local);
}
function contagemMissa(key,now){
  const minutos=Math.max(0,Math.round((instanteMissa(key)-instanteMissa(now))/60000));
  if(!minutos)return 'Começa agora';
  const dias=Math.floor(minutos/1440),horas=Math.floor(minutos/60)%24,min=minutos%60;
  if(dias)return (dias===1?'Falta 1 dia':'Faltam '+dias+' dias')+(horas?' e '+horas+' h':'');
  if(horas)return (horas===1&&!min?'Falta ':'Faltam ')+horas+' h'+(min?' '+min+' min':'');
  return (min===1?'Falta ':'Faltam ')+min+' min';
}
function dadosAgenda(s){
  const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const inicio=instanteMissa(s.key);
  const titulo=(online?'':'[Teste] ')+'Missa · Escala do Altar';
  const local='Paróquia Nossa Senhora do Perpétuo Socorro';
  const descricao=(s.funcoes[user]?'Função: '+s.funcoes[user]+'. ':'')+'Confira a escala antes de sair.';
  const de=utc(inicio),ate=utc(inicio+3600000);
  const escapar=t=>t.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
  // O limite de 75 é em bytes. Nunca separar os bytes de um acento em duas linhas.
  const utf8=new TextEncoder();
  const dobrar=linha=>{
    let saida='',n=0;
    for(const ch of linha){
      const bytes=utf8.encode(ch).length;
      if(n+bytes>75){saida+='\r\n ';n=1;}
      saida+=ch;n+=bytes;
    }
    return saida;
  };
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Escala do Altar//Missas//PT-BR',
    'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+(online?'missa-':'exemplo-')+de+'@brunoserra123.github.io',
    'DTSTAMP:'+utc(Date.now()),'DTSTART:'+de,'DTEND:'+ate,'SUMMARY:'+escapar(titulo),
    'LOCATION:'+escapar(local),'DESCRIPTION:'+escapar(descricao),'END:VEVENT','END:VCALENDAR','']
    .map(dobrar).join('\r\n');
  const google='https://calendar.google.com/calendar/render?'+new URLSearchParams({
    action:'TEMPLATE',text:titulo,dates:de+'/'+ate,location:local,details:descricao,ctz:'America/Sao_Paulo'
  });
  return {ics,google};
}
function calendarioMissa(s,voltar){
  dialog('Adicionar ao calendário');
  const {ics,google}=dadosAgenda(s);
  const agenda=el('a','cta calendar-link','Google Agenda');
  agenda.href=google;agenda.target='_blank';agenda.rel='noopener noreferrer';agenda.referrerPolicy='no-referrer';
  const arquivo=button('Baixar arquivo .ics',()=>{
    const a=el('a'),url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    a.href=url;a.download='missa-'+s.key.replace(' ','-').replace(':','h')+'.ics';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  },'outline calendar-link');
  body.append(el('h3','',when(s)),el('p','muted','Horário de Brasília · Duração sugerida de 1 hora.'),
    el('p','explain','Abra o evento no Google Agenda ou importe o arquivo no calendário do celular. Se trocar ou desmarcar a missa, atualize também o evento.'),
    agenda,arquivo,button('Voltar',voltar,'quiet full'));
}
function acaoCalendario(s,voltar){
  const b=button('',()=>calendarioMissa(s,voltar),'outline add-calendar');
  b.append(icon('calendar'),el('span','','Adicionar ao calendário'));
  b.setAttribute('aria-label','Adicionar ao calendário · '+when(s));
  return b;
}
function showNext(rows,now){
  const box=$('nextService');box.replaceChildren();box.hidden=true;
  if(!user)return;
  const key=rows.filter(r=>String(r.acolitos||'').split(',').some(n=>n.trim()===user))
    .map(r=>r.data.split('/').reverse().join('-')+' '+r.horario).filter(k=>k>now&&(!online||k.startsWith('2027-'))).sort()[0];
  if(!key)return;
  const ref=key.slice(0,7);
  const s=(ref===month?slots:A.daysOfMonth(ref,grade,rows,now).flat()).find(s=>s.key===key);
  if(!s)return;
  const info=el('div','next-info'),cabecalho=el('div','next-label');
  cabecalho.append(el('span','','Sua próxima missa'),el('span','countdown',contagemMissa(s.key,now)));
  info.append(cabecalho,el('strong','',when(s)),el('small','',s.funcoes[user]||(s.modoFuncoes==='coordenacao'?'Função a definir':'Decidir na hora')));
  const manage=button('Ver detalhes',()=>{month=ref;render();openMine();},'outline');
  const acoes=el('div','next-actions');
  acoes.append(acaoCalendario(s,close),manage);
  box.append(dateTile(s),info,acoes);
  box.hidden=false;
}
function render(){
  if(shared&&!user)return;
  atalhos();
  const now=A.localNow(),current=startMonth(now),last=online&&month==='2027-12';
  const rows=db.ler();
  porDia=new Map();
  if(user&&db.limiteDiario!=null)for(const r of rows){
    if(String(r.acolitos||'').split(',').some(n=>n.trim()===user)){
      const dia=r.data.split('/').map(x=>x.padStart(2,'0')).join('/');
      porDia.set(dia,(porDia.get(dia)||0)+1);
    }
  }
  groups=A.daysOfMonth(month,grade,rows,now+':00');slots=groups.flat();mine=slots.filter(selected);
  showNext(rows,now);
  $('username').textContent=user?user.split(' ')[0]:'Visitante';
  $('profile').setAttribute('aria-label',(user||'Visitante')+(shared?'. Minha conta':'. Trocar de nome'));
  $('avatar').textContent=(user||'V').charAt(0);
  $('monthLabel').textContent=A.monthLabel(month).replace(' de ',' ');
  $('today').hidden=month===current;$('prevMonth').disabled=month<=current;$('nextMonth').disabled=last;
  $('today').textContent=online&&now<'2027-01'?'Jan.':'Hoje';
  $('hint').textContent=user?(db.limiteDiario?'Até '+db.limiteDiario+(db.limiteDiario===1?' missa':' missas')+' por dia. Para mudar o horário, use Trocar em Minhas missas.':'Toque nos horários para marcar suas missas.'):'Escolha seu nome para marcar uma missa.';
  $('demoText').textContent=shared?(online?'Escala 2027':'Teste compartilhado')+' · '+(db.coord?'Coordenação':'Participante'):db.persistente?'Prévia 2027 · Dados de exemplo':'Prévia temporária · Sem gravação';
  for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(filter===b.dataset.filter));
  const periodo=groups.filter(([s])=>filter==='all'||(filter==='weekend'?s.weekend:s.dayIndex===0));
  const livres=periodo.map(g=>g.filter(disponivelParaMim)).filter(g=>g.length);
  const total=livres.reduce((n,g)=>n+g.length,0);
  const visible=somenteVagas?livres:periodo;
  $('onlyOpen').setAttribute('aria-pressed',String(somenteVagas));
  const disponiveis=total===0?'Nenhum horário disponível':total===1?'1 horário disponível':total+' horários disponíveis';
  if($('openCount').textContent!==disponiveis)$('openCount').textContent=disponiveis;
  const days=$('days');
  const focus=document.activeElement?.dataset?.slot;
  days.replaceChildren(...visible.map(dayCard));
  if(focus)days.querySelector('[data-slot="'+focus+'"]')?.focus({preventScroll:true});
  if(!visible.length){
    const box=el('div','panel no-slots');
    box.append(el('p','',somenteVagas&&periodo.length?'Nenhum horário livre para você neste período. Confira suas inscrições em Minhas missas ou veja os outros horários.':'Não há mais missas neste mês com esse filtro.'));
    if(!last)box.append(button('Ver próximo mês',()=>jump(1),'cta'));
    if(somenteVagas&&periodo.length)box.append(button('Mostrar todos os horários',()=>{somenteVagas=false;render();},'outline'));
    else if(groups.length)box.append(button('Ver todos os dias',()=>{filter='all';somenteVagas=false;render();},'outline'));
    days.append(box);
  }
  $('countPill').hidden=!mine.length;$('countPill').textContent=$('sideCount').textContent=mine.length;
  $('myList').replaceChildren(...(mine.length?mine.slice(0,4).map(s=>choiceRow(s,false)):[emptyMine()]));
  $('manageMine').hidden=!mine.length;$('manageMine').textContent=mine.length>4?'Ver todas as missas ('+mine.length+')':'Gerenciar minhas missas';
}
function jump(n){
  const target=n?A.shift(month,n):startMonth();
  if(target<startMonth()||(online&&target>'2027-12'))return;
  month=target;render();
}
function showTeam(group){
  const s=group[0];dialog('Equipe de '+s.date.slice(0,5));
  body.append(el('p','explain',s.day+' · '+A.monthLabel(month)));
  for(const slot of group){
    const row=el('div','team-entry'), top=el('div','row');top.append(el('strong','',slot.time));
    if(!shared||db.coord)top.append(button('Funções',()=>coord('funcoes',slot.key),'quiet'));
    row.append(top);
    const modo=slot.modoFuncoes==='hora'?'Funções na hora':slot.modoFuncoes==='pessoa'?'Cada pessoa escolhe':'Funções pela coordenação';
    row.append(el('small','muted',ocupacao(slot)+' · '+modo));
    if(!slot.names.length)row.append(el('p','muted','Ninguém se marcou ainda.'));
    for(const n of slot.names)row.append(el('p',n===user?'me':'',n+(n===user?' (você)':'')+(slot.funcoes[n]?' · '+slot.funcoes[n]:'')));
    body.append(row);
  }
}
function openMine(){
  dialog('Minhas missas');
  body.append(el('p','explain',(user||'Visitante')+' · '+A.monthLabel(month)));
  if(!mine.length)body.append(emptyMine(),button('Voltar à escala',close,'cta'));
  else{
    for(const s of mine)body.append(choiceRow(s,true));
    if(mine.length>1)body.append(button('Desmarcar todas deste mês',()=>confirmAction('Desmarcar todas?', 'Remover suas '+mine.length+' marcações futuras de '+A.monthLabel(month).toLowerCase()+'?', 'Desmarcar todas',()=>change(mine,[],'Marcações removidas.')),'quiet red full'));
  }
}
function swap(s){
  dialog('Trocar horário');
  body.append(el('p','explain','Você marcou '+when(s).toLowerCase()+'. Escolha outra missa deste mês.'));
  const available=groups.map(g=>g.filter(slot=>!selected(slot)&&!lotada(slot)&&!limiteAtingido(slot,s))).filter(g=>g.length);
  if(!available.length)body.append(el('p','muted','Não há outro horário disponível neste mês.'));
  for(const group of available){
    const first=group[0], choices=el('div','swap-grid');
    for(const next of group){
      choices.append(button(next.time,()=>{
        dialog('Confirmar troca');
        body.append(el('p','explain','De '+when(s).toLowerCase()+' para '+when(next).toLowerCase()+'.'));
        const sel=next.modoFuncoes==='pessoa'?campoFuncao(next):null;
        body.append(button('Confirmar troca',()=>change([s],[next],'Horário trocado.',true,sel?{[next.key]:sel.value}:undefined),'cta'),
          button('Voltar',()=>swap(s),'outline'));
      },'outline'));
    }
    body.append(el('h3','date-title',first.day+', '+first.date.slice(0,5)),choices);
  }
}
function repeat(){
  if(!user)return chooseName();
  dialog('Marcar em outras datas');
  const map=new Map();
  for(const s of slots.filter(s=>!selected(s)&&!lotada(s)&&!limiteAtingido(s))){
    const k=s.day+' às '+s.time;
    if(!map.has(k))map.set(k,[]);
    map.get(k).push(s);
  }
  if(!map.size){body.append(el('p','explain','Não há mais horários disponíveis neste mês.'));return;}
  const sel=el('select','field');sel.id='weekday';
  const label=el('label','fieldlabel','Dia e horário');label.htmlFor=sel.id;
  const dates=el('div','dates'), ok=button('Marcar',submit,'cta');
  const keys=[...map.keys()].sort((a,b)=>Number(map.get(b)[0].weekend)-Number(map.get(a)[0].weekend)||map.get(a)[0].dayIndex-map.get(b)[0].dayIndex||a.localeCompare(b));
  for(const k of keys)sel.append(new Option(k,k));
  const checkeds=()=>[...dates.querySelectorAll('input:checked')].map(i=>map.get(sel.value)[Number(i.value)]);
  function count(){
    const n=checkeds().length;ok.disabled=n===0;ok.textContent=n===0?'Selecione uma data':n===1?'Marcar 1 missa':'Marcar '+n+' missas';
  }
  function populate(){
    dates.replaceChildren();
    map.get(sel.value).forEach((s,i)=>{
      const box=el('input'),line=el('label','checkrow');box.type='checkbox';box.checked=true;box.value=i;box.onchange=count;
      line.append(box,el('span','',s.day+', '+s.date.slice(0,5)+(s.limite?' · '+ocupacao(s):'')));dates.append(line);
    });count();
  }
  function submit(){const add=checkeds();if(add.length)change([],add,add.length===1?'Missa marcada.':add.length+' missas marcadas.');}
  sel.onchange=populate;
  body.append(el('p','explain','Confira as datas de '+A.monthLabel(month).toLowerCase()+' em que você pode servir.'),label,sel,dates,ok);populate();
}
function sair(){
  if(!shared||!user||busy)return;
  return sync('sair',()=>db.sair());
}
// O vínculo acrescenta um método de entrada ao cadastro atual. Só o titular vê os e-mails.
const titularGoogle=()=>adminOnline()&&db.googleConfirmado;
const podeMostrarQR=()=>adminOnline()&&db.podeUsarQR===true;
const meuVinculo=()=>online&&user&&!db.googleConfirmado?db.vinculoGoogle:'';
const contasGoogle=()=>titularGoogle()?db.vinculosGoogle?.()||[]:[];
let dispensadoGoogle='';
function mostrarVinculo(painel,estado,naConta=false){
  const descricao=el('div'),acoes=el('div','google-actions');
  if(estado==='disponivel'){
    descricao.append(el('strong','','Quer entrar também com o Google?'),
      el('p','','É opcional. Só o titular da escala verá seu e-mail para aprovar o pedido. Seu código continuará funcionando.'));
    acoes.append(button('Vincular Google',confirmarVinculo,'cta'));
  }else if(estado==='pendente'){
    descricao.append(el('strong','','Vínculo com Google em análise'),
      el('p','','Você já enviou o pedido. Enquanto aguarda a aprovação do titular, entre com seu código.'));
  }else if(estado==='aprovado'){
    descricao.append(el('strong','','Conta Google vinculada'),
      el('p','','Entre com o Google ou com seu código pessoal. Se quiser desvincular o Google, fale com o titular da escala.'));
  }
  if(!naConta)acoes.append(button(estado==='disponivel'?'Agora não':'Entendi',()=>{
    dispensadoGoogle=estado;painel.hidden=true;
    if(estado==='disponivel')notify('Você pode vincular o Google em Minha conta.');
  },'quiet'));
  painel.replaceChildren(descricao);
  if(acoes.childElementCount)painel.append(acoes);
}
function atualizarRotuloAcesso(rotulo,conta){
  const {base,original}=rotulo.dataset;
  const texto=conta?base+(conta.aprovado?' · Código e Google':' · Código · Google pendente'):original;
  if(rotulo.textContent!==texto)rotulo.textContent=texto;
}
function rotuloAcesso(membro,base,tag,classe=''){
  const original=base+(membro.coordenador?' · '+(membro.acessoGoogle?'Google':'Código'):'');
  const rotulo=el(tag,classe,original);
  if(titularGoogle()&&membro.ativo&&!membro.acessoGoogle){
    Object.assign(rotulo.dataset,{googleMembro:membro.nome,base,original});
    atualizarRotuloAcesso(rotulo,contasGoogle().find(c=>c.nome===membro.nome));
  }
  return rotulo;
}
function atualizarVinculos(){
  const painel=$('accountLinkCard'),fila=$('reviewGoogle');
  if(!painel||!fila)return;
  // A pessoa pode sempre iniciar o vínculo em Minha conta, mesmo antes de marcar uma missa.
  const atual=meuVinculo()||'';
  const estado=atual==='disponivel'&&!oferecerGoogle?'':atual;
  painel.hidden=!estado||estado===dispensadoGoogle||estado==='aprovado';
  if(painel.dataset.estado!==estado){
    if(estado==='aprovado'&&painel.dataset.estado==='pendente')notify('Vínculo aprovado. Você pode entrar com Google ou código.');
    painel.dataset.estado=estado;dispensadoGoogle='';
    if(painel.hidden)painel.replaceChildren();
    else mostrarVinculo(painel,estado);
  }
  fila.hidden=!titularGoogle();
  const lista=contasGoogle(),n=lista.filter(c=>!c.aprovado).length;
  if(modal.open&&titularGoogle()){
    const porNome=new Map(lista.map(c=>[c.nome,c]));
    for(const rotulo of body.querySelectorAll('[data-google-membro]'))
      atualizarRotuloAcesso(rotulo,porNome.get(rotulo.dataset.googleMembro));
  }
  fila.className=n?'has-pending':'';
  const texto=fila.hidden?'':n?n+(n===1?' pendente':' pendentes'):
    lista.length?lista.length+(lista.length===1?' vinculada':' vinculadas'):'Gerenciar';
  if($('reviewGoogleBadge').textContent!==texto)$('reviewGoogleBadge').textContent=texto;
}
function confirmarVinculo(){
  if(busy||meuVinculo()!=='disponivel')return;
  dialog('Vincular conta Google?');
  const enviar=button('Escolher conta Google',async()=>{
    if(busy||meuVinculo()!=='disponivel')return;
    travarEntrada(true);managing=true;$('closeSheet').disabled=true;
    enviar.disabled=true;aviso.className='muted';aviso.textContent='Abrindo o Google…';
    try{await db.vincularGoogle();}
    catch(err){
      if(!db.nome||err.status===401){
        managing=false;updateShared(true);$('loginStatus').textContent=err.message;
      }else{
        aviso.className='coord-error';aviso.textContent=err.message;enviar.disabled=false;
      }
    }finally{managing=false;$('closeSheet').disabled=false;travarEntrada(false);}
  },'cta');
  const aviso=el('p','muted');aviso.setAttribute('role','status');
  body.append(el('h3','participant-name',user),
    el('p','explain','Escolha sua própria conta. O titular da escala receberá seu nome e e-mail para aprovar o vínculo. Sua função e suas missas serão mantidas.'),
    el('p','delete-warning','Guarde seu código antes de continuar. Você sairá da escala nesta aba e poderá entrar com ele enquanto aguarda a aprovação.'),
    enviar,button('Cancelar',close,'outline'),aviso);
}
function listarVinculos(mensagem=''){
  if(!titularGoogle()||busy)return;
  dialog('Contas Google');
  if(mensagem){
    const aviso=el('p','google-notice',mensagem);aviso.setAttribute('role','status');body.append(aviso);
  }
  body.append(el('p','explain','Confira se cada conta pertence à pessoa indicada. A aprovação mantém o código, a função e o histórico.'));
  const lista=contasGoogle();
  for(const aprovado of [false,true]){
    const itens=lista.filter(c=>c.aprovado===aprovado);
    if(!itens.length)continue;
    body.append(el('h3','google-heading',(aprovado?'Contas vinculadas':'Aguardando aprovação')+' ('+itens.length+')'));
    for(const conta of itens){
      const linha=el('section','google-entry'),acoes=el('div','google-actions');
      linha.append(el('strong','',conta.nome),el('p','coord-email-private',conta.email));
      if(aprovado)acoes.append(button('Remover vínculo',()=>revisarVinculo(conta,'removerGoogle'),'outline red'));
      else acoes.append(button('Aprovar',()=>revisarVinculo(conta,'aprovarGoogle'),'cta'),
        button('Recusar',()=>revisarVinculo(conta,'recusarGoogle'),'outline red'));
      linha.append(acoes);body.append(linha);
    }
  }
  if(!lista.length)body.append(el('p','explain','Ainda não há pedidos ou contas vinculadas.'));
  body.append(button('Atualizar lista',async()=>{
    if(!titularGoogle()||busy)return;
    close();await sync('estado');if(!offline)listarVinculos();
  },'outline'));
}
function revisarVinculo(conta,acao){
  if(!titularGoogle()||busy)return;
  const aprovar=acao==='aprovarGoogle',remover=acao==='removerGoogle';
  const titulo=aprovar?'Aprovar vínculo':remover?'Remover vínculo':'Recusar pedido';
  const aviso=aprovar?'A pessoa poderá entrar com esta conta Google ou com o código. As permissões atuais serão mantidas.':
    remover?'As sessões abertas com esta conta Google serão encerradas. O código continuará funcionando. Para impedir as duas formas de entrada, use “Bloquear acesso” em “Cadastrar usuários”.':
    'O pedido será recusado. A pessoa continuará usando seu código e poderá enviar outro pedido.';
  dialog(titulo+'?');
  body.append(el('h3','participant-name',conta.nome),el('p','coord-email-private',conta.email),
    el('p',aprovar?'explain':'delete-warning',aviso),
    button(titulo,async()=>{
      if(!titularGoogle()||busy)return;
      if(!contasGoogle().some(c=>c.id===conta.id&&c.email===conta.email&&c.nome===conta.nome&&c.aprovado===remover))
        return listarVinculos('Este vínculo mudou. Confira a lista antes de continuar.');
      busy=managing=true;$('closeSheet').disabled=true;
      const status=el('p','explain','Atualizando o vínculo…');status.setAttribute('role','status');body.replaceChildren(status);
      try{await db.decidirVinculo(acao,conta.id);}
      catch(err){
        managing=false;
        if(!db.nome||err.status===401){
          updateShared(true);$('loginStatus').textContent=err.message;
        }else{
          body.replaceChildren(el('p','delete-warning',err.message),button('Atualizar escala',async()=>{
            close();await sync('estado');if(!offline)listarVinculos();
          },'outline'));
        }
        return;
      }finally{busy=managing=false;$('closeSheet').disabled=false;}
      offline=false;syncNote('');updateShared();
      if(!titularGoogle())return close();
      listarVinculos(aprovar?'Vínculo aprovado.':remover?'Vínculo removido. O código continua válido.':'Pedido recusado.');
    },aprovar?'cta':'cta destructive'),
    button('Cancelar',()=>listarVinculos(),'outline'));
}
function chooseName(){
  if(shared){
    dialog('Minha conta');
    if(adminOnline())$('accountAlerts').hidden=false;
    body.append(el('p','explain',user+' · '+(db.coord?'Coordenação':'Participante')));
    if(titularGoogle())body.append(button('Contas Google',()=>listarVinculos(),'outline roster-shortcut'));
    else if(meuVinculo()){
      const painel=el('section','google-prompt');
      mostrarVinculo(painel,meuVinculo(),true);body.append(painel);
    }else body.append(el('p','explain',online?'Para usar outra conta, saia da escala primeiro.':'Sua identidade é definida pelo convite. Use outro navegador para testar uma segunda pessoa.'));
    body.append(button('Sair desta conta',sair,'outline'));
    return;
  }
  dialog('Escolha seu nome');
  const search=el('input','field');search.type='search';search.placeholder='Buscar pelo nome';
  search.setAttribute('aria-label','Buscar pelo nome');search.autocomplete='off';
  const list=el('div','name-list'), clean=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function select(n){
    user=n;try{localStorage.setItem(profileKey,user);}catch{}
    close();render();notify(user?'Escala de '+user+'.':'Visualizando como visitante.');
  }
  function populate(){
    list.replaceChildren();
    for(const n of people.filter(n=>clean(n).includes(clean(search.value)))){
      const b=button(n,()=>select(n),'name-row');if(n===user)b.append(icon('check'));list.append(b);
    }
    if(!list.childElementCount)list.append(el('p','muted','Nenhum nome encontrado.'));
  }
  search.oninput=populate;populate();
  body.append(el('p','explain','Esta prévia usa nomes de exemplo.'),search,list,button('Ver como visitante',()=>select(''),'outline'));
}
function limiteDiario(){
  if(!adminOnline()||busy)return;
  dialog('Limite diário');
  const campo=el('input','field');campo.id='maximoDiario';campo.type='number';campo.step='1';campo.min='1';
  campo.max='2147483647';campo.inputMode='numeric';campo.placeholder='Sem limite';
  campo.value=db.limiteDiario==null?'':String(db.limiteDiario);
  const label=el('label','fieldlabel','Missas por pessoa no mesmo dia');label.htmlFor=campo.id;
  const ajuda=el('p','muted role-hint','Digite 1 para permitir uma missa por dia ou outro número para definir o máximo. Em branco, fica sem limite.');
  const aviso=el('p','muted role-hint');aviso.setAttribute('role','status');
  const gravar=button('Salvar limite',async()=>{
    if(!validar()||busy||!adminOnline())return;
    const valor=campo.value===''?null:Number(campo.value);
    managing=busy=campo.disabled=gravar.disabled=$('closeSheet').disabled=true;
    aviso.textContent='Salvando…';
    try{
      await db.definirLimite(valor);
      offline=false;syncNote('');updateShared();
      managing=false;close();notify(valor===null?'Sem limite diário.':'Limite diário salvo.');
    }catch(err){
      if(err.status===401||!db.nome){managing=false;updateShared(true);$('loginStatus').textContent=err.message;}
      else{aviso.textContent=err.message;aviso.className='delete-warning';}
    }finally{
      busy=managing=campo.disabled=gravar.disabled=$('closeSheet').disabled=false;
    }
  },'cta');
  function validar(){
    const ok=!campo.validity?.badInput&&(campo.value===''||(/^\d+$/.test(campo.value)&&Number(campo.value)>0&&Number(campo.value)<=2147483647));
    campo.setAttribute('aria-invalid',String(!ok));gravar.disabled=!ok;
    aviso.className=ok?'muted role-hint':'delete-warning';
    aviso.textContent=ok?'Vale para toda a escala. As inscrições já feitas serão mantidas.':'Informe um número inteiro positivo ou deixe em branco.';
    return ok;
  }
  campo.oninput=validar;
  body.append(label,campo,ajuda,aviso,gravar,button('Voltar ao painel',()=>{if(!busy)coord();},'outline'));
  validar();
}
// Apenas o painel de demonstração mantém uma chamada local, em chave separada.
const chaveDemoChamada='perpetuo-socorro:escala-mobile:demonstracao:v1:chamada';
let chamadaDemo={};
function lerChamadaDemo(){
  try{
    const dados=JSON.parse(window.localStorage.getItem(chaveDemoChamada)||'{}');
    if(dados&&typeof dados==='object')chamadaDemo=dados;
  }catch{}
  return chamadaDemo;
}
function resumoDemo(mes){
  const membros=db.nomes(),chamada=lerChamadaDemo();
  const missas=A.daysOfMonth(mes,db.grade(),db.ler(),'').flat().map(s=>({
    chave:s.key,limite:s.limite,equipe:s.names.map(nome=>({
      nome,funcao:s.funcoes[nome]||'',presente:chamada[s.key]?.[nome]??null
    }))
  }));
  if(db.temExemplos){
    // Complete somente a prévia da chamada, sem alterar a escala do aparelho.
    const passadas=missas.filter(m=>m.chave<=A.localNow());
    if(passadas.length&&!passadas.some(m=>m.equipe.length)){
      const exemplo=passadas[passadas.length-1];
      exemplo.equipe=membros.filter(n=>n!=='Bruno').slice(0,3).map(nome=>({
        nome,funcao:'',presente:chamada[exemplo.chave]?.[nome]??null
      }));
    }
  }
  return {mes,ativos:membros,pendentes:0,missas};
}
async function marcarDemo(chave,nome,presente,anterior){
  const missa=resumoDemo(chave.slice(0,7)).missas.find(m=>m.chave===chave);
  const pessoa=missa?.equipe.find(p=>p.nome===nome);
  if(!pessoa||chave>A.localNow())throw Error('Confira a equipe e o horário.');
  if(pessoa.presente!==anterior&&pessoa.presente!==presente)
    throw Object.assign(Error('A presença mudou. Atualize o painel.'),{status:409});
  chamadaDemo[chave]={...chamadaDemo[chave],[nome]:presente};
  try{window.localStorage.setItem(chaveDemoChamada,JSON.stringify(chamadaDemo));}catch{}
}
function abrirPainel(){
  if(busy||(shared&&!adminOnline()))return;
  if(!window.painelEscala)return notify('Atualize a página para abrir o painel.');
  close();
  window.painelEscala.abrir({
    mes:month,agora:()=>A.localNow(),online,
    grupo:online?linkGrupo:()=>enderecoEquipe.replace('?modo=online&acesso=equipe','?modo=demo'),
    resumo:async mes=>online?db.resumoMes(mes):resumoDemo(mes),
    presenca:online?db.presenca:marcarDemo,
    erro:err=>{
      if(err.status===401||!db.nome){updateShared(true);$('loginStatus').textContent=err.message;}
      else notify(err.message);
    },
    editar:chave=>{
      if(chave<=A.localNow())return notify('Esta missa já começou.');
      month=chave.slice(0,7);render();
      if(!slots.some(s=>s.key===chave))return notify('Atualize a escala antes de editar.');
      coord('funcoes',chave);
    },
    abrirGrupo:()=>planilhaEquipe('grupo')
  });
}
function atalhos(){
  const admin=adminOnline()||!shared;
  if($('openPanel')){$('openPanel').hidden=!admin;$('openPanel').onclick=abrirPainel;}
  window.guiaEscala?.configurar(admin,online,abrirPainel);
}
function historicoPessoa(){
  if(!adminOnline()||busy)return;
  dialog('Histórico por pessoa');
  const sel=el('select','field');sel.id='pessoaHistorico';
  const label=el('label','fieldlabel','Participante');label.htmlFor=sel.id;
  const nomes=[...new Set([db.nome,...db.nomes(),...db.membros().map(m=>m.nome)])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  sel.append(new Option('Escolha um nome',''));
  for(const nome of nomes)sel.append(new Option(nome,nome));
  const lista=el('section','history-list');lista.setAttribute('aria-live','polite');
  let consulta=0;
  sel.onchange=async()=>{
    const seq=++consulta,nome=sel.value;lista.replaceChildren();
    if(!nome||!adminOnline())return;
    lista.append(el('p','muted','Consultando…'));
    try{
      const itens=await db.historico(nome);
      if(seq!==consulta||!modal.open||!adminOnline())return;
      const titulo=itens.length===1?'1 missa na escala':itens.length+' missas na escala';
      const confirmadas=itens.filter(i=>i.presente===true).length;
      lista.replaceChildren(el('h3','',titulo),el('p','muted',confirmadas===1?'1 presença confirmada':confirmadas+' presenças confirmadas'));
      if(!itens.length)lista.append(el('p','muted','Ainda não há missas passadas para este nome.'));
      for(const item of itens){
        const [dia,hora]=item.missa.split(' '),linha=el('div','history-item');
        linha.append(el('strong','',dia.split('-').reverse().join('/')+' às '+hora));
        if(item.funcao)linha.append(el('small','muted',item.funcao));
        linha.append(el('small','muted',item.presente===true?'Presente':item.presente===false?'Faltou':'Sem chamada'));
        lista.append(linha);
      }
    }catch(err){
      if(seq!==consulta)return;
      if(err.status===401||!db.nome){updateShared(true);$('loginStatus').textContent=err.message;}
      else lista.replaceChildren(el('p','delete-warning',err.message));
    }
  };
  body.append(el('p','explain','A lista inclui inscrições passadas. Confira ou corrija a chamada em Painel → Presença.'),
    label,sel,lista,button('Voltar ao painel',()=>coord(),'outline'));
}
function demonstracao(mensagem=''){
  if(!adminOnline()||busy)return;
  dialog('Demonstração e limpeza');
  body.append(el('h3','','Apresentação do app'),el('p','explain','Use a demonstração para apresentar o app sem mostrar os dados da paróquia. Ela abre em outra aba e só usa dados deste navegador.'));
  const link=el('a','cta demo-open','Abrir demonstração');
  link.href='./?modo=demo';link.target='_blank';link.rel='noopener noreferrer';
  body.append(link);
  const demo=window.demonstracaoLocal;
  if(demo?.disponivel)body.append(button('Limpar nomes de exemplo',()=>{
    confirmAction('Limpar nomes de exemplo?','Remove os nomes fictícios, as marcações e as funções deles na demonstração deste navegador. Bruno fica na lista. Nenhum cadastro ou horário da escala online será alterado.','Limpar exemplos',()=>{
      if(!adminOnline()||busy)return;
      try{demo.limpar();demonstracao('Nomes de exemplo removidos da demonstração.');}
      catch(err){demonstracao(err.message);}
    });
  },'outline red'));
  else if(!mensagem)body.append(el('p','muted role-hint','Para apresentar novamente com nomes fictícios, abra a demonstração e vá a Mais opções → Sobre esta prévia → Restaurar exemplos.'));
  if(mensagem){const aviso=el('p','explain',mensagem);aviso.setAttribute('role','status');body.append(aviso);}
  body.append(el('h3','history-rule','Escala online'),el('p','explain','Dois dias depois da data da missa, as marcações saem da escala e ficam no histórico por pessoa. Os cadastros e códigos são mantidos.'),
    button('Histórico por pessoa',historicoPessoa,'outline'),button('Voltar ao painel',()=>coord(),'quiet full'));
}
function coord(aba='painel',inicio=''){
  if(shared&&!db.coord)return;
  if(shared&&(busy||offline))return notify('Antes de editar, atualize a escala.');
  close();
  const nome=user;
  let versao=db.versao;
  const gravar=async rows=>{
    if(busy)throw Error('Aguarde o término do envio.');
    await sync('equipe',()=>db.salvar(rows,versao,nome));
    versao=db.versao;
    return db.ler();
  };
  window.abrirCoordenacao({aba,inicio,mes:A.monthLabel(month),refMes:month,slots,nomes:people,rows:db.ler(),salvar:shared?gravar:save,avisar:notify,compartilhada:shared,online,
    limparExemplos:!shared&&db.temExemplos?()=>{
      const limpas=db.limparExemplos();
      people.splice(0,people.length,...db.nomes());
      if(user&&!people.includes(user)){
        user='Bruno';try{localStorage.setItem(profileKey,user);}catch{}
      }
      render();
      return limpas;
    }:undefined,
    abrirHistorico:adminOnline()?historicoPessoa:undefined,
    abrirLimiteDiario:adminOnline()?limiteDiario:undefined,
    abrirLimpeza:adminOnline()&&!db.coordenador?()=>demonstracao():undefined,
    gerarCodigos:online&&user&&db.coord?convites:undefined,
    mostrarLinkGrupo:online&&user&&db.coord?ancoraGrupo:undefined});
}
const tipoEquipe=tipo=>tipo==='coroinha'?'Coroinha':tipo==='acolito'?'Acólito':'Participante';
function linkGrupo(){
  if(!online||!user||!db.coord)return '';
  const chave=db.grupo?.();
  return typeof chave==='string'&&/^[a-f0-9]{32}$/.test(chave)?
    'https://brunoserra123.github.io/versao-nova-escala-de-acolitos-2027/?modo=online&acesso=grupo#'+chave:'';
}
function ancoraGrupo(){
  const link=linkGrupo();
  if(!link)return null;
  const a=el('a','group-url',link);
  a.href=link;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
function atualizarLinkGrupo(){
  const card=$('adminGroupCard');
  if(!card)return;
  const link=linkGrupo(),a=$('adminGroupLink');
  card.hidden=!(online&&user&&db.coord);
  $('adminGroupEmpty').hidden=card.hidden||!!link;
  a.hidden=$('adminGroupActions').hidden=$('adminGroupCopy').hidden=$('adminGroupWhats').hidden=!link;
  if(a.textContent!==link)a.textContent=link;
  if(!link)a.removeAttribute('href');
  else if(a.href!==link)a.href=link;
}
function abrirWhatsGrupo(link){
  if(!link||link!==linkGrupo())return false;
  const texto=['Escala de Acólitos e Coroinhas 2027','',
    'Abra o link, informe seu nome e escolha sua função. Guarde seu código pessoal e aguarde a aprovação da coordenação. Depois, entre com o seu código. Não compartilhe o código no grupo.','',link].join('\n');
  try{
    window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener,noreferrer');
    return true;
  }catch{return false;}
}
if(online&&$('adminGroupCard')){
  $('adminRequestView').onclick=$('accountRequests').onclick=()=>planilhaEquipe('pedidos');
  $('adminRequestSound').onclick=alternarSom;
  $('adminGroupManage').onclick=()=>planilhaEquipe('grupo');
  $('adminGroupCopy').onclick=async()=>{
    const link=linkGrupo();
    if(!link||link!==$('adminGroupLink').textContent)return;
    try{
      await navigator.clipboard.writeText(link);
      if(link===linkGrupo())notify('Link copiado. Cole no grupo da equipe.');
    }catch{
      if(link===linkGrupo())notify('Segure o link ou clique com o botão direito para copiá-lo.');
    }
  };
  $('adminGroupWhats').onclick=()=>{
    const link=linkGrupo();
    if(!link||link!==$('adminGroupLink').textContent)return;
    notify(abrirWhatsGrupo(link)?'Escolha o grupo e confirme o envio no WhatsApp.':'Use Copiar link e cole no grupo da equipe.');
  };
}
function planilhaEquipe(inicio){
  if(!online||!user||!db.coord||busy)return;
  descartarPlanilha();
  limparPlanilha=window.abrirPlanilhaEquipe({
    db,modal,body,dialog,button,icon,el,tipoEquipe,abrirWhatsApp,mensagemConvite,
    linkGrupo,ancoraGrupo,abrirWhatsGrupo,abrirGrupo:inicio==='grupo',abrirPedidos:inicio==='pedidos',
    excluirParticipante,autorizado:()=>online&&!!user&&db.coord,
    async operar(fn){
      if(!online||!user||!db.coord||busy)throw Error('Atualize a escala e tente novamente.');
      managing=busy=true;$('closeSheet').disabled=true;
      try{
        const resultado=await fn();
        offline=false;syncNote('');updateShared();
        return resultado;
      }catch(err){
        if(err.status===401||!db.nome){
          managing=false;updateShared(true);$('loginStatus').textContent=err.message;
        }
        throw err;
      }finally{
        managing=busy=false;$('closeSheet').disabled=false;
      }
    }
  });
}
const permissoesCoord='Pode organizar a escala, definir limites, consultar o histórico, aprovar pedidos e gerenciar códigos dos participantes.';
function formaDeAcesso(aoMudar,enviar,googleInicial=false){
  const bloco=el('div','coord-method'),opcoes=el('div','type-picker'),detalhe=el('div');
  const codigo=button('Código',()=>selecionar(false)),google=button('Google',()=>selecionar(true));
  opcoes.setAttribute('role','group');opcoes.setAttribute('aria-label','Forma de acesso do coordenador');
  opcoes.append(codigo,google);
  bloco.append(el('strong','','Como o coordenador vai entrar?'),opcoes,detalhe);
  const rotulo=el('label','fieldlabel','E-mail da conta Google'),email=el('input','field'),aviso=el('p','coord-error');
  rotulo.htmlFor=email.id='coordenadorEmail';
  email.type='email';email.autocomplete='off';email.autocapitalize='none';email.spellcheck=false;
  email.placeholder='nome@exemplo.com';email.maxLength=254;email.required=true;
  aviso.id='coordenadorEmailErro';aviso.setAttribute('role','alert');email.setAttribute('aria-describedby',aviso.id);
  email.oninput=()=>{aviso.textContent='';email.removeAttribute('aria-invalid');};
  email.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)enviar();};
  let peloGoogle;
  function selecionar(valor){
    if(peloGoogle===valor)return;
    peloGoogle=valor;
    codigo.setAttribute('aria-pressed',String(!valor));google.setAttribute('aria-pressed',String(valor));
    if(valor)detalhe.replaceChildren(rotulo,email,aviso);
    else{email.value='';email.oninput();detalhe.replaceChildren();}
    aoMudar(valor);
  }
  selecionar(googleInicial);
  return {bloco,get google(){return peloGoogle;},lerEmail(){
    const valor=email.value.trim().toLowerCase();
    if(valor.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)||email.validity?.valid===false){
      aviso.textContent='Confira o e-mail da conta Google.';
      email.setAttribute('aria-invalid','true');email.focus();return '';
    }
    return valor;
  }};
}
const avisoTrocaVinculo=' Qualquer pedido ou vínculo Google anterior será removido.';
function revisarGoogle(seletor,nome,tipo,membro){
  if(!db.googleConfirmado)return;
  const email=seletor.lerEmail();
  if(!email)return;
  const anteriores=Array.from(body.children),titulo=$('dialogTitle').textContent;
  dialog('Confirmar conta Google?');
  body.append(el('h3','participant-name',nome),el('p','coord-email-private',email),
    el('p','explain',permissoesCoord),
    el('p','delete-warning','Confira o e-mail. Só essa conta Google poderá entrar como '+nome+'.'+
      (membro?' O acesso anterior será cancelado e as sessões serão encerradas.'+avisoTrocaVinculo:'')),
    button('Confirmar acesso Google',()=>manageInvitation(membro?'delegar':'convidar',nome,tipo,true,membro?.edicao,email),'cta'),
    button('Voltar',()=>{dialog(titulo);body.append(...anteriores);$('coordenadorEmail')?.focus();},'outline'));
}
modal.addEventListener('close',()=>{
  if(!modal.open&&body.querySelector?.('#coordenadorEmail,.coord-email-private'))body.replaceChildren();
});
function abrirPrimeiroQR(){
  if(!podeMostrarQR()||mostrandoQR)return;
  if(busy||managing)return notify('Aguarde a atualização da escala.');
  if(!window.presencialEscala||!db.abrirQR)return notify('Atualize o site para usar o QR Code de primeiro acesso.');
  close();
  mostrandoQR=true;
  window.presencialEscala.abrir({db,aoFechar:()=>{
    mostrandoQR=false;
    if(!db.nome){updateShared(true);$('loginStatus').textContent='Entre novamente na escala.';return;}
    if(user&&!busy)sync('estado');
  }});
}
function iniciarPrimeiroAcesso(){
  const ticket=window.location.hash.slice(1);
  // A rede já identificou a origem do acesso. O convite não deve ficar no histórico.
  window.history.replaceState(null,'',window.location.pathname+'?modo=online');
  const voltar=()=>window.location.replace(window.location.pathname+'?modo=online');
  if(!window.presencialEscala||!db.pedirQR){
    recebendoQR=false;
    $('loginStatus').textContent='Atualize o site e leia o QR Code de primeiro acesso de novo.';
    $('access').hidden=false;
    return;
  }
  window.presencialEscala.receber({db,ticket,voltar,entrar:async codigo=>{
    if(!recebendoQR||busy||user||!/^[0-9a-f]{32}$/.test(codigo))return false;
    await sync('entrar',()=>db.entrar(codigo));
    if(!user)return false;
    recebendoQR=false;
    return true;
  }});
}
function convites(){
  if(!online||!user||!db.coord)return;
  if(busy)return notify('Aguarde a atualização da escala.');
  if(offline)return invitationError('Atualize a escala antes de gerenciar os códigos.');
  dialog(tituloGerador);
  const membros=db.membros(),novo=el('section','code-new');
  const label=el('label','fieldlabel','Nome do participante'),nome=el('input','field');
  label.htmlFor=nome.id='participantName';
  nome.autocomplete='off';nome.autocapitalize='words';nome.maxLength=60;nome.placeholder='Ex. Maria Clara';
  const tipos=el('div','type-picker');
  tipos.setAttribute('role','group');tipos.setAttribute('aria-label','Tipo de participante');
  let tipo='acolito';
  const opcoes=['acolito','coroinha'].map(valor=>{
    const opcao=button(tipoEquipe(valor),()=>{
      tipo=valor;
      for(const b of opcoes)b.setAttribute('aria-pressed',String(b===opcao));
    });
    opcao.setAttribute('aria-pressed',String(valor===tipo));return opcao;
  });
  tipos.append(...opcoes);
  const nota=el('p','muted');
  const previa=el('div','name-preview'),exemplo=el('strong');
  exemplo.id='namePreview';
  previa.append(el('span','','Ao entrar, a pessoa verá'),exemplo);
  previa.hidden=true;
  nota.id='nameNote';nota.setAttribute('role','status');nome.setAttribute('aria-describedby','nameNote namePreview');
  const {chaveNome}=window.importarEquipe;
  const lerNome=()=>nome.value.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'");
  function erroNome(valor){
    const chave=chaveNome(valor),mesmo=n=>chaveNome(n)===chave;
    if(!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(valor)||/vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(valor))
      return 'Informe um nome de 2 a 60 caracteres, começando por uma letra. Não use números nem “vaga aberta”.';
    if(db.pedidos?.().some(p=>mesmo(p.nome)))return 'Já existe um pedido com este nome. Confira a aba Pedidos na planilha.';
    if(membros.some(m=>mesmo(m.nome)))
      return 'Esse nome já está na equipe. Selecione a pessoa abaixo para gerenciar o acesso ou acrescente outro sobrenome.';
    if(people.some(mesmo))return 'Nome já cadastrado. Acrescente outro sobrenome para diferenciar.';
    return '';
  }
  nome.oninput=()=>{
    nota.textContent='';nome.removeAttribute('aria-invalid');
    const valor=lerNome();
    previa.hidden=!!erroNome(valor);
    exemplo.textContent=previa.hidden?'':saudacao(valor);
  };
  function criar(){
    const valor=lerNome();
    nota.textContent=erroNome(valor);
    if(nota.textContent){nome.setAttribute('aria-invalid','true');nome.focus();return;}
    if(coordenador.checked&&db.googleConfirmado){
      if(seletor?.google)return revisarGoogle(seletor,valor,tipo);
      const anteriores=Array.from(body.children);
      dialog('Dar acesso à coordenação?');
      body.append(el('h3','participant-name',valor),el('p','explain',permissoesCoord),
        el('p','delete-warning','Quem tiver o código terá essas permissões. Envie apenas em conversa privada. Só o titular pode nomear coordenadores ou excluir cadastros.'),
        button('Gerar código de coordenador',()=>manageInvitation('convidar',valor,tipo,true),'cta'),
        button('Cancelar',()=>{dialog(tituloGerador);body.append(...anteriores);nome.focus();},'outline'));
      return;
    }
    return manageInvitation('convidar',valor,tipo);
  }
  nome.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)criar();};
  const coordenador=el('input');coordenador.id='novoCoordenador';coordenador.type='checkbox';
  coordenador.checked=false;coordenador.autocomplete='off';
  const gerar=button('',criar,'cta invite-action');
  const legenda=el('span','','Gerar código');
  gerar.append(icon('plus'),legenda);
  let seletor;
  novo.append(label,nome,nota,tipos);
  if(db.googleConfirmado){
    const opcao=el('label','coord-grant'),texto=el('span');
    coordenador.setAttribute('aria-label','Coordenador');
    texto.append(el('strong','','Coordenador'),el('small','',permissoesCoord));
    const area=el('div');
    coordenador.onchange=()=>{
      seletor=coordenador.checked?formaDeAcesso(google=>{legenda.textContent=google?'Revisar acesso':'Gerar código';},criar):null;
      if(seletor)area.replaceChildren(seletor.bloco);
      else{area.replaceChildren();legenda.textContent='Gerar código';}
    };
    opcao.append(coordenador,texto);novo.append(opcao,area);
  }else if(!db.coordenador){
    novo.append(el('p','muted grant-note','Para nomear coordenadores, entre com a conta Google do titular.'));
  }
  novo.append(previa,gerar);
  body.append(novo);
  const titulo=el('h3','date-title team-count','Participantes');
  titulo.append(el('span','',membros.length));
  if(podeMostrarQR()){
    const atalho=button('',abrirPrimeiroQR,'pr-atalho'),rotulo=el('span');
    rotulo.append(el('strong','','QR Code · Primeiro acesso'),el('small','','Autorize o primeiro acesso de quem está ao seu lado.'));
    atalho.append(icon('qr'),rotulo,icon('right'));body.append(atalho);
  }
  if(titularGoogle())body.append(el('p','explain','Para permitir que um acólito coordenador use o QR Code, selecione o nome dele na lista de participantes e toque em “Autorizar QR Code”.'));
  body.append(button('Planilha da equipe',planilhaEquipe,'outline roster-shortcut'),
    el('p','explain',db.googleConfirmado?
      'Quem recebe um código também pode pedir para vincular o Google. Para liberar somente o Google, marque Coordenador e escolha Google.':
      'Cadastre o nome como deve aparecer na escala. O código permite entrar sem precisar de e-mail.'),titulo);
  if(!membros.length){
    body.append(el('p','muted team-empty','O primeiro cadastro aparecerá aqui.'));
    return;
  }
  const busca=el('input','field'),lupa=el('div','team-search'),lista=el('div','team-results');
  busca.id='participantSearch';busca.type='search';busca.autocomplete='off';
  busca.placeholder='Buscar participante';busca.setAttribute('aria-label','Buscar participante');
  const clean=chaveNome;
  function filtrar(){
    const termo=clean(busca.value);
    lista.replaceChildren();
    for(const membro of membros.filter(m=>clean(m.nome+' '+tipoEquipe(m.tipo)+(m.coordenador?' coordenador':'')).includes(termo))){
      const item=button('',membro.pendente?planilhaEquipe:()=>editInvitation(membro),'menu-row participant');
      const pessoa=el('span','participant-summary');
      pessoa.append(el('span','',membro.nome),rotuloAcesso(membro,tipoEquipe(membro.tipo)+
        (membro.coordenador?' · Coordenador':'')+(membro.podeUsarQR?' · QR autorizado':''),'span','participant-type'));
      item.append(pessoa,el('small',membro.pendente?'access-pending':membro.ativo?'access-active':'access-blocked',membro.pendente?'Pendente':membro.ativo?'Ativo':'Bloqueado'),icon('right'));
      lista.append(item);
    }
    if(!lista.childElementCount)lista.append(el('p','muted team-empty','Nenhum participante encontrado.'));
  }
  busca.oninput=filtrar;filtrar();
  lupa.append(icon('search'),busca);
  body.append(lupa,lista);
}
// A confirmação do Gmail autoriza um pedido. Só a aba original pode concluí-lo.
function abrirValidacaoEmail(){
  const confirmar=$('login'),status=$('loginStatus');
  $('accessTitle').textContent='Confirme seu e-mail';
  $('accessText').textContent='Confirme apenas se você pediu a exclusão de um participante na Escala do Altar. Você ainda precisará finalizar na aba da coordenação.';
  $('inviteLabel').hidden=$('invite').hidden=$('googleLogin').hidden=$('accessGoogle').hidden=true;
  $('examplesLink').hidden=true;
  if($('groupGoogleHelp'))$('groupGoogleHelp').hidden=true;
  $('invite').onkeydown=null;
  confirmar.textContent='Confirmar meu e-mail';
  confirmar.onclick=async()=>{
    if(busy||confirmar.disabled)return;
    travarEntrada(true);
    status.textContent='Conferindo o link…';
    let ok=false;
    try{
      const nome=await db.validarEmail();
      ok=true;
      $('accessTitle').textContent='E-mail confirmado';
      $('accessText').textContent='Pedido para excluir '+nome+'. Nenhum cadastro foi apagado.';
      status.textContent='Volte à aba em que pediu o link e toque em “Já confirmei o e-mail”. Se não reconhece o pedido, cancele-o na escala.';
      confirmar.hidden=true;
    }catch(err){
      status.textContent=err.message;
    }finally{
      travarEntrada(false);confirmar.disabled=ok;
    }
  };
}
function excluirParticipante(m,voltar){
  if(!online||!user||!db.coord||!db.googleConfirmado||busy)return;
  const {nome,edicao}=m;
  let pedido='',aberta=true;
  dialog('Excluir participante?');
  const permite=()=>aberta&&modal.open&&db.googleConfirmado&&!busy;
  const aviso=el('p','delete-status');aviso.setAttribute('role','status');
  const titulo=el('h3','participant-name',nome);
  const texto=el('p','explain','Enviaremos um link ao Gmail da coordenação. Mantenha esta aba aberta e confirme em até 10 minutos. Um novo link substitui o anterior.');
  const efeito=el('p','delete-warning','A exclusão apaga o cadastro, o código e as inscrições nas missas. Também encerra as sessões da pessoa. Não há como desfazer.');
  const proximo=button('Enviar link por e-mail',iniciar,'cta');
  const cancelar=button('Cancelar',cancelarPedido,'outline');
  body.append(titulo,texto,efeito,aviso,proximo,cancelar);
  function desligar(){
    aberta=false;aoFecharExclusao=null;
  }
  aoFecharExclusao=()=>{
    desligar();
    if(pedido&&db.googleConfirmado)db.cancelarExclusao(pedido).catch(()=>{});
  };
  async function executar(fn,sucesso){
    if(!permite())return;
    busy=managing=proximo.disabled=cancelar.disabled=$('closeSheet').disabled=true;
    aviso.textContent='Aguarde…';
    try{
      const resultado=await fn();
      if(!aberta||!modal.open||!db.googleConfirmado)return;
      aviso.textContent='';
      busy=managing=false;
      sucesso(resultado);
    }catch(err){
      if(err.status===401||!db.nome){
        desligar();managing=false;updateShared(true);$('loginStatus').textContent=err.message;
      }else{
        aviso.textContent=err.message;
        if(err.status===409||err.status===403){
          pedido='';proximo.hidden=true;cancelar.textContent='Voltar';
        }
      }
    }finally{
      busy=managing=proximo.disabled=cancelar.disabled=$('closeSheet').disabled=false;
    }
  }
  function iniciar(){
    if(pedido)return;
    return executar(()=>db.solicitarExclusao(nome,edicao),id=>{
      pedido=id;
      $('dialogTitle').textContent='Confira seu Gmail';
      texto.textContent='Abra o link enviado pelo Supabase e toque em “Confirmar meu e-mail”. Volte a esta aba para continuar. O pedido expira em 10 minutos.';
      proximo.textContent='Já confirmei o e-mail';proximo.onclick=conferir;
    });
  }
  function conferir(){
    if(!pedido)return;
    return executar(()=>db.consultarExclusao(pedido),res=>{
      if(res.nome!==nome)throw Error('O participante mudou. Cancele e atualize a planilha.');
      if(!res.pronto){aviso.textContent='A confirmação ainda não chegou. Confira também a pasta de spam.';return;}
      $('dialogTitle').textContent='Confirmar exclusão';
      texto.textContent='E-mail confirmado. Quer excluir '+nome+' definitivamente?';
      if(Number.isInteger(res.inscricoes))texto.textContent+=' Inscrições nas missas — '+res.inscricoes+'.';
      proximo.textContent='Excluir definitivamente';proximo.className='cta destructive';
      proximo.onclick=()=>executar(()=>db.excluirParticipante(pedido,nome),()=>{
        desligar();pedido='';descartarPlanilha();updateShared();
        dialog('Participante excluído');
        body.append(el('p','explain',nome+' foi removido da equipe.'),button('Voltar à equipe',convites,'cta'));
      });
      cancelar.focus();
    });
  }
  function cancelarPedido(){
    if(!permite())return;
    const sair=()=>{desligar();pedido='';voltar();};
    if(!pedido){sair();return;}
    return executar(()=>db.cancelarExclusao(pedido),sair);
  }
}
function escolherAcesso(membro){
  if(!db.googleConfirmado)return;
  const {nome,tipo,edicao,coordenador,acessoGoogle}=membro;
  dialog(coordenador?'Alterar acesso':'Tornar coordenador?');
  const aviso=el('p','delete-warning'),confirmar=button('',salvar,'cta');
  const seletor=formaDeAcesso(google=>{
    const manterCodigo=coordenador&&!acessoGoogle&&!google;
    confirmar.disabled=manterCodigo;
    confirmar.textContent=google?'Revisar acesso':'Confirmar e gerar código';
    aviso.textContent=manterCodigo?'Este coordenador já usa código. Para renovar, volte e toque em Gerar novo.':
      google?(acessoGoogle?'Digite o novo e-mail. A conta anterior perderá o acesso.':'O código atual será cancelado. A pessoa entrará somente com o Google.'):
      (acessoGoogle?'A conta Google perderá o acesso. ':'O código antigo será cancelado. ')+
      'As sessões serão encerradas. Envie o novo código em conversa privada.'+avisoTrocaVinculo;
    if(membro.podeUsarQR&&!manterCodigo)aviso.textContent+=' Será preciso autorizar o QR Code novamente.';
  },salvar,!!acessoGoogle);
  function salvar(){
    if(seletor.google)return revisarGoogle(seletor,nome,tipo,membro);
    if(!coordenador||acessoGoogle)return manageInvitation('delegar',nome,tipo,true,edicao);
  }
  body.append(el('h3','participant-name',nome),el('p','explain',permissoesCoord),seletor.bloco,aviso,confirmar,
    button('Cancelar',()=>editInvitation(membro),'outline'));
}
function confirmarPermissaoQR(membro){
  if(!titularGoogle()||busy||!membro.ativo||membro.pendente||membro.tipo!=='acolito'||!membro.coordenador)return;
  const permitir=!membro.podeUsarQR;
  dialog(permitir?'Autorizar QR Code?':'Retirar autorização do QR Code?');
  body.append(el('h3','participant-name',membro.nome),el('p','explain',permitir?
    'Este acólito poderá mostrar o QR Code e liberar o primeiro acesso de acólitos e coroinhas após conferir os quatro dígitos pessoalmente. Só você pode conceder essa permissão.':
    'O QR Code que ainda aguarda aprovação será cancelado. A pessoa continuará na coordenação e os acessos já concedidos serão mantidos.'),
    button(permitir?'Confirmar autorização':'Confirmar retirada',async()=>{
      if(busy||!titularGoogle())return;
      busy=managing=true;$('closeSheet').disabled=true;
      dialog('Permissão do QR Code');
      const status=el('p','explain','Salvando permissão…');status.setAttribute('role','status');body.append(status);
      try{
        await db.permissaoQR(membro.nome,membro.edicao,permitir);
        const novo=db.membros().find(m=>m.nome===membro.nome);
        if(!novo||novo.podeUsarQR!==permitir)throw Error('Atualize a escala para conferir a permissão.');
        offline=false;syncNote('');updateShared();
        editInvitation(novo,permitir?'QR Code autorizado para o primeiro acesso.':'Permissão de QR Code retirada.');
      }catch(err){
        if(err.status===401||!db.nome){
          managing=false;updateShared(true);$('loginStatus').textContent=err.message;
        }else invitationError(err.message);
      }finally{
        busy=managing=false;$('closeSheet').disabled=false;
      }
    },permitir?'cta':'cta destructive'),
    button('Cancelar',()=>editInvitation(membro),'outline'));
}
function editInvitation(membro,mensagem=''){
  const {nome,ativo,tipo,edicao}=membro;
  dialog('Acesso à escala');
  body.append(el('h3','participant-name',nome),el('p','explain',tipoEquipe(tipo)+(membro.coordenador?' · Coordenador':'')+(ativo?' · Acesso ativo.':' · Acesso bloqueado.')));
  if(mensagem){
    const aviso=el('p','explain',mensagem);
    aviso.setAttribute('role','alert');body.append(aviso);
  }
  function renovar(){
    dialog(ativo?'Renovar código?':'Reativar acesso?');
    body.append(el('p','explain participant-name',ativo?
      'O código anterior de '+nome+' deixará de funcionar e as sessões abertas serão encerradas. O vínculo Google já aprovado será mantido. Um pedido pendente será cancelado.'+(membro.podeUsarQR?' Será preciso autorizar o QR Code novamente.':''):
      nome+' poderá voltar a acessar a escala com o novo código.'),
      button('Gerar novo código',()=>manageInvitation('renovar',nome),'cta'),
      button('Cancelar',()=>editInvitation(membro),'outline'));
  }
  async function consultar(){
    if(!online||!user||!db.coord||busy)return;
    busy=managing=true;$('closeSheet').disabled=true;
    dialog('Código de acesso');
    const aviso=el('p','explain','Consultando o código de '+nome+'…');
    aviso.setAttribute('role','status');body.append(aviso);
    try{
      const codigo=await db.verCodigo(nome,edicao);
      if(user&&db.coord&&modal.open)showPersonalCode(nome,codigo);
    }catch(err){
      if(err.status===401||!db.nome){
        managing=false;$('invite').value='';updateShared(true);$('loginStatus').textContent=err.message;
      }else if(modal.open&&user&&db.coord){
        editInvitation(membro,err.message);
      }
    }finally{
      busy=managing=false;$('closeSheet').disabled=false;
    }
  }
  if(ativo&&db.googleConfirmado){
    const conceder=!membro.coordenador;
    if(!conceder&&tipo==='acolito'&&!membro.pendente){
      const qr=el('section','coord-access');
      qr.append(el('strong','','Primeiro acesso por QR Code'),
        el('p','muted',membro.podeUsarQR?'Autorizado a mostrar o QR Code e liberar o primeiro acesso.':
          'Este acólito precisa da sua autorização para mostrar o QR Code e liberar o primeiro acesso.'),
        button(membro.podeUsarQR?'Retirar autorização do QR Code':'Autorizar QR Code',()=>confirmarPermissaoQR(membro),membro.podeUsarQR?'outline red':'cta'));
      body.append(qr);
    }
    const acesso=el('section','coord-access');
    acesso.append(rotuloAcesso(membro,conceder?'Acesso de participante':'Acesso de coordenador','strong'),
      el('p','muted',conceder?'Escolha Google ou código ao conceder acesso à coordenação.':permissoesCoord),
      button(conceder?'Tornar coordenador':'Alterar acesso',()=>escolherAcesso(membro),'outline'));
    if(!membro.acessoGoogle&&contasGoogle().some(c=>c.nome===nome))
      acesso.append(button('Contas Google',()=>listarVinculos(),'outline'));
    if(!conceder)acesso.append(button('Retirar coordenação',()=>{
        dialog('Retirar coordenação?');
        body.append(el('h3','participant-name',nome),
          el('p','explain',membro.acessoGoogle?
            'O acesso pelo Google será removido. Você receberá um código para a pessoa entrar como participante.':
            'A pessoa poderá continuar na escala como participante, com o mesmo código.'+avisoTrocaVinculo),
          el('p','delete-warning','As sessões abertas serão encerradas. As inscrições e o histórico serão mantidos.'),
          button('Retirar permissão',()=>manageInvitation('delegar',nome,tipo,false,edicao),'cta'),
          button('Cancelar',()=>editInvitation(membro),'outline'));
      },'outline red'));
    body.append(acesso);
  }
  if(ativo){
    if(!membro.acessoGoogle){
      const acoes=el('div','roster-code-buttons');
      acoes.append(button('Ver código',consultar,'outline'),button('Gerar novo',renovar,'outline'));
      body.append(acoes);
    }
    body.append(button('Bloquear acesso',()=>confirmAction('Bloquear acesso?',
      nome+' perderá o acesso à escala por código e pelo Google.'+(membro.coordenador?' A permissão de coordenador será retirada.':'')+' As inscrições anteriores ficarão preservadas.',
      'Bloquear',()=>manageInvitation('bloquear',nome)),'outline red'));
  }else body.append(button('Reativar com novo código',renovar,'cta'));
  if(db.googleConfirmado)body.append(button('Excluir participante',()=>excluirParticipante(membro,()=>editInvitation(membro)),'outline red delete-member'));
  else if(!db.coordenador)body.append(el('p','muted delete-note','Para excluir um participante, saia e entre com a conta Google da coordenação.'));
  body.append(button('Voltar à equipe',convites,'quiet full'));
}
function invitationError(message){
  dialog(tituloGerador);
  body.append(el('p','explain',message),button('Atualizar escala',async()=>{
    close();await sync('estado');if(user&&db.coord&&!offline)convites();
  },'cta'));
}
async function manageInvitation(acao,nome,tipo,coordenador=false,edicao,emailGoogle){
  if((acao==='delegar'||coordenador)&&!db.googleConfirmado)return;
  if(!online||!user||!db.coord||busy)return;
  busy=managing=true;
  dialog(tituloGerador);
  $('closeSheet').disabled=true;
  const status=el('p','explain','Atualizando o acesso…');status.setAttribute('role','status');body.append(status);
  let codigo;
  try{
    const preservar=acao==='delegar'&&!coordenador&&!db.membros().some(m=>m.nome===nome&&m.acessoGoogle);
    codigo=await db.gerir(acao,nome,tipo,coordenador,edicao,emailGoogle);
    if(!emailGoogle&&acao!=='bloquear'&&!preservar&&!codigo)throw Error('Não foi possível obter o novo código.');
  }catch(err){
    managing=false;
    if(err.status===401||!db.nome){
      $('invite').value='';updateShared(true);$('loginStatus').textContent=err.message;
    }else{
      offline=true;
      const message=err.status===409?'A equipe mudou. '+err.message:err.message;
      syncNote(message,true);invitationError(message);
    }
    return;
  }finally{
    busy=managing=false;$('closeSheet').disabled=false;
  }
  offline=false;syncNote('');updateShared();
  if(!user||!db.coord){close();return;}
  if(emailGoogle){
    dialog('Acesso Google liberado');
    const link=enderecoEquipe.split('&')[0],ancora=el('a','group-url',link);
    ancora.href=link;ancora.target='_blank';ancora.rel='noopener noreferrer';
    const aviso=el('p','muted');aviso.setAttribute('role','status');
    body.append(el('h3','participant-name',nome),
      el('p','explain','Envie este link. A pessoa deve tocar em Entrar com Google e escolher a conta autorizada. Esse acesso dispensa código.'),
      ancora,button('Copiar link',async()=>{
        try{await navigator.clipboard.writeText(link);aviso.textContent='Link copiado.';}
        catch{aviso.textContent='Toque e segure o link para copiá-lo.';}
      },'cta invite-action'),aviso,button('Voltar à equipe',convites,'quiet full'));
    return;
  }
  if(acao==='delegar'&&!coordenador&&!codigo){
    dialog('Permissão retirada');
    body.append(el('p','explain participant-name',nome+' pode entrar de novo como participante usando o mesmo código.'),
      button('Voltar à equipe',convites,'cta'));
    return;
  }
  if(acao==='bloquear'){
    dialog('Acesso bloqueado');
    body.append(el('p','explain participant-name',nome+' não pode mais entrar. O histórico foi preservado.'),
      button('Voltar à equipe',convites,'cta'));
    return;
  }
  showPersonalCode(nome,codigo);
}
function showPersonalCode(nome,codigo,primeiro=false){
  const delegado=!primeiro&&db.membros().some(m=>m.nome===nome&&m.coordenador);
  dialog(primeiro?'Guarde seu código de coordenação':delegado?'Código de coordenador':'Código pessoal');
  const campo=el('input','field');
  personalCode=campo;campo.value=codigo;campo.readOnly=true;campo.autocomplete='off';campo.spellcheck=false;
  campo.setAttribute('aria-label','Código pessoal de '+nome);
  const status=el('p','muted',primeiro?'Guarde o código antes de fechar. Ele aparece apenas uma vez.':
    'Escolha uma conversa particular. O endereço do WhatsApp com o código pode ficar no histórico do navegador.');
  status.setAttribute('role','status');
  const telefone=primeiro?'':db.membros().find(m=>m.nome===nome)?.telefone||'';
  function enviarWhatsApp(){
    if(primeiro||!online||!user||!db.coord||!modal.open||personalCode!==campo||!campo.value)return;
    // Monte o endereço apenas ao tocar. A URL da escala permanece sem credenciais.
    status.textContent=abrirWhatsApp(campo.value,telefone)?
      'Confira a conversa antes de enviar. Se o WhatsApp não abrir, use “Copiar link e código”.':
      'O WhatsApp não abriu. Use “Copiar link e código” e cole na conversa particular.';
  }
  async function copiarAcesso(comLink){
    if(personalCode!==campo)return;
    try{
      const texto=comLink?mensagemConvite(campo.value):campo.value;
      await navigator.clipboard.writeText(texto);
      if(personalCode!==campo)return;
      status.textContent=primeiro?'Código copiado. Guarde-o em um local seguro.':comLink?
        'Link e código copiados. Cole na conversa particular da pessoa.':'Código copiado. Compartilhe somente com o participante.';
    }catch{
      if(personalCode!==campo)return;
      campo.focus();campo.select();status.textContent='Use a opção Copiar do seu aparelho.';
    }
  }
  const copiar=button('Copiar código',()=>copiarAcesso(false),primeiro?'cta invite-action':'outline');
  body.append(el('p','explain participant-name',primeiro?
    'A ativação foi concluída. Nas próximas vezes, entre com este novo código. Ele dá acesso à coordenação. Não o compartilhe.':
    'Este código é exclusivo de '+nome+'.'+(delegado?' Dá acesso à coordenação. Compartilhe apenas em conversa privada.':'')+(telefone?' WhatsApp +'+telefone:'')),
    campo,status);
  if(primeiro){
    body.append(copiar,button('Já guardei o código',close,'outline'));
    return;
  }
  const enviar=button('',enviarWhatsApp,'cta invite-action share-whatsapp');
  enviar.append(icon('chat'),el('span','','Enviar pelo WhatsApp'));
  const alternativas=el('div','invite-copy');
  alternativas.append(button('Copiar link e código',()=>copiarAcesso(true),'outline'),copiar);
  body.append(enviar,alternativas,button('Voltar à equipe',convites,'quiet full'));
}
function about(){
  if(shared){
    dialog(online?'Escala 2027':'Teste compartilhado');
    body.append(el('p','explain',online?'As marcações de 2027 são compartilhadas com a equipe. A planilha da paróquia continua separada.':'As inscrições são confirmadas pelo servidor de teste do Dell. A planilha da paróquia permanece separada.'),
      button('Atualizar escala',()=>{close();return sync('estado');},'cta'));
    return;
  }
  dialog('Prévia local');
  body.append(el('p','explain','Os horários e os nomes são exemplos. Nada aqui altera a planilha ou o site da paróquia.'),
    el('p','explain',db.persistente?'As suas escolhas ficam somente neste navegador e neste dispositivo.':'O navegador bloqueou o armazenamento. Ao recarregar, as escolhas serão perdidas.'),
    button('Restaurar exemplos',()=>confirmAction('Restaurar exemplos?','Isso apagará as marcações e funções de teste deste navegador.','Restaurar',()=>{
      db.reset();people=db.nomes();user='Bruno';try{localStorage.removeItem(profileKey);}catch{}filter='weekend';jump(0);close();notify('Exemplos restaurados.');
    }),'outline'));
}
function install(){
  if(installEvent){installEvent.prompt();installEvent=null;close();return;}
  dialog('Usar no celular');
  body.append(el('p','explain','Instale esta prévia pelo navegador do celular. Suas marcações de teste ficam só neste aparelho.'),
    el('h3','','Android'),el('p','explain','No Chrome, toque no menu de três pontos e escolha Instalar e criar atalho. Depois toque em Instalar.'),
    el('h3','','iPhone'),el('p','explain','No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Ative Abrir como App da Web e toque em Adicionar.'));
}
function more(){
  dialog('Mais opções');
  const actions=[['people',shared?'Minha conta':'Trocar de nome',chooseName],['repeat','Marcar em outras datas',repeat]];
  if(!shared||db.coord)actions.push(['settings','Coordenação',()=>coord()],['calendar','Relatório do mês',()=>coord('relatorio')]);
  if(online&&user&&db.coord)actions.push(['table','Planilha da equipe',planilhaEquipe],['people',tituloGerador,convites]);
  if(podeMostrarQR())actions.push(['qr','QR Code · Primeiro acesso',abrirPrimeiroQR]);
  if(adminOnline()||!shared)actions.push(['table','Painel da coordenação',abrirPainel]);
  if(window.guiaEscala)actions.push(['info','Como usar',()=>{close();$('openGuide').click();}]);
  if(titularGoogle())actions.push(['link','Contas Google',()=>listarVinculos()]);
  if(online)actions.push(['repeat','Atualizar escala',()=>{close();return sync('estado',null,'Escala atualizada.');}]);
  if(!shared)actions.push(['download','Usar no celular',install]);
  actions.push(['info',online?'Sobre a Escala 2027':'Sobre esta prévia',about]);
  for(const [ico,title,run] of actions){
    const item=button('',run,'menu-row');
    item.append(icon(ico),el('span','',title),icon('right'));body.append(item);
  }
}
$('prevMonth').onclick=()=>jump(-1);$('nextMonth').onclick=()=>jump(1);$('today').onclick=()=>jump(0);
$('repeat').onclick=$('quickRepeat').onclick=repeat;
$('manageMine').onclick=$('showMine').onclick=openMine;
$('profile').onclick=chooseName;$('more').onclick=more;
$('showCalendar').onclick=()=>$('calendario').scrollIntoView({block:'start'});
$('openRoles').onclick=()=>coord('funcoes');
$('openRoster').onclick=planilhaEquipe;
$('goCoord').onclick=()=>coord();$('demo').onclick=about;
if($('generateCodes'))$('generateCodes').onclick=convites;
if($('abrirPresencial'))$('abrirPresencial').onclick=abrirPrimeiroQR;
if($('reviewGoogle'))$('reviewGoogle').onclick=()=>listarVinculos();
$('onlyOpen').onclick=()=>{somenteVagas=!somenteVagas;render();};
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
let consultaEscala=null;
function atualizarFundo(){
  if(busy||!user)return;
  if(!consultaEscala)consultaEscala=consultarEscala().finally(()=>{consultaEscala=null;});
  return consultaEscala;
}
async function consultarEscala(){
  try{
    if(!await db.atualizarFundo()||busy||!user)return;
    offline=false;syncNote('');updateShared();
    return true;
  }catch(err){
    if(busy||!user)return;
    if(!db.nome||err.status===401){
      updateShared(true);$('loginStatus').textContent=err.message;
    }else if(!document.hidden&&!document.querySelector('dialog[open]')){
      offline=true;
      syncNote(err.incerto?'Mostrando a última escala recebida. Vamos tentar atualizar de novo.':err.message,true);
    }
  }
}
function refresh(){
  if(document.hidden||mostrandoQR||recebendoQR)return;
  if(modal.open||document.querySelector('dialog[open]')){
    if(adminOnline())return conferirPedidos();
    return;
  }
  if(online)return atualizarFundo();
  if(shared){if(user&&!busy)sync('estado');return;}
  people=db.nomes();
  if(user&&!people.includes(user))user='Bruno';
  if(month<A.localNow().slice(0,7))jump(0);else render();
}
document.addEventListener('visibilitychange',refresh);
if(online){
  window.addEventListener('online',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
}
setInterval(refresh,shared?15000:60000);
if(shared){
  if(online)window.presencialEscala?.prepararAjuda?.();
  updateShared();
  if(acessoGrupo)prepararPedido();
  $('login').onclick=login;
  $('logout').onclick=sair;
  $('invite').onkeydown=e=>{if(e.key==='Enter'&&!busy)login();};
  if(online&&!acessoGrupo&&!viaPresencial)$('googleLogin').onclick=entrarGoogle;
  if(viaPresencial)iniciarPrimeiroAcesso();
  else if(online&&db.retornoEmail)abrirValidacaoEmail();
  else if(online&&db.retornoGoogle)sync('google',()=>db.concluirGoogle());
  else sync('estado');
}else{
  $('appBody').hidden=$('tabs').hidden=$('endbar').hidden=false;
  window.addEventListener('storage',refresh);
  render();
}
// A navegação online usa a rede. Só a prévia pública tem cópia offline.
if((online||!shared)&&!window.ESCALA_PORTATIL&&typeof navigator!=='undefined'&&'serviceWorker' in navigator&&
   typeof location!=='undefined'&&location.protocol==='https:'){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .catch(()=>{if(!shared)syncNote('Não foi possível preparar o acesso offline. A prévia continua disponível com internet.');});
}
// Esta verificação é independente da sincronização das missas e não envia dados da conta.
function iniciarVersoes(){
  const atual=$('appVersion')?.textContent.trim(),botao=$('appUpdate'),janela=$('updateDialog');
  const formato=/^(\d{4})\.(0|[1-9]\d{0,5})$/;
  const numero=v=>{const m=typeof v==='string'&&formato.exec(v);return m?Number(m[1])*1000000+Number(m[2]):-1;};
  if(numero(atual)<0||!botao||!janela||window.ESCALA_PORTATIL||
     window.location?.origin!=='https://brunoserra123.github.io')return;
  const endereco=new URL(window.location.href);
  if(endereco.searchParams.get('versao')===atual){
    endereco.searchParams.delete('versao');
    endereco.searchParams.delete('atualizar');
    window.history.replaceState(null,'',endereco.pathname+endereco.search+endereco.hash);
  }
  const depois=$('updateLater'),agora=$('updateNow'),erro=$('updateError'),aviso=$('updateWarning');
  let disponivel='',adiada='',consultando=false,pedidoManual=false,aplicando=false;
  botao.hidden=false;
  const ocupado=()=>busy||managing||$('presencialEntrada')?.hidden===false||$('joinSend').disabled||document.querySelector('dialog[open]');
  const preenchendo=()=>!$('access').hidden&&($('invite').value||$('joinName').value||$('joinCode').value||
    document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'));
  async function buscar(arquivo,formato){
    const ctrl=new AbortController(),limite=setTimeout(()=>ctrl.abort(),10000);
    try{
      const res=await fetch(arquivo,{cache:'no-store',mode:'same-origin',credentials:'omit',
        referrerPolicy:'no-referrer',redirect:'error',signal:ctrl.signal});
      if(!res.ok)throw Error('Versão indisponível');
      return await res[formato]();
    }finally{clearTimeout(limite);}
  }
  function oferecer(manual=false){
    if(!disponivel||document.hidden||janela.open)return;
    if(!manual&&(adiada===disponivel||preenchendo()||db.retornoEmail))return;
    if(ocupado()){
      if(busy&&!managing)oferecerAoTerminar=()=>{oferecerAoTerminar=null;oferecer();};
      if(manual)notify('Termine a operação em andamento e toque em Atualizar.');
      return;
    }
    $('updateText').textContent='Você está na versão '+atual+'. Quer usar a versão '+disponivel+' agora?';
    aviso.textContent=online&&user?'Você precisará entrar novamente. Tenha seu código pessoal ou sua conta Google à mão.':
      $('joinCode').value?'Guarde seu código antes de atualizar. Ele sairá desta tela.':
      preenchendo()?'Os dados digitados nesta tela serão apagados.':'';
    aviso.hidden=!aviso.textContent;
    erro.hidden=true;erro.textContent='';
    agora.textContent='Atualizar agora';
    janela.showModal();
  }
  function indicar(versao){
    disponivel=versao;
    botao.toggleAttribute('data-new',!!versao);
    botao.title=versao?'Versão '+versao+' disponível':'Verificar se há uma versão nova';
    botao.setAttribute('aria-label',versao?'Atualizar para a versão '+versao:'Atualizar');
  }
  async function verificar(manual=false){
    if(document.hidden||janela.open||aplicando)return;
    if(manual){
      pedidoManual=true;
      botao.setAttribute('aria-busy','true');
      botao.disabled=true;
    }
    if(consultando)return;
    consultando=true;
    try{
      const dados=await buscar('./versao.json?t='+Date.now(),'json');
      if(numero(dados?.versao)<0)throw Error('Versão inválida');
      if(numero(dados.versao)>numero(atual)){
        indicar(dados.versao);
        oferecer(pedidoManual);
      }else if(dados.versao===atual){
        indicar('');
        if(pedidoManual){
          if(!online||!user)notify('Você já está na versão '+atual+'.');
          else if(ocupado())notify('Termine a operação em andamento e toque em Atualizar.');
          else if(await atualizarFundo())notify('Escala atualizada · Versão '+atual);
        }
      }else if(pedidoManual)notify('A nova versão ainda está sendo publicada. Tente novamente em instantes.');
    }catch{
      if(pedidoManual)notify('Não foi possível verificar a versão. Confira a conexão e tente novamente.');
    }finally{
      botao.disabled=false;botao.removeAttribute('aria-busy');
      consultando=pedidoManual=false;
    }
  }
  botao.onclick=()=>verificar(true);
  depois.onclick=()=>{if(!aplicando){adiada=disponivel;janela.close();}};
  janela.addEventListener('cancel',e=>{if(aplicando)e.preventDefault();else adiada=disponivel;});
  agora.onclick=async()=>{
    if(!janela.open||aplicando||!disponivel)return;
    aplicando=agora.disabled=depois.disabled=true;
    agora.textContent='Atualizando…';erro.hidden=true;
    try{
      // Confirme a publicação antes de descartar uma sessão que existe apenas nesta aba.
      const marca=String(Date.now());
      const html=await buscar('./index.html?versao='+disponivel+'&atualizar='+marca,'text');
      if(!html.includes('<span id="appVersion">'+disponivel+'</span>'))throw Error('Publicação incompleta');
      const destino=new URL(window.location.href);
      destino.searchParams.set('versao',disponivel);
      destino.searchParams.set('atualizar',marca);
      window.location.replace(destino.href);
    }catch{
      erro.textContent='Não foi possível abrir a nova versão. Confira a conexão ou tente de novo em instantes.';
      erro.hidden=false;
      aplicando=agora.disabled=depois.disabled=false;
      agora.textContent='Tentar novamente';
    }
  };
  const conferir=()=>{if(!document.hidden)verificar();};
  document.addEventListener('visibilitychange',conferir);
  window.addEventListener('online',conferir);
  window.addEventListener('pageshow',e=>{if(e.persisted)conferir();});
  document.addEventListener('close',()=>oferecer(),true);
  setInterval(conferir,60000);
  conferir();
}
iniciarVersoes();
})();
