// Atendimento da Gráfica3D — chat dentro do site.
// Responde com os dados reais do catálogo (DB, carregado de /api/pub em shared.js):
// preços e estoque atuais, Pix/dinheiro, entrega pessoal em Sete Lagoas / Jardim
// Europa, sem frete, prazo conforme a encomenda. Não inventa prazo, frete ou
// pagamento. Quando não sabe responder, oferece o WhatsApp da loja com a
// mensagem pré-preenchida. Não altera preços, estoque ou produtos.
(function(){
if(window.__g3dAtendimento)return;window.__g3dAtendimento=true;
var WHATSAPP_LOJA='5531988659584';
function waLink(assunto){
  var texto='Olá! Vim pelo site da Gráfica3D.'+(assunto?(' '+assunto):'');
  return 'https://wa.me/'+WHATSAPP_LOJA+'?text='+encodeURIComponent(texto);
}
function nomeExibir(n){
  var peq={de:1,do:1,da:1,dos:1,das:1,e:1,em:1,com:1,para:1,por:1,o:1,a:1,os:1,as:1};
  return String(n).split(' ').map(function(w,i){
    var lw=w.toLowerCase();
    if(i>0&&peq[lw])return lw;
    return w.charAt(0).toUpperCase()+w.slice(1);
  }).join(' ');
}
function estoqueTxt(p){
  if(p.id==8)return 'Sob encomenda';
  if(p.est<=0)return 'Esgotado no momento';
  if(p.est==1)return 'Só 1 unidade';
  if(p.est<=5)return 'Últimas '+p.est+' unidades';
  return p.est+' unidades em estoque';
}
function produtosEmEstoque(){
  return (DB.prod||[]).filter(function(p){return p.id!=8&&p.est>0});
}
function listaPrecos(){
  var l=produtosEmEstoque();
  if(!l.length)return 'No momento não há peças de pronta entrega em estoque. Mas fazemos sob medida — me diga o que você precisa!';
  return 'Pronta entrega:\n'+l.map(function(p){
    return '• '+nomeExibir(p.nome)+' — '+brl(p.preco)+' ('+estoqueTxt(p)+')';
  }).join('\n')+'\n\nPara pedir, toque em “Pedir” na peça ou faça o pedido aqui: pedido.html';
}
function acharProduto(q){
  var l=(DB.prod||[]).map(function(p){
    return {p:p,s:score(q,p.nome+' '+p.cat+' '+(p.tags||''))};
  }).filter(function(x){return x.s>=.5}).sort(function(a,b){return b.s-a.s});
  if(l.length)return l[0].p;
  // Perguntas como "quanto custa a capivara?" têm palavras a mais que diluem
  // a pontuação: tenta por palavra-chave (ex.: "capivara" sozinha já basta).
  var palavras=norm(q).split(' ').filter(function(w){return w.length>=4});
  var achados=(DB.prod||[]).filter(function(p){
    var doc=norm(p.nome+' '+p.cat+' '+(p.tags||'')).split(' ').filter(Boolean);
    return palavras.some(function(w){return doc.some(function(d){return d==w||(d.length>=3&&d.indexOf(w)==0)||(w.length>=3&&w.indexOf(d)==0)})});
  });
  return achados.length?achados[0]:null;
}
function responder(t){
  var n=norm(t);
  // Falar com uma pessoa
  if(/\b(atendente|humano|pessoa|alguem|alguém|whats|whatsapp|zap)\b/.test(n))
    return {txt:'Claro! Para falar com uma pessoa, chame a loja no WhatsApp — lá combinamos o pedido, o pagamento e a entrega.',wa:'Quero falar com uma pessoa.'};
  // Pagamento
  if(/\b(pix|pagamento|pagar|dinheiro|cartao|cartão|boleto)\b/.test(n))
    return {txt:'O pagamento é via Pix — e também aceitamos dinheiro na entrega pessoal. Não trabalhamos com cartão nem boleto.'};
  // Entrega / frete / onde
  if(/\b(entrega|frete|envio|retirar|retirada|onde|local|endereco|endereço|bairro|set|jardim)\b/.test(n))
    return {txt:'A entrega é pessoal, em Sete Lagoas — bairro Jardim Europa. Sem frete: não trabalhamos com envio, a entrega é combinada pelo WhatsApp.'};
  // Prazo
  if(/\b(prazo|tempo|demora|quando|pronto|dias|entregar)\b/.test(n))
    return {txt:'O prazo varia conforme a encomenda e é combinado no pedido. Peças de pronta entrega são combinadas na hora da compra.'};
  // Encomenda sob medida
  if(/\b(sob medida|personaliz|encomenda|orcamento|orçamento|stl|projeto|medida)\b/.test(n))
    return {txt:'Fazemos peças sob medida, sob orçamento! Me diga o que você quer (pode ser um arquivo STL ou uma ideia) e o material — temos: '+DB.mat.map(function(m){return m.nome}).join(', ')+'.\n\nPara pedir, vá em “Fazer pedido” e escolha “Peça personalizada”.',link:'pedido.html'};
  // Estoque / pronta entrega
  if(/\b(estoque|disponivel|disponível|pronta entrega|tem |tem\?|sobrando)\b/.test(n))
    return {txt:listaPrecos()};
  // Como pedir
  if(/\b(como pedir|como comprar|como faco|como faço|fazer pedido|pedido|comprar)\b/.test(n))
    return {txt:'É simples: escolha a peça na loja, toque em “Pedir” e finalize no chat de pedidos. Depois combinamos o pagamento (Pix ou dinheiro) e a entrega pessoal pelo WhatsApp.',link:'pedido.html'};
  // Produto específico (preço e estoque)
  var p=acharProduto(t);
  if(p){
    if(p.id==8)
      return {txt:'Peça Sob Medida — sob orçamento, sob encomenda. O valor depende do material, do tamanho e do peso. Para pedir, vá em “Fazer pedido” e escolha “Peça personalizada”.',link:'pedido.html'};
    var txt=nomeExibir(p.nome)+' — '+(p.preco?brl(p.preco):'Sob orçamento')+' · '+estoqueTxt(p)+'.';
    if(p.est<=0)
      return {txt:txt+'\nEstá esgotado no momento. Quer uma peça parecida ou sob medida? Posso ajudar a escolher outra.',wa:'Quero uma peça parecida com “'+nomeExibir(p.nome)+'”, que está esgotada.'};
    return {txt:txt+'\nQuer pedir? Toque em “Pedir” na peça ou finalize aqui no site.',link:'pedido.html#p='+p.id};
  }
  // Preço genérico
  if(/\b(preco|preço|valor|custa|quanto|barato)\b/.test(n))
    return {txt:listaPrecos()};
  // Saudação
  if(/^(oi|ola|olá|bom dia|boa tarde|boa noite|hey|eai|e ai)\b/.test(n))
    return {txt:'Olá! 👋 Sou o atendimento da Gráfica3D. Posso ajudar com preços, prazo, pagamento, entrega ou encomenda sob medida. O que você quer saber?'};
  // Não sei responder
  return {txt:'Não sei responder isso por aqui. Para falar com uma pessoa da loja, chame no WhatsApp — lá a gente resolve rapidinho.',wa:t};
}
function init(){
  // DB é `let` no shared.js: binding léxico global, NÃO window.DB.
  // Usar window.DB aqui fazia o init desistir e o botão nunca aparecer.
  if(typeof DB==='undefined'||!DB||!document.body)return;
  var css=document.createElement('style');
  css.textContent=[
    '#g3d-chat-btn{position:fixed;right:16px;bottom:16px;z-index:15;padding:12px 18px;border:0;border-radius:999px;background:linear-gradient(90deg,var(--a),var(--v));color:var(--ac);font-weight:700;font-size:15px;box-shadow:0 6px 24px #0009;cursor:pointer}',
    '#g3d-chat{position:fixed;right:16px;bottom:76px;z-index:15;width:min(360px,calc(100vw - 32px));max-height:min(560px,calc(100vh - 100px));display:none;flex-direction:column;background:var(--c);border:1px solid var(--b);border-radius:12px;overflow:hidden;box-shadow:0 10px 32px #000a}',
    '#g3d-chat.open{display:flex}',
    '#g3d-chat header{padding:12px 14px;background:linear-gradient(90deg,#2a1a5e,#4a1d6b);border-bottom:1px solid var(--b)}',
    '#g3d-chat header b{font-size:16px;color:var(--t)}',
    '#g3d-chat header small{display:block;color:var(--m)}',
    '#g3d-chat-ms{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:12px}',
    '#g3d-chat-ms .m{max-width:85%;padding:9px 12px;border-radius:12px;white-space:pre-line}',
    '#g3d-chat-ms .bot{background:#2d2760;border:1px solid var(--v);align-self:flex-start}',
    '#g3d-chat-ms .me{background:linear-gradient(90deg,var(--a),var(--g));color:var(--ac);font-weight:500;align-self:flex-end}',
    '#g3d-chat-ms .m a{color:var(--a)}',
    '#g3d-chat-q{display:flex;gap:6px;flex-wrap:wrap;padding:0 12px 8px}',
    '#g3d-chat-q button{border-radius:999px;padding:6px 12px;font-size:13px}',
    '#g3d-chat-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--b)}',
    '#g3d-chat-f input{flex:1;font-size:15px}',
    '#g3d-chat-wa{display:block;text-align:center;padding:8px 12px 12px;color:var(--a);font-size:13px}'
  ].join('\n');
  document.head.appendChild(css);
  var btn=document.createElement('button');
  btn.id='g3d-chat-btn';btn.type='button';btn.textContent='💬 Atendimento';
  btn.setAttribute('aria-label','Abrir o atendimento da Gráfica3D');
  var panel=document.createElement('div');
  panel.id='g3d-chat';
  panel.innerHTML='<header><b>Atendimento Gráfica3D</b><small>Respostas automáticas com preços e estoque do site</small></header>'
    +'<div id="g3d-chat-ms" aria-live="polite"></div>'
    +'<div id="g3d-chat-q"></div>'
    +'<form id="g3d-chat-f"><input id="g3d-chat-i" autocomplete="off" placeholder="Pergunte sobre preço, prazo, entrega…" aria-label="Mensagem para o atendimento"><button class="p" type="submit">Enviar</button></form>'
    +'<a id="g3d-chat-wa" href="'+waLink()+'" target="_blank" rel="noopener">Falar com uma pessoa no WhatsApp →</a>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);
  var ms=panel.querySelector('#g3d-chat-ms');
  var chips=panel.querySelector('#g3d-chat-q');
  var form=panel.querySelector('#g3d-chat-f');
  var input=panel.querySelector('#g3d-chat-i');
  function say(t,who,link,wa){
    var html='<div class="m '+(who||'bot')+'">'+esc(t);
    if(link)html+='<br><a href="'+esc(link)+'">Abrir →</a>';
    if(wa)html+='<br><a href="'+waLink(wa)+'" target="_blank" rel="noopener">Chamar no WhatsApp →</a>';
    html+='</div>';
    ms.insertAdjacentHTML('beforeend',html);
    ms.scrollTop=1e9;
  }
  function ask(t){
    say(t,'me');
    var r=responder(t);
    say(r.txt,'bot',r.link,r.wa);
  }
  var QUICK=['Preços','Prazo','Pagamento','Entrega','Encomenda sob medida','O que tem em estoque?'];
  chips.innerHTML=QUICK.map(function(q){return '<button type="button">'+esc(q)+'</button>'}).join('');
  chips.onclick=function(e){
    if(e.target.tagName=='BUTTON')ask(e.target.textContent);
  };
  form.onsubmit=function(e){
    e.preventDefault();
    var t=input.value.trim();
    if(!t)return;
    input.value='';
    ask(t);
  };
  btn.onclick=function(){
    var open=panel.classList.toggle('open');
    btn.textContent=open?'✕ Fechar':'💬 Atendimento';
    if(open&&!ms.children.length)
      say('Olá! 👋 Sou o atendimento da Gráfica3D. Posso ajudar com preços, prazo, pagamento, entrega ou encomenda sob medida. Toque em uma opção abaixo ou escreva sua dúvida.');
    if(open)input.focus();
  };
}
if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
