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
 * Uma figura é uma imagem mais as máscaras que separam o pano e o brilho dele. Escritas no CSS, as máscaras de todos os fatos da página descarregavam logo,
 * mesmo as que ninguém ia ver, e numa rede lenta o homem da abertura ficava à espera delas. Aqui só se pedem quando a fotografia chega, ou
 * ao mesmo tempo que ela nas figuras com prioridade, e sempre na medida que o navegador escolheu. A figura mostra-se quando está completa:
 * nunca um fato sem ninguém dentro, nem um fato por pintar. A luz da noite só se pede onde é de noite.
 * Escuta-se em document e não em window: o aviso de que uma imagem carregou nunca chega à janela.
 */
const FIGURAS = `(function(){var d=document,j={},A='.figura img[fetchpriority="high"]',o;d.documentElement.setAttribute("data-js","");
window.vestir=function(t){var f=t.closest(".figura"),c=t.currentSrc;if(!f||!c||f.aVestir)return;f.aVestir=1;
var m=/-(\\d+)\\.\\w+$/.exec(c)[1],u=[],n=1,p=function(){--n||f.setAttribute("data-pronta","")};
[f].concat([].slice.call(f.querySelectorAll(".figura__pano,.figura__luz,.figura__brilho,.figura__contraluz"))).forEach(function(e){var v=e==f?"--silhueta":"--pano",s=e.style.getPropertyValue(v).replace(/-\\d+(-\\w\\.webp)/,"-"+m+"$1");
e.style.setProperty(v,s);if(/contraluz/.test(e.className)&&!f.closest('[data-luz="noite"]'))return;s=/url\\("?(.+?)"?\\)/.exec(s)[1];if(!j[s]&&u.indexOf(s)<0)u.push(s)});
u.forEach(function(s){var i=new Image;n++;i.crossOrigin="anonymous";i.fetchPriority=t.fetchPriority;i.onload=i.onerror=function(){j[s]=1;p()};i.src=s});
if(t.complete&&t.naturalWidth)p();else t.addEventListener("load",p,{once:true})};
d.addEventListener("load",function(e){if(e.target.tagName=="IMG")vestir(e.target)},true);
o=new MutationObserver(function(){setTimeout(function(){d.querySelectorAll(A).forEach(function(t){vestir(t)})})});o.observe(d,{childList:true,subtree:true});
d.addEventListener("DOMContentLoaded",function(){o.disconnect()})})();`;

export const ANTES_DE_TUDO = SEM_TRANSICAO_NA_APPLE + FIGURAS + APONTAR;
