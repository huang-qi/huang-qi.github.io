(function(){
'use strict';

function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
function clamp(x,a,b){return x<a?a:x>b?b:x;}

var page=document.documentElement;
if(page.classList.contains('waiting')){
  var images=$$('.plates img');
  function startCover(){
    if(images.every(function(image){return image.complete;}))page.classList.remove('waiting');
  }
  images.forEach(function(image){
    if(!image.complete){
      image.addEventListener('load',startCover,{once:true});
      image.addEventListener('error',startCover,{once:true});
    }
  });
  startCover();
  document.addEventListener('focusin',function(){page.classList.remove('opening','waiting');},{once:true});
}
var menu=document.querySelector('.menu'),nav=document.getElementById('nav'),menuLabel=menu.textContent;
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?menu.dataset.close:menuLabel;
}
menu.addEventListener('click',function(){toggleMenu(menu.getAttribute('aria-expanded')!=='true');});
document.addEventListener('click',function(e){if(!nav.contains(e.target)||e.target.closest('a'))toggleMenu(false);});
nav.addEventListener('focusout',function(e){if(!nav.contains(e.relatedTarget))toggleMenu(false);});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus();}
});

/* Show all four areas when JavaScript is unavailable. */
var topics=$$('.topics a');
document.querySelector('.topics').setAttribute('role','tablist');
function showTopic(active,updateURL){
  if(updateURL&&location.hash!==active.hash)history.replaceState(history.state,'',active.hash);
  topics.forEach(function(tab){
    var selected=tab===active;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    document.getElementById(tab.hash.slice(1)).hidden=!selected;
  });
}
topics.forEach(function(tab,i){
  var panel=document.getElementById(tab.hash.slice(1));
  tab.id=panel.id+'-tab';
  tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls',panel.id);
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.tabIndex=0;
  tab.addEventListener('click',function(e){e.preventDefault();showTopic(tab,true);});
  tab.addEventListener('keydown',function(e){
    var keys={ArrowRight:(i+1)%topics.length,ArrowLeft:(i+topics.length-1)%topics.length,Home:0,End:topics.length-1,' ':i};
    if(!Object.prototype.hasOwnProperty.call(keys,e.key))return;
    e.preventDefault();
    var next=topics[keys[e.key]];
    showTopic(next,true);next.focus();
  });
});
function openLinkedTopic(){
  var active=topics.find(function(tab){return tab.hash===location.hash;});
  if(!active)return;
  showTopic(active);
  active.focus({preventScroll:true});
  document.getElementById('research').scrollIntoView({behavior:'instant'});
}
showTopic(topics.find(function(tab){return tab.hash===location.hash;})||topics[0]);
window.addEventListener('load',openLinkedTopic);
window.addEventListener('hashchange',openLinkedTopic);

/* 图片加载失败时显示占位（不会出现破图） */
$$('.photo,.thumb').forEach(function(box){
  var img=box.querySelector('img');if(!img)return;
  function bad(){box.classList.add('noimg');}
  img.addEventListener('error',bad);
  if(img.complete&&img.naturalWidth===0)bad();
});

/* Research 示意图：悬停 / 聚焦 → 高亮这一条通路，并解释它 */
var NS='http://www.w3.org/2000/svg';
function setupDG(id,defs){
  var dg=document.getElementById(id),svg=dg.querySelector('.dg-lines'),cards=$$('.cd',dg),info=dg.nextElementSibling;
  var it=info.querySelector('.it'),ii=info.querySelector('.ii');
  function el(sel){return dg.querySelector('[data-id="'+sel+'"]');}
  function pts(a,b,R,o){
    var A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),m,sx,sy,dx,dy;
    o=o||{};
    if(B.left>=A.right-8){m='h';sx=A.right;dx=B.left;
      sy=o.si?A.top+A.height*(o.si[0]+1)/(o.si[1]+1):A.top+A.height/2;
      dy=o.di?B.top+B.height*(o.di[0]+1)/(o.di[1]+1):B.top+B.height/2;}
    else if(B.top>=A.bottom-8){m='v';sy=A.bottom;dy=B.top;
      if(A.width>B.width){dx=B.left+B.width/2;sx=clamp(dx,A.left+34,A.right-34);}
      else{sx=A.left+A.width/2;dx=clamp(sx,B.left+34,B.right-34);}}
    else if(A.top>=B.bottom-8){m='v';sy=A.top;dy=B.bottom;sx=A.left+A.width/2;dx=clamp(sx,B.left+34,B.right-34);}
    else return null;
    return {m:m,sx:sx-R.left,sy:sy-R.top,dx:dx-R.left,dy:dy-R.top};
  }
  function draw(){
    if(!svg.getClientRects().length)return;
    var R=dg.getBoundingClientRect();
    svg.setAttribute('viewBox','0 0 '+R.width+' '+R.height);
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    defs.forEach(function(d){
      var a=el(d[0]),b=el(d[1]);if(!a||!b)return;
      var p=pts(a,b,R,d[3]);if(!p)return;
      var k=p.m==='h'?(p.dx-p.sx)*0.5:(p.dy-p.sy)*0.5,path=document.createElementNS(NS,'path');
      path.setAttribute('class','ln');path.setAttribute('data-g',d[2]);
      path.setAttribute('d',p.m==='h'?'M'+p.sx+','+p.sy+' C'+(p.sx+k)+','+p.sy+' '+(p.dx-k)+','+p.dy+' '+p.dx+','+p.dy:'M'+p.sx+','+p.sy+' C'+p.sx+','+(p.sy+k)+' '+p.dx+','+(p.dy-k)+' '+p.dx+','+p.dy);
      svg.appendChild(path);
      var c=document.createElementNS(NS,'circle');c.setAttribute('class','dt');c.setAttribute('data-g',d[2]);c.setAttribute('cx',p.dx);c.setAttribute('cy',p.dy);c.setAttribute('r',3);svg.appendChild(c);
    });
  }
  function tok(e){return (e.getAttribute('data-g')||'').split(' ');}
  function on(card){
    var T=tok(card);dg.classList.add('hl');
    function hit(e){return tok(e).some(function(x){return T.indexOf(x)>=0;});}
    cards.forEach(function(c){c.classList.toggle('on',hit(c));});
    $$('.ln,.dt',svg).forEach(function(l){l.classList.toggle('on',hit(l));});
    it.textContent=card.getAttribute('data-d');
    var ic=card.querySelector('.ic');ii.innerHTML=ic?ic.outerHTML:'';
  }
  function off(){dg.classList.remove('hl');cards.forEach(function(c){c.classList.remove('on');});$$('.ln,.dt',svg).forEach(function(l){l.classList.remove('on');});it.textContent='';ii.innerHTML='';}
  cards.forEach(function(c){
    c.addEventListener('mouseenter',function(){on(c);});c.addEventListener('focus',function(){on(c);});
    c.addEventListener('mouseleave',off);c.addEventListener('blur',off);
  });
  var rz=0;function redraw(){cancelAnimationFrame(rz);rz=requestAnimationFrame(draw);}
  if(window.ResizeObserver)new ResizeObserver(redraw).observe(dg);else addEventListener('resize',redraw);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(redraw);
  addEventListener('load',redraw);draw();
}
setupDG('dg1',[
  ['smiles','core','smiles',{di:[0,4]}],['graph','core','graph',{di:[1,4]}],['conf','core','conf',{di:[2,4]}],['know','core','know',{di:[3,4]}],
  ['core','pred','smiles graph conf know',{si:[0,2]}],['core','ff','smiles graph conf know prior',{si:[1,2]}],
  ['prior','core','prior'],['prior','ff','prior']
]);
// Path tags pair an extraction method (n: entities, f: figures) with a use (m: ML, t: training text).
setupDG('dg-data',[
  ['sources','entities','nm nt',{si:[0,2]}],['sources','figures','fm ft',{si:[1,2]}],
  ['entities','align','nm nt',{di:[0,2]}],['figures','align','fm ft',{di:[1,2]}],
  ['align','structured','nm fm',{si:[0,2]}],['align','synthetic','nt ft',{si:[1,2]}]
]);
setupDG('dg2',[
  ['kg','agent','t1'],['simt','agent','t2'],['mod','agent','t3'],['opt','agent','t4'],
  ['agent','lit','s1'],['agent','dat','s2'],['agent','msim','s3'],['agent','popt','s4'],
  ['lit','dat','s1 s2'],['dat','msim','s2 s3'],['msim','popt','s3 s4'],['popt','ic','s4 tag']
]);

/* 导航：标出当前所在章节 */
var secs=$$('main section[id]'),links=$$('.links a[href^="#"]');
/* Link to the same section, paper or active research topic in the other language. */
var papers=$$('.pub[id]');
var example=document.querySelector('#semione details');
if(location.hash==='#semione')example.open=true;
function readingAnchor(){
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-3)return 'contact';
  var line=Math.min(320,innerHeight*.38);
  var section=secs.filter(function(s){return s.getBoundingClientRect().top<=line;}).pop();
  if(!section||section.id==='top')return '';
  if(section.id==='research'){
    var current=topics.find(function(tab){return tab.getAttribute('aria-selected')==='true';});
    if(current)return current.hash.slice(1);
  }
  if(section.id==='publications'&&section.getBoundingClientRect().top<0){
    var paper=papers.find(function(p){var box=p.getBoundingClientRect();return box.top<=line&&box.bottom>line;});
    if(paper)return paper.id;
  }
  if(section.id==='projects'&&example.open)return 'semione';
  return section.id;
}
$$('.language').forEach(function(link){
  if(location.protocol==='file:')link.href+='index.html';
  function update(){link.hash=readingAnchor()||'top';}
  link.addEventListener('click',update);
  link.addEventListener('focus',update);
  link.addEventListener('pointerenter',update);
});
function highlightSection(){
  var current=secs.filter(function(section){
    return section.getBoundingClientRect().top<=innerHeight*.33;
  }).pop();
  links.forEach(function(link){link.classList.toggle('on',!!current&&link.hash==='#'+current.id);});
  nav.classList.toggle('paper',window.scrollY>32);
}
var pending=false;
function onScroll(){
  page.classList.remove('opening','waiting');
  if(!pending){
    pending=true;
    requestAnimationFrame(function(){pending=false;highlightSection();});
  }
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',highlightSection);
window.addEventListener('pageshow',highlightSection);
highlightSection();
})();
