(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
function clamp(x,a,b){return x<a?a:x>b?b:x;}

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
function showTopic(active){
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
  tab.addEventListener('click',function(e){e.preventDefault();showTopic(tab);});
  tab.addEventListener('keydown',function(e){
    var keys={ArrowRight:(i+1)%topics.length,ArrowLeft:(i+topics.length-1)%topics.length,Home:0,End:topics.length-1,' ':i};
    if(!Object.prototype.hasOwnProperty.call(keys,e.key))return;
    e.preventDefault();
    var next=topics[keys[e.key]];
    showTopic(next);next.focus();
  });
});
var initialTopic=topics.find(function(t){return t.hash===location.hash;});
showTopic(initialTopic||topics[0]);
if(initialTopic)window.addEventListener('load',function(){
  document.getElementById('research').scrollIntoView({behavior:'instant'});
});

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
    if(current&&current!==topics[0])return current.hash.slice(1);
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
  function update(){link.hash=readingAnchor();}
  link.addEventListener('click',update);
  link.addEventListener('focus',update);
  link.addEventListener('pointerenter',update);
});
var spy=new IntersectionObserver(function(es){
  es.forEach(function(e){if(!e.isIntersecting)return;links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id);});});
},{rootMargin:'-45% 0px -50% 0px'});
secs.forEach(function(s){spy.observe(s);});

/* 首屏：晶格 + 沿键传递的信号（克制版） */
var hero=document.getElementById('top'),cv=document.getElementById('field'),fx=cv.getContext('2d');
var INK='241,236,224',ACC='217,180,106';
var HW=0,HH=0,at=[],ed=[],pulses=[],cx=0,cy=0,la=40,vis=true,P={x:0,y:0,t:-99,m:false};
addEventListener('pointermove',function(e){P.x=e.clientX;P.y=e.clientY;P.t=performance.now()/1000;P.m=true;},{passive:true});
function build(){
  var d=Math.min(devicePixelRatio||1,2);HW=hero.clientWidth;HH=hero.clientHeight;
  cv.width=Math.round(HW*d);cv.height=Math.round(HH*d);fx.setTransform(d,0,0,d,0,0);
  var small=HW<760,nx=small?7:11,ny=small?8:7,nz=small?3:4;
  la=small?Math.min(HW*0.1,HH*0.06):Math.min(HW*0.06,HH*0.1);
  cx=small?HW*0.5:HW*0.74;cy=small?HH*0.7:HH*0.5;
  at=[];ed=[];var idx={},i,j,k;
  for(i=0;i<nx;i++)for(j=0;j<ny;j++)for(k=0;k<nz;k++){idx[i+','+j+','+k]=at.length;at.push({x:(i-(nx-1)/2)*la,y:(j-(ny-1)/2)*la,z:(k-(nz-1)/2)*la,ox:0,oy:0,vx:0,vy:0,g:0,nb:[],sx:0,sy:0,sc:1,n:0});}
  for(i=0;i<nx;i++)for(j=0;j<ny;j++)for(k=0;k<nz;k++){
    var a=idx[i+','+j+','+k];
    [[1,0,0],[0,1,0],[0,0,1]].forEach(function(dd){var b=idx[(i+dd[0])+','+(j+dd[1])+','+(k+dd[2])];if(b!==undefined){ed.push([a,b]);at[a].nb.push(b);at[b].nb.push(a);}});
  }
  pulses=[];for(i=0;i<(small?4:7);i++){var s=Math.floor(Math.random()*at.length);pulses.push({a:s,b:at[s].nb[0],u:Math.random()});}
}
var last=0;
function frame(ts){
  requestAnimationFrame(frame);
  if(!vis||!at.length)return;
  var t=ts/1000,dt=Math.min(t-(last||t),0.03);last=t;
  var rect=cv.getBoundingClientRect(),act=P.m&&(t-P.t)<2.5,px,py,str;
  if(act){px=P.x-rect.left;py=P.y-rect.top;str=1;}else{px=cx+Math.sin(t*0.35)*HW*0.12;py=cy+Math.cos(t*0.27)*HH*0.14;str=reduce?0:0.3;}
  var rot=reduce?0.5:t*0.05,tilt=-0.42,cA=Math.cos(rot),sA=Math.sin(rot),cT=Math.cos(tilt),sT=Math.sin(tilt),f0=HW*1.2,RR=clamp(HW*0.11,110,180),i,A,B;
  for(i=0;i<at.length;i++){
    A=at[i];var x1=A.x*cA+A.z*sA,z1=-A.x*sA+A.z*cA,y1=A.y*cT-z1*sT,z2=A.y*sT+z1*cT;
    A.sc=f0/(f0+z2);A.sx=cx+x1*A.sc;A.sy=cy+y1*A.sc;A.n=clamp(0.5-z2/(la*9),0.1,1);
    var dx=A.sx-px,dy=A.sy-py,d=Math.sqrt(dx*dx+dy*dy);
    if(d<RR&&d>0.5&&str>0){var f=Math.pow(1-d/RR,2);A.vx+=dx/d*f*1400*str*dt;A.vy+=dy/d*f*1400*str*dt;if(f>0.3)A.g=Math.max(A.g,f*str);}
    A.vx+=(-A.ox*55-A.vx*5.5)*dt;A.vy+=(-A.oy*55-A.vy*5.5)*dt;A.ox+=A.vx*dt;A.oy+=A.vy*dt;A.g=Math.max(0,A.g-dt*1.6);
  }
  fx.clearRect(0,0,HW,HH);fx.lineWidth=1;
  for(var b=0;b<2;b++){
    fx.strokeStyle='rgba('+INK+','+(0.06+b*0.1).toFixed(3)+')';fx.beginPath();
    for(i=0;i<ed.length;i++){A=at[ed[i][0]];B=at[ed[i][1]];if(((A.n+B.n)/2<0.55?0:1)!==b)continue;fx.moveTo(A.sx+A.ox,A.sy+A.oy);fx.lineTo(B.sx+B.ox,B.sy+B.oy);}
    fx.stroke();
  }
  if(!reduce)for(i=0;i<pulses.length;i++){
    var p=pulses[i];p.u+=dt*1.4;
    if(p.u>=1){p.u=0;var prev=p.a;p.a=p.b;at[p.a].g=Math.max(at[p.a].g,0.8);var nb=at[p.a].nb;p.b=nb[Math.floor(Math.random()*nb.length)];if(p.b===prev&&nb.length>1)p.b=nb[(nb.indexOf(prev)+1)%nb.length];}
    A=at[p.a];B=at[p.b];var ax=A.sx+A.ox,ay=A.sy+A.oy,qx=ax+(B.sx+B.ox-ax)*p.u,qy=ay+(B.sy+B.oy-ay)*p.u;
    fx.strokeStyle='rgba('+ACC+',0.85)';fx.lineWidth=1.5;fx.beginPath();fx.moveTo(ax,ay);fx.lineTo(qx,qy);fx.stroke();
  }
  for(i=0;i<at.length;i++){
    A=at[i];fx.fillStyle='rgba('+INK+','+(0.22+0.6*A.n).toFixed(3)+')';fx.beginPath();fx.arc(A.sx+A.ox,A.sy+A.oy,(1+1.2*A.n)*A.sc,0,6.2832);fx.fill();
    if(A.g>0.03){fx.fillStyle='rgba('+ACC+','+(A.g*0.9).toFixed(3)+')';fx.beginPath();fx.arc(A.sx+A.ox,A.sy+A.oy,2.2+A.g*4.5,0,6.2832);fx.fill();}
  }
}
new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(hero);
var rz2=0;addEventListener('resize',function(){cancelAnimationFrame(rz2);rz2=requestAnimationFrame(build);});
build();requestAnimationFrame(frame);
})();
