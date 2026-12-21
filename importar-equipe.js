// Lê a planilha somente em memória, sem cadastrar pessoas ou enviar convites.
(() => {
'use strict';
const chave = valor => valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const limparNome = nome => String(nome??'').trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'");
const chaveNome = nome => chave(limparNome(nome));
const titulos = new Map([
  ['nome','nome'], ['nome completo','nome'], ['nome do participante','nome'],
  ['funcao','tipo'], ['tipo','tipo'],
  ['whatsapp','telefone'], ['telefone','telefone'], ['celular','telefone']
]);

function telefone(texto){
  const entrada=String(texto??'').trim();
  if(!entrada)return '';
  // Não retire arbitrariamente tudo que não é dígito. Isso juntaria dois números
  // ou transformaria uma expressão da planilha em um destino de WhatsApp.
  if(!/^\+?[\d(][\d(). \u00a0-]*\d$/.test(entrada))return null;
  const compacto=entrada.replace(/[ \u00a0]/g,'');
  if(compacto.length>32||!/^\+?(?:\d+[-.]?)?(?:\(\d{1,5}\))?\d+(?:[-.]\d+)*$/.test(compacto))return null;
  const digitos=compacto.replace(/\D/g,'');
  if(entrada.startsWith('+')&&!digitos.startsWith('55'))
    return /^[1-9]\d{7,14}$/.test(digitos)?digitos:null;
  const numero=entrada.startsWith('+')||digitos.length>11?digitos:'55'+digitos;
  return /^55[1-9]\d[1-9]\d{7,8}$/.test(numero)?numero:null;
}

// Um separador por arquivo. Campos entre aspas aceitam aspas duplicadas.
function linhas(texto){
  const entradas=[];
  let linha=1,inicio=1,delimitador='',campo='',valores=[],erro='',aspas=false,fechado=false;
  function terminarCampo(){
    valores.push(campo.trim().normalize('NFC'));
    campo='';fechado=false;
  }
  const fonte=texto.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
  for(let i=0;i<fonte.length;i++){
    const c=fonte[i];
    if(aspas){
      if(c==='"'){
        if(fonte[i+1]==='"'){campo+='"';i++;}
        else{aspas=false;fechado=true;}
        continue;
      }
      if(c!=='\n'){campo+=c;continue;}
      if(i<fonte.length-1){
        erro='Remova a quebra de linha dentro da célula.';
        linha++;
        continue;
      }
      erro='Feche as aspas da célula.';
    }
    if(c==='\n'){
      terminarCampo();
      if(erro||valores.some(Boolean))entradas.push({linha:inicio,valores,erro});
      if(entradas.length>101)throw Error('Importe até 100 pessoas por vez.');
      valores=[];erro='';inicio=++linha;
    }else if(c==='\t'||c===';'||c===','){
      if(!delimitador)delimitador=c;
      if(c!==delimitador)erro='Use o mesmo separador em toda a lista.';
      terminarCampo();
    }else if(c==='"'&&!fechado&&!campo.trim()){
      aspas=true;campo='';
    }else{
      if(c==='"'||(fechado&&c.trim()))erro='Confira as aspas da célula.';
      campo+=c;
    }
  }
  return entradas;
}

function ler(texto){
  const registros=linhas(String(texto??''));
  if(!registros.length)return [];
  const cabecalho=registros[0].valores.map(v=>titulos.get(chave(v)));
  const temCabecalho=cabecalho.includes('nome');
  if(temCabecalho){
    if(registros[0].erro||cabecalho.includes(undefined)||new Set(cabecalho).size!==cabecalho.length)
      throw Error('Confira o cabeçalho. Use Nome, Função e WhatsApp, sem repetir colunas.');
    registros.shift();
  }
  if(registros.length>100)throw Error('Importe até 100 pessoas por vez.');
  const nomes=new Map();
  return registros.map(({linha,valores,erro})=>{
    let [nome,funcao='',numero='']=valores;
    if(temCabecalho){
      nome=valores[cabecalho.indexOf('nome')]||'';
      funcao=valores[cabecalho.indexOf('tipo')]||'';
      numero=valores[cabecalho.indexOf('telefone')]||'';
    }else if(valores.length===2&&/^[+(\d]/.test(funcao)){
      numero=funcao;funcao='';
    }
    nome=limparNome(nome);
    const papel=chave(funcao);
    const tipo=papel==='coroinha'?'coroinha':'acolito';
    const fone=telefone(numero);
    const id=chaveNome(nome);
    if(valores.length>(temCabecalho?cabecalho.length:3))
      erro='Há colunas extras. Confira a linha.';
    else if(!erro){
      if(!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{1,59}$/.test(nome)||
          /vaga aberta|^(constructor|prototype|tostring|hasownproperty)$/i.test(nome))
        erro='Use um nome de 2 a 60 caracteres, sem números ou fórmulas.';
      else if(!['','acolito','acolita','coroinha'].includes(papel))
        erro='Use Acólito, Acólita ou Coroinha.';
      else if(fone===null)erro='Confira o WhatsApp com DDD ou + e código do país.';
      else if(nomes.has(id))erro='Nome repetido na linha '+nomes.get(id)+'.';
      else nomes.set(id,linha);
    }
    return {linha,nome,tipo,telefone:fone||'',erro};
  });
}
window.importarEquipe=Object.freeze({ler,telefone,chaveNome});
})();
