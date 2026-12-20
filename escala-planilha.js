// Versão local da escala da Paróquia Nossa Senhora do Perpétuo Socorro.
(() => {
'use strict';
const $=id=>document.getElementById(id);
if(typeof window.ESCALA_SERVIDOR!=='boolean'){
  $('appBody').hidden=$('endbar').hidden=$('tabs').hidden=true;
  $('access').hidden=false;$('login').disabled=true;
  $('loginStatus').textContent='Não foi possível carregar a configuração da escala. Reabra o aplicativo.';
  return;
}
const shared=window.ESCALA_SERVIDOR,A=window.agenda, db=shared?window.escalaRede:window.escalaLocal;
let people=db.nomes(), grade=db.grade(),busy=false,offline=false;
const profileKey='perpetuo-socorro:escala-mobile:demonstracao:v1:nome';
let month=A.localNow().slice(0,7), filter='weekend', user='Bruno', groups=[],slots=[],mine=[],timer,installEvent;
if(shared)user='';
else try { const saved=localStorage.getItem(profileKey);if(saved===''||people.includes(saved)) user=saved; } catch {}
const icons={
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1',
 bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 people:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M12.5 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3.7a4 4 0 0 1 0 7.4M18 14.5a5 5 0 0 1 4 4.9v.6',
 down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
 menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M6 18 18 6',
 check:'m5 12 4 4L19 6',plus:'M5 12h14M12 5v14',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.3',
 settings:'M4 7h7m4 0h5M4 17h4m4 0h8M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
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
function dialog(title){
  body.replaceChildren();$('dialogTitle').textContent=title;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;$('closeSheet').focus({preventScroll:true});
}
function close(){if(modal.open)modal.close();}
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
  if(withRetry)status.append(button('Atualizar',()=>sync('estado'),'outline'));
}
function updateShared(){
  user=db.nome;people=db.nomes();grade=db.grade();
  $('appBody').hidden=$('tabs').hidden=$('endbar').hidden=!user;
  $('access').hidden=!!user;
  $('goCoord').hidden=$('openRoles').hidden=!db.coord;
  if(!user){
    close();
    for(const id of ['days','myList','nextService','sheetBody','toast'])$(id).replaceChildren();
    $('username').textContent=$('avatar').textContent='';
    slots=[];groups=[];mine=[];return;
  }
  if(month<A.localNow().slice(0,7))month=A.localNow().slice(0,7);
  render();
}
async function sync(acao,operacao,msg){
  if(busy)return;
  busy=true;$('login').disabled=true;
  const before=user;
  if(acao==='entrar')$('loginStatus').textContent='Validando o convite…';
  if(acao==='marcar'||acao==='equipe')syncNote('Salvando no servidor de teste…');
  if(acao==='marcar')close();
  try{
    await (operacao?operacao():db.atualizar());
    offline=false;syncNote('');
    if(acao==='entrar'||acao==='sair'||before!==db.nome){
      $('invite').value='';$('loginStatus').textContent='';close();
    }
    updateShared();
    if(msg)notify(msg+' · Confirmado no teste');
  }catch(err){
    offline=true;
    if(!db.nome){
      if(acao!=='estado'||err.status!==401||before)$('loginStatus').textContent=err.message;
      updateShared();
    }else{
      syncNote(err.message,true);
      if(acao!=='estado'&&acao!=='equipe'){close();notify(err.message);}
    }
    if(acao==='equipe')throw err;
  }finally{
    busy=false;$('login').disabled=false;
  }
}
function login(){
  const code=$('invite').value.trim();
  if(!code){$('loginStatus').textContent='Cole o código do convite para entrar.';return;}
  return sync('entrar',()=>db.entrar(code));
}
function change(remove,add,msg,undoable=true){
  if(!user)return chooseName();
  if(shared){
    if(busy)return notify('Aguarde a atualização da escala.');
    if(offline){close();return sync('estado',null,'Escala atualizada. Confira e tente de novo');}
    return sync('marcar',()=>db.marcar(remove,add),msg);
  }
  try{
    const old=db.ler(),next=A.change(old,user,remove,add),priorUser=user;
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
  return change([],[s],'Missa marcada · '+s.date.slice(0,5)+' às '+s.time);
}
function dayCard(group){
  const first=group[0],card=el('article','day'),head=el('div','day-head'), grid=el('div','slots');
  const heading=el('h3','',first.day);
  if(first.key.slice(0,10)===A.localNow().slice(0,10))heading.append(el('span','today','Hoje'));
  const team=button('',()=>showTeam(group),'team');
  team.append(icon('people'),el('span','','Equipe'),icon('right'));
  team.setAttribute('aria-label','Ver equipe de '+first.day+', '+first.date.slice(0,5));
  head.append(dateTile(first),heading,team);card.append(head,grid);
  for(const s of group){
    const checked=selected(s),b=button('',()=>toggle(s),'slot');
    b.setAttribute('aria-pressed',String(checked));b.dataset.slot=s.key;
    b.setAttribute('aria-label',when(s)+(checked?', marcada':', disponível')+', '+serverCount(s.names.length));
    const line=el('span','time');line.append(el('strong','',s.time),icon(checked?'check':'plus'));
    b.append(line,el('span','slot-sub',s.label||(checked?'Marcada':s.names.length?serverCount(s.names.length):'Sem equipe')));
    grid.append(b);
  }
  return card;
}
function choiceRow(s,full){
  const item=el('div','choice'),info=el('div','choice-info');
  info.append(el('strong','',s.day),el('span','',s.time+(s.label?' · '+s.label:'')));
  if(s.funcoes[user])info.append(el('small','',s.funcoes[user]));
  item.append(dateTile(s),info);
  if(full){
    const acts=el('div','choice-actions');
    acts.append(button('Trocar',()=>swap(s),'outline'),button('Pedir troca',()=>requestSwap(s),'outline'),
      button('Desmarcar',()=>toggle(s),'quiet red'));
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
  const draft=el('textarea','field draft');draft.value='[Teste da escala] '+message;
  draft.setAttribute('aria-label','Mensagem para pedir troca');
  const note=el('p','explain','Sua inscrição continua marcada. A mensagem só será enviada se você colar e enviar no WhatsApp.');
  note.setAttribute('role','status');
  const copy=button('Copiar mensagem',async()=>{
    try{
      await navigator.clipboard.writeText(draft.value);
      note.textContent='Mensagem copiada. Cole na conversa que preferir.';
    }catch{
      draft.focus();draft.select();note.textContent='Selecione e copie a mensagem acima.';
    }
  },'cta');
  body.append(draft,note,copy,button('Voltar',openMine,'outline'));
}
function showNext(rows,now){
  const box=$('nextService');box.replaceChildren();box.hidden=true;
  if(!user)return;
  const key=rows.filter(r=>String(r.acolitos||'').split(',').some(n=>n.trim()===user))
    .map(r=>r.data.split('/').reverse().join('-')+' '+r.horario).filter(k=>k>=now).sort()[0];
  if(!key)return;
  const ref=key.slice(0,7);
  const s=(ref===month?slots:A.daysOfMonth(ref,grade,rows,now).flat()).find(s=>s.key===key);
  if(!s)return;
  const info=el('div','next-info');
  info.append(el('span','','Sua próxima missa'),el('strong','',when(s)),el('small','',s.funcoes[user]||'Função a definir'));
  const manage=button('Ver detalhes',()=>{month=ref;render();openMine();},'outline');
  box.append(dateTile(s),info,manage);
  box.hidden=false;
}
function render(){
  if(shared&&!user)return;
  const now=A.localNow(),current=now.slice(0,7);
  const rows=db.ler();
  groups=A.daysOfMonth(month,grade,rows,now);slots=groups.flat();mine=slots.filter(selected);
  showNext(rows,now);
  $('username').textContent=user?user.split(' ')[0]:'Visitante';
  $('profile').setAttribute('aria-label',(user||'Visitante')+(shared?'. Minha conta':'. Trocar de nome'));
  $('avatar').textContent=(user||'V').charAt(0);
  $('monthLabel').textContent=A.monthLabel(month).replace(' de ',' ');
  $('today').hidden=month===current;$('prevMonth').disabled=month<=current;
  $('hint').textContent=user?'Toque nos horários para marcar suas missas.':'Escolha seu nome para marcar uma missa.';
  $('demoText').textContent=shared?'Teste compartilhado · '+(db.coord?'Coordenação':'Participante'):db.persistente?'Prévia 2027 · Dados de exemplo':'Prévia temporária · Sem gravação';
  for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(filter===b.dataset.filter));
  const visible=groups.filter(([s])=>filter==='all'||(filter==='weekend'?s.weekend:s.dayIndex===0));
  const days=$('days');
  const focus=document.activeElement?.dataset?.slot;
  days.replaceChildren(...visible.map(dayCard));
  if(focus)days.querySelector('[data-slot="'+focus+'"]')?.focus({preventScroll:true});
  if(!visible.length){
    const box=el('div','panel no-slots');
    box.append(el('p','','Não há mais missas neste mês com esse filtro.'),button('Ver próximo mês',()=>jump(1),'cta'));
    if(groups.length)box.append(button('Ver todos os dias',()=>{filter='all';render();},'outline'));
    days.append(box);
  }
  $('countPill').hidden=!mine.length;$('countPill').textContent=$('sideCount').textContent=mine.length;
  $('myList').replaceChildren(...(mine.length?mine.slice(0,4).map(s=>choiceRow(s,false)):[emptyMine()]));
  $('manageMine').hidden=!mine.length;$('manageMine').textContent=mine.length>4?'Ver todas as missas ('+mine.length+')':'Gerenciar minhas missas';
}
function jump(n){month=n?A.shift(month,n):A.localNow().slice(0,7);render();}
function showTeam(group){
  const s=group[0];dialog('Equipe de '+s.date.slice(0,5));
  body.append(el('p','explain',s.day+' · '+A.monthLabel(month)));
  for(const slot of group){
    const row=el('div','team-entry'), top=el('div','row');top.append(el('strong','',slot.time));
    if(!shared||db.coord)top.append(button('Funções',()=>coord('funcoes',slot.key),'quiet'));
    row.append(top);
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
  const available=groups.map(g=>g.filter(slot=>!selected(slot))).filter(g=>g.length);
  if(!available.length)body.append(el('p','muted','Não há outro horário disponível neste mês.'));
  for(const group of available){
    const first=group[0], choices=el('div','swap-grid');
    for(const next of group){
      choices.append(button(next.time,()=>{
        dialog('Confirmar troca');body.append(el('p','explain','De '+when(s).toLowerCase()+' para '+when(next).toLowerCase()+'.'),
          button('Confirmar troca',()=>change([s],[next],'Horário trocado.'),'cta'),button('Voltar',()=>swap(s),'outline'));
      },'outline'));
    }
    body.append(el('h3','date-title',first.day+', '+first.date.slice(0,5)),choices);
  }
}
function repeat(){
  if(!user)return chooseName();
  dialog('Repetir horário');
  const map=new Map();
  for(const s of slots.filter(s=>!selected(s))){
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
      line.append(box,el('span','',s.day+', '+s.date.slice(0,5)));dates.append(line);
    });count();
  }
  function submit(){const add=checkeds();if(add.length)change([],add,add.length===1?'Missa marcada.':add.length+' missas marcadas.');}
  sel.onchange=populate;
  body.append(el('p','explain','Confira as datas de '+A.monthLabel(month).toLowerCase()+' em que você pode servir.'),label,sel,dates,ok);populate();
}
function chooseName(){
  if(shared){
    dialog('Minha conta');
    body.append(el('p','explain',user+' · '+(db.coord?'Coordenação':'Participante')),
      el('p','explain','Sua identidade é definida pelo convite. Use outro navegador para testar uma segunda pessoa.'),
      button('Sair desta conta',()=>sync('sair',()=>db.sair()),'outline'));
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
  };
  window.abrirCoordenacao({aba,inicio,mes:A.monthLabel(month),refMes:month,slots,nomes:people,rows:db.ler(),salvar:shared?gravar:save,avisar:notify,compartilhada:shared});
}
function about(){
  if(shared){
    dialog('Teste compartilhado');
    body.append(el('p','explain','As inscrições são confirmadas pelo servidor de teste do Dell. A planilha da paróquia permanece separada.'),
      button('Atualizar escala',()=>{close();return sync('estado');},'cta'));
    return;
  }
  dialog('Prévia local');
  body.append(el('p','explain','Os horários e os nomes são exemplos. Nada aqui altera a planilha ou o site da paróquia.'),
    el('p','explain',db.persistente?'As suas escolhas ficam somente neste navegador e neste dispositivo.':'O navegador bloqueou o armazenamento. Ao recarregar, as escolhas serão perdidas.'),
    button('Restaurar exemplos',()=>confirmAction('Restaurar exemplos?','Isso apagará as marcações e funções de teste deste navegador.','Restaurar',()=>{
      db.reset();user='Bruno';try{localStorage.removeItem(profileKey);}catch{}filter='weekend';jump(0);close();notify('Exemplos restaurados.');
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
  const actions=[['people',shared?'Minha conta':'Trocar de nome',chooseName],['repeat','Repetir horário',repeat]];
  if(!shared||db.coord)actions.push(['settings','Coordenação',()=>coord()],['calendar','Relatório do mês',()=>coord('relatorio')]);
  if(!shared)actions.push(['download','Usar no celular',install]);
  actions.push(['info','Sobre esta prévia',about]);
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
$('goCoord').onclick=()=>coord();$('demo').onclick=about;
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
function refresh(){
  if(document.hidden||document.querySelector('dialog[open]'))return;
  if(shared){if(user&&!busy)sync('estado');return;}
  if(month<A.localNow().slice(0,7))jump(0);else render();
}
document.addEventListener('visibilitychange',refresh);
setInterval(refresh,shared?15000:60000);
if(shared){
  updateShared();
  $('login').onclick=login;
  $('invite').onkeydown=e=>{if(e.key==='Enter'&&!busy)login();};
  sync('estado');
}else{
  window.addEventListener('storage',refresh);
  render();
  if(!window.ESCALA_PORTATIL&&typeof navigator!=='undefined'&&'serviceWorker' in navigator&&
     typeof location!=='undefined'&&location.protocol==='https:'){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .catch(()=>syncNote('Não foi possível preparar o acesso offline. A prévia continua disponível com internet.'));
  }
}
})();
