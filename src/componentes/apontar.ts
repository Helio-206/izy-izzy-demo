/**
 * O Safari já conhece as transições entre páginas, mas não houve um iPhone para as experimentar, e uma versão recente do mesmo motor
 * fecha-se com elas. Nos navegadores da Apple a página muda logo. É o caminho que o React usa quando a função não existe.
 */
const SEM_TRANSICAO_NA_APPLE = `if(/^Apple/.test(navigator.vendor))delete Document.prototype.startViewTransition;`;

/**
 * Numa rede lenta a página já se lê, mas o JavaScript ainda vem a caminho.
 * Este bocadinho corre logo e aponta, por ordem, o que a pessoa escolhe, escreve ou toca entretanto. Guarda o sítio e o nome de cada coisa,
 * e não a própria coisa, porque ao acordar o React pode trocá-la por outra igual. O que o React já tiver em mãos fica com ele, para nada
 * acontecer duas vezes. A linha a coser no topo diz que o toque foi ouvido.
 */
const APONTAR = `(function(){var d=document,r=d.documentElement,c=window.cedo={passos:[]},n=["input","click"],
k=c.nome=function(e){var l=e.labels&&e.labels[0];return[e.tagName,e.name||"",e.type=="radio"?e.value:"",e.getAttribute("aria-label")||(l||e).textContent.trim().slice(0,60)].join("|")},
q=c.quais="button,input,select,textarea",
o=function(e){var t=e.target,b=e.type=="click";if(b){t=t.closest&&t.closest(q);if(!t||!/^(BUTTON)$/.test(t.tagName)&&!/^(radio|checkbox)$/.test(t.type))return}else if(/^(radio|checkbox|file)$/.test(t.type))return;
var g=t.type=="radio"?"r"+t.name:k(t),x={g:g,i:[].indexOf.call(d.querySelectorAll(q),t),k:k(t),v:b?null:t.value};
setTimeout(function(){for(var p in t)if(!p.indexOf("__reactProps"))return;c.passos=c.passos.filter(function(y){return y.g!=g});c.passos.push(x);r.setAttribute("data-a-coser","")})};
n.forEach(function(i){addEventListener(i,o,true)});c.parar=function(){n.forEach(function(i){removeEventListener(i,o,true)})}})()`;

/**
 * Uma figura é uma fotografia mais as máscaras do pano, que são leves e chegam primeiro. Só se mostra quando a fotografia já lá está.
 * Escuta-se em document e não em window: o aviso de que uma imagem carregou nunca chega à janela.
 */
const FIGURAS = `document.documentElement.setAttribute("data-js","");document.addEventListener("load",function(e){var t=e.target,f=t.tagName=="IMG"&&t.closest(".figura");if(f)f.setAttribute("data-pronta","")},true);`;

export const ANTES_DE_TUDO = SEM_TRANSICAO_NA_APPLE + FIGURAS + APONTAR;
