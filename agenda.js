// Fluxo de marcação adaptado de escala-planilha.js da paróquia.
// As datas continuaram no formato dd/mm/aaaa e os horários no fuso de Brasília.
(() => {
  'use strict';
  const funcoesDisponiveis=Object.freeze([
    'Missal / Livrário', 'Cruz (cruciferário)', 'Ceroferário 1', 'Ceroferário 2',
    'Turíbulo / Naveta', 'Credência / Lavabo', 'Sineta', 'Auxiliar geral'
  ]);
  const limiteDe=row=>Number.isInteger(row?.limite)&&row.limite>0?row.limite:null;
  const modoDe=row=>['pessoa','hora'].includes(row?.modoFuncoes)?row.modoFuncoes:'coordenacao';
  const weekdays=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  const pad=n=>String(n).padStart(2,'0');
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',
    day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function localNow(date=new Date()){
    const p=Object.fromEntries(clock.formatToParts(date).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute;
  }
  function dateKey(date,time){return date.split('/').reverse().join('-')+' '+time;}
  function normalizeDate(v){
    const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v));
    return m ? pad(m[1])+'/'+pad(m[2])+'/'+m[3] : '';
  }
  function normalizeTime(v){
    const m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(v));
    return m ? pad(m[1])+':'+m[2] : '';
  }
  function rowKey(row){return dateKey(normalizeDate(row.data),normalizeTime(row.horario));}
  function people(row){
    return [...new Set(String(row?.acolitos||'').split(',').map(n=>n.trim()).filter(n=>n&&!/vaga aberta/i.test(n)))];
  }
  function shift(month,step){
    const [y,m]=month.split('-').map(Number);
    return new Date(Date.UTC(y,m-1+step,1)).toISOString().slice(0,7);
  }
  function monthLabel(month){
    const value=new Date(month+'-01T12:00:00Z').toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'});
    return value.charAt(0).toUpperCase()+value.slice(1);
  }
  function daysOfMonth(month,grade,rows,now=localNow()){
    const [year,m]=month.split('-').map(Number), groups=[];
    const byDay=new Map();
    for(const row of rows){
      const date=normalizeDate(row.data), time=normalizeTime(row.horario);
      if(!date||!time||!dateKey(date,time).startsWith(month+'-'))continue;
      if(!byDay.has(date))byDay.set(date,new Map());
      byDay.get(date).set(time,row);
    }
    const last=new Date(Date.UTC(year,m,0)).getUTCDate();
    for(let n=1;n<=last;n++){
      const dayIndex=new Date(Date.UTC(year,m-1,n)).getUTCDay();
      const day=weekdays[dayIndex],date=pad(n)+'/'+pad(m)+'/'+year;
      const times=new Map();
      for(const item of grade[day]||[]){
        const t=normalizeTime(item.horario);
        if(t)times.set(t,String(item.observacao||''));
      }
      const records=byDay.get(date)||new Map();
      for(const [time,row] of records)times.set(time,String(row.observacao||times.get(time)||''));
      const slots=[...times.keys()].sort().map(time=>{
        const row=records.get(time);
        return {key:dateKey(date,time),date,time,day,dayIndex,weekend:[0,6].includes(dayIndex),
          label:times.get(time),names:people(row),limite:limiteDe(row),modoFuncoes:modoDe(row),
          funcoes:modoDe(row)==='hora'?{}:row?.funcoes||{}};
      }).filter(s=>s.key>=now);
      if(slots.length) groups.push(slots);
    }
    return groups;
  }
  // Uma troca é gravada junto, sem remover a inscrição se o destino for inválido.
  function change(rows,user,remove,add,now=localNow(),escolhas={},limiteDiario=null){
    if(!user||[...remove,...add].some(s=>s.key<now))throw Error('Este horário já passou. Atualize a escala.');
    const result=rows.slice();
    for(const slot of [...remove,...add]){
      let i=result.length-1;
      while(i>=0&&rowKey(result[i])!==slot.key)i--;
      const row=i<0?{data:slot.date,horario:slot.time,observacao:slot.label||''}:result[i];
      const names=people(row), funcoes={...row.funcoes};
      if(remove.includes(slot)){
        if(!names.includes(user))throw Error('Esta missa já foi desmarcada.');
        names.splice(names.indexOf(user),1);
        delete funcoes[user];
      }else if(!names.includes(user)){
        const limite=limiteDe(i<0?slot:row);
        if(limite!==null&&names.length>=limite)throw Error('Esta missa está lotada. Escolha outro horário.');
        names.push(user);
      }
      const updated={...row,acolitos:names.join(', '),funcoes};
      if(i<0)result.push(updated);else result[i]=updated;
    }
    if(Number.isInteger(limiteDiario)&&limiteDiario>0){
      const dias=new Set(add.map(s=>s.key.slice(0,10)));
      const contar=(lista,dia)=>lista.filter(r=>rowKey(r).slice(0,10)===dia&&people(r).includes(user)).length;
      for(const dia of dias){
        const n=contar(result,dia);
        if(n>limiteDiario&&n>contar(rows,dia))throw Error('Limite diário atingido. Escolha outro dia ou troque de horário.');
      }
    }
    for(const [key,papel] of Object.entries(escolhas)){
      const i=result.findIndex(r=>rowKey(r)===key),row=result[i];
      if(key<now||modoDe(row)!=='pessoa'||!people(row).includes(user)||
        (papel!==''&&!funcoesDisponiveis.includes(papel)))throw Error('Confira se pode escolher sua função nesta missa.');
      const funcoes={...row.funcoes};
      if(papel)funcoes[user]=papel;else delete funcoes[user];
      result[i]={...row,funcoes};
    }
    return result;
  }
  window.agenda=Object.freeze({localNow,shift,monthLabel,daysOfMonth,change,funcoesDisponiveis});
})();
