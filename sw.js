'use strict';

// Apenas recursos públicos da prévia estática. Ao trocar os arquivos, altere a versão.
const VERSAO = 'v202727';
const raiz = new URL('./', self.location.href);
const prefixo = 'escala-altar-previa:' + encodeURIComponent(raiz.pathname) + ':';
const cacheDaPrevia = prefixo + VERSAO;
const config = new URL('config-escala.js?v=202727', raiz).href;
const arquivos = [
  'index.html', 'manifest.json', 'marca.svg', 'igreja.webp', 'icon-192.png', 'icon-512.png',
  'escala.css?v=202727', 'coordenacao.css?v=202727', config, 'dados.js?v=202727', 'agenda.js?v=202727',
  'rede.js?v=202727', 'coordenacao.js?v=202727', 'importar-equipe.js?v=202727',
  'planilha-equipe.js?v=202727','qrcode.js?v=202727','painel.js?v=202727','painel.css?v=202727',
  'guia.js?v=202727','guia.css?v=202727','presencial.js?v=202727','presencial.css?v=202727','escala-planilha.js?v=202727'
].map(nome => new URL(nome, raiz).href);
const inicio = new URL('index.html', raiz).href;
let bloqueado = raiz.protocol !== 'https:' || raiz.href !== self.registration.scope;

async function modoLocal(resposta) {
  return resposta?.status === 200 && !resposta.redirected &&
    /^\s*window\.ESCALA_SERVIDOR\s*=\s*false\s*;?\s*$/.test(await resposta.clone().text());
}

async function baixar(url) {
  const res = await fetch(url, { credentials: 'omit', cache: 'no-store', redirect: 'error' });
  if (res.status !== 200 || res.redirected ||
      (url !== inicio && /text\/html/i.test(res.headers.get('Content-Type') || ''))) {
    throw new Error('Recurso da prévia indisponível.');
  }
  return res;
}

async function instalar() {
  if (bloqueado) throw new Error('Endereço da prévia inválido.');
  const modo = await baixar(config);
  if (!await modoLocal(modo)) {
    bloqueado = true;
    throw new Error('Apenas a prévia local pode funcionar offline.');
  }
  // Baixe tudo antes de gravar. Uma falha de rede não substitui a versão instalada.
  const respostas = await Promise.all(arquivos.map(url => url === config ? modo : baixar(url)));
  const cache = await caches.open(cacheDaPrevia);
  await Promise.all(arquivos.map((url, i) => cache.put(url, respostas[i])));
}

async function ativar() {
  if (bloqueado || !await modoLocal(await caches.match(config, { cacheName: cacheDaPrevia }))) {
    bloqueado = true;
    await self.registration.unregister();
    return;
  }
  // A versão anterior continua disponível se a instalação da nova falhar.
  const antigas = (await caches.keys()).filter(nome => {
    if (!nome.startsWith(prefixo)) return false;
    const versao = nome.slice(prefixo.length);
    return /^v\d+$/.test(versao) && Number(versao.slice(1)) < Number(VERSAO.slice(1));
  });
  await Promise.all(antigas.map(nome => caches.delete(nome)));
  await self.clients.claim();
}

async function consultar(pedido, url) {
  let resposta;
  try {
    resposta = await fetch(pedido, { cache: 'no-store' });
  } catch (erro) {
    if (bloqueado) throw erro;
    const copia = await caches.match(url, { cacheName: cacheDaPrevia });
    if (!copia) throw erro;
    return copia;
  }
  // Se o mesmo endereço migrar para o servidor, pare de interceptar a navegação.
  if (url === config && !await modoLocal(resposta)) {
    bloqueado = true;
    await self.registration.unregister();
  }
  return resposta;
}

self.addEventListener('install', evento => evento.waitUntil(instalar()));
self.addEventListener('activate', evento => evento.waitUntil(ativar()));
self.addEventListener('fetch', evento => {
  const pedido = evento.request;
  if (bloqueado || pedido.method !== 'GET' || pedido.headers.has('Range')) return;
  const url = pedido.url === raiz.href ? inicio : pedido.url;
  // Nunca devolva o HTML da prévia para a escala online ou para o retorno do login.
  if (pedido.mode === 'navigate' && (url.startsWith(raiz.href + '?') || url.startsWith(inicio + '?'))) {
    evento.respondWith(fetch(pedido, { cache: 'no-store' }));
    return;
  }
  // Só os recursos públicos exatos desta versão podem usar a cópia offline.
  if (arquivos.includes(url)) evento.respondWith(consultar(pedido, url));
});
