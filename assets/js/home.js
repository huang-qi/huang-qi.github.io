(function(){
'use strict';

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

/* The overview stays readable with no JS. Deep links open the corresponding methods. */
var areas=$$('details.topic');
function openArea(){
  var area=areas.find(function(d){return '#'+d.id===location.hash;});
  if(area){
    area.open=true;
    area.scrollIntoView({behavior:'instant',block:'start'});
  }
}
areas.forEach(function(area){
  area.querySelector('summary').addEventListener('click',function(){
    var expanding=!area.open;
    history.replaceState(history.state,'',expanding?'#'+area.id:'#research');
    requestAnimationFrame(function(){
      if(area.getBoundingClientRect().top<nav.offsetHeight)area.scrollIntoView({block:'start',behavior:'instant'});
    });
  });
});
window.addEventListener('load',openArea);
window.addEventListener('hashchange',openArea);

var viewer=document.querySelector('.figure-view');
if(typeof viewer.showModal==='function'){
  $$('.paper-plate').forEach(function(a){
    a.addEventListener('click',function(event){
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      viewer.querySelector('img').src=a.href;
      viewer.querySelector('img').alt=a.querySelector('img').alt;
      viewer.querySelector('a').href=a.href;
      viewer.querySelector('#figure-label').textContent=a.getAttribute('aria-label').replace(/^(放大查看|Enlarge) /,'');
      viewer.showModal();
    });
  });
  viewer.addEventListener('click',function(event){if(event.target===viewer)viewer.close();});
}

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
// Paths pair text or figures with modeling, graph retrieval or corpus generation.
setupDG('dg-data',[
  ['sources','entities','nm ng nt',{si:[0,2]}],['sources','figures','fm fg ft',{si:[1,2]}],
  ['entities','align','nm ng nt',{di:[0,2]}],['figures','align','fm fg ft',{di:[1,2]}],
  ['align','structured','nm fm',{si:[0,3]}],['align','graph','ng fg',{si:[1,3]}],
  ['align','synthetic','nt ft',{si:[2,3]}]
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
function readingAnchor(){
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-3)return 'contact';
  var line=Math.min(320,innerHeight*.38);
  var section=secs.filter(function(s){return s.getBoundingClientRect().top<=line;}).pop();
  if(!section||section.id==='top')return '';
  if(section.id==='research'){
    var expanded=areas.find(function(d){return d.open;});
    if(expanded)return expanded.id;
  }
  if(section.id==='publications'&&section.getBoundingClientRect().top<0){
    var paper=papers.find(function(p){var box=p.getBoundingClientRect();return box.top<=line&&box.bottom>line;});
    if(paper)return paper.id;
  }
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

(function(){
/* Positions are in image coordinates. The three tracks share one waterline. */
var estuary=(function(){
  const edges=[[0,0.748,0.05388,0.748,0.050513,0.76325,0.11225,0.76325],[0.11225,0.76325,0.217929,0.76325,0.211324,0.633571,0.332414,0.633571],[0.332414,0.633571,0.428384,0.633571,0.422386,0.553636,0.532351,0.553636],[0.532351,0.553636,0.624295,0.553636,0.618549,0.3595,0.723902,0.3595],[0.723902,0.3595,0.819329,0.3595,0.813365,0.3215,0.922708,0.3215],[0.922708,0.3215,1.026275,0.3215,1.019802,0.304333,1.138473,0.304333]];
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const mix=(a,b,x)=>a+(b-a)*x;
  const end=4.7;
  function phases(time){
    const p=clamp((time-2.55)/1.75);
    return {open:p<.5?8*p**4:1-8*(1-p)**4,
      paper:smooth(time/.42),signature:smooth((time-.33)/.53),
      lift:smooth((time-2.42)/.86),name:smooth((time-3.08)/.72),
      role:smooth((time-3.40)/.66),links:smooth((time-3.62)/.62),
      nav:smooth((time-3.70)/.57),down:smooth((time-3.93)/.60)};
  }
  function layout(w,h,portrait){
    const rail=w*(w<701?.036:.063);
    const panel=w*(w/h<.76?.26:.283);
    const y=.748*h;
    const ratio=portrait?941/1672:1585/992;
    const width=Math.max(w-rail*2+6,Math.min(h*ratio*1.055,w*(portrait?1.19:1.14)));
    const height=Math.max(h*1.055,width/ratio);
    const start=panel+.046*w-width*(portrait?.189:.244);
    const rest=Math.max(w-rail-width+1,Math.min(rail-1,(w-width)*.53,w-rail-width*(portrait?.902:.894)));
    return {rail,panel,y,width,height,start,rest,sy:y-height*(portrait?.736:.755)};
  }
  function curve(c,t){
    const m=1-t;
    return [c[0]*m*m*m+3*c[2]*m*m*t+3*c[4]*m*t*t+c[6]*t*t*t,
            c[1]*m*m*m+3*c[3]*m*m*t+3*c[5]*m*t*t+c[7]*t*t*t];
  }
  function beam(g,x,y,r,strength){
    if(strength<=0)return;
    g.save();g.globalAlpha*=strength;
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'rgba(255,255,239,.98)');light.addColorStop(.12,'rgba(255,231,166,.99)');
    light.addColorStop(.3,'rgba(255,171,80,.57)');light.addColorStop(1,'rgba(255,150,61,0)');
    g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);
    g.fillStyle='#fffef4';g.beginPath();g.arc(x,y,Math.max(2.1,r*.117),0,Math.PI*2);g.fill();
    g.restore();
  }
  function draw(g,w,h,photos,time,portrait){
    const {open,paper}=phases(time);
    const A=layout(w,h,portrait), L=mix(A.panel,A.rail,open), R=w-L;
    const width=A.panel,drift=w*(portrait?.018:.04)*(1-smooth(time/3.1));
    const center=mix(A.start+drift,A.rest,open);
    const limit=Math.min(1.15,Math.max(.6,h/820));
    const surface=photos.river;
    g.fillStyle='#f4e8d5';g.fillRect(0,0,w,h);
    g.save();g.globalAlpha=.54+paper*.46;
    g.drawImage(surface,center,A.sy,A.width,A.height);
    const leHeight=Math.max(h*1.09,width*1.875);
    const leWidth=leHeight*941/1672;
    const x0=L-leWidth*.951,y0=A.y-leHeight*.726;
    g.save();g.beginPath();g.rect(0,0,L+.4,h);g.clip();
    g.drawImage(photos.wafer,x0,y0,leWidth,leHeight);g.restore();
    g.drawImage(photos.network,R,0,width,h);
    g.lineWidth=.75;g.strokeStyle='rgba(45,47,39,.28)';
    g.beginPath();g.moveTo(L,0);g.lineTo(L,h);g.moveTo(R,0);g.lineTo(R,h);g.stroke();
    if(time<4.2){
      const bow=center+A.width*(portrait?.18:.244),stern=center+A.width*(portrait?.48:.415);
      // Travel with the ferry, from the neural network to the wake, bow and wafer.
      const start=.12, wakeAt=1.04, waferAt=1.75, finish=2.44, networkTime=1.03;
      function track(t){
        let x,y;
        if(t<wakeAt){
          const layer=clamp((wakeAt-t)/networkTime)*edges.length;
          const k=Math.min(edges.length-1,Math.floor(layer));
          const q=curve(edges[k],layer-k);
          x=R+width*q[0];y=h*q[1];
        }else if(t<waferAt){
          x=mix(R,L,(t-wakeAt)/(waferAt-wakeAt));
          const v=clamp((x-bow)/(stern-bow));
          y=A.y+Math.sin(v*Math.PI)*h*.013+Math.sin(v*2*Math.PI)*h*.002;
          if(x>stern)y+=Math.sin(Math.PI*(x-stern)/(R-stern))*1.4;
        }else{
          x=L-width*(t-waferAt)/(finish-waferAt);y=A.y-(L-x)*.625;
        }
        return [x,y];
      }
      // The silver line lingers across both seams before the three prints separate.
      const luminous=smooth((time-start)/.28)*(1-smooth((time-2.55)/1.15));
      if(luminous>0){
        g.save();
        g.lineCap='round';
        const stop=Math.min(finish,time);
        for(const [ink,size] of [['rgba(238,133,49,.36)',4.5],['rgba(255,251,216,.92)',1.65]]){
          g.globalAlpha*=luminous;
          g.strokeStyle=ink;g.lineWidth=size*limit;g.beginPath();
          g.moveTo(...track(start));
          for(let i=1;i<=360;i++)g.lineTo(...track(mix(start,stop,i/360)));
          g.stroke();
        }
        g.restore();
      }
      const focus=smooth((time-.06)/.12)*(1-smooth((time-finish)/.15));
      if(focus>0){
        for(let i=0;i<26;i++){
          const t=time-.23+.23*i/26,a=track(t),b=track(t+.23/26);
          const gain=i/26*focus;
          g.lineCap='round';
          g.lineWidth=(3.8+2*gain)*limit;
          g.strokeStyle='rgba(235,112,34,'+gain*.81+')';g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
          g.lineWidth=(1.3+1.2*gain)*limit;g.strokeStyle='rgba(255,254,215,'+gain+')';g.stroke();
        }
        const [x,y]=track(time);beam(g,x,y,33*limit,focus);
      }
      for(let k=0;k<edges.length-1;k++){
        const c=edges[k],t0=wakeAt-networkTime*(k+1)/edges.length;
        const f=clamp((time-t0)/.48);
        if(f<=0||f>=1)continue;
        let x=R+width*c[6],y=h*c[7];
        g.save();g.beginPath();g.rect(R,0,width,h);g.clip();g.globalAlpha*=1-f;
        g.strokeStyle='#fffceb';g.lineWidth=1.7*limit;
        g.beginPath();g.arc(x,y,(12+42*f)*limit,0,Math.PI*2);g.stroke();beam(g,x,y,23*limit,1-f);g.restore();
      }
    }
    if(time<end){
      // Short glints on the water, kept below the ferry and horizon.
      for(let i=1;i<=190;i++){
        const u=(i*.61803399)%1,v=(i*.38197+i*i*.06251)%1;
        const pos=center+A.width*u;
        if(pos<L+2||pos>R-2)continue;
        const y=A.y+h*(.028+v*.245);
        const a=Math.pow(.5+.5*Math.sin(time*5+21*i),13)*smooth(time/.5)*(1-smooth((time-3.65)/1));
        if(a<.05)continue;
        g.fillStyle='rgba(255,252,216,'+a*.95+')';
        g.fillRect(pos,y,(2+6*v)*limit,1.3*limit);
      }
    }
    g.restore();
  }
  return {draw,phases,end};
})();
(function(){
  const area=document.querySelector('#top'),sky=area.querySelector('.estuary'),ctx=sky.getContext('2d',{alpha:false});
  const layer=document.documentElement,button=area.querySelector('.replay');
  const photos={river:area.querySelector('.river'),wafer:area.querySelector('.wafer'),network:area.querySelector('.network')};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=false,raf=0,ready=false,started=0,entered=false;
  let width=0,height=0;
  function measure(){
    const w=area.clientWidth,h=area.clientHeight,d=Math.min(devicePixelRatio||1,2,2700/w);
    if(width===w&&height===h)return;
    width=w;height=h;sky.width=Math.round(w*d);sky.height=Math.round(h*d);
    ctx.setTransform(sky.width/w,0,0,sky.height/h,0,0);
  }
  function render(t){
    if(!ready||!Object.values(photos).every(img=>img.naturalWidth))return;
    estuary.draw(ctx,width,height,photos,t,photos.river.naturalHeight>photos.river.naturalWidth);
    const s=estuary.phases(t);
    for(const name of ['signature','lift','name','role','links','nav','down'])layer.style.setProperty('--'+name,s[name]);
    layer.classList.add('painted');
  }
  function stop(){
    cancelAnimationFrame(raf);playing=false;
    if(ready)render(estuary.end);
    layer.classList.remove('intro');
  }
  function tick(now){
    if(!started)started=now;
    const t=(now-started)/1000;
    if(t>=estuary.end){stop();return}
    render(t);raf=requestAnimationFrame(tick);
  }
  function play(){
    if(!ready)return;
    cancelAnimationFrame(raf);
    if(scrollY>4)window.scrollTo({top:0,behavior:'instant'});
    layer.classList.add('intro');
    started=0;playing=true;measure();render(0);raf=requestAnimationFrame(tick);
  }
  function resize(){
    measure();
    if(!Object.values(photos).every(img=>img.complete&&img.naturalWidth))return;
    ready=true;
    if(!entered){
      entered=true;
      if(layer.classList.contains('intro')&&!motion.matches&&scrollY<4){play();return}
    }
    if(!playing)stop();
  }
  Object.values(photos).forEach(img=>{
    img.addEventListener('load',resize);
    img.addEventListener('error',()=>{ready=false;layer.classList.remove('intro','painted')});
  });
  button.addEventListener('click',play);
  addEventListener('scroll',()=>{if(playing&&scrollY>4)stop()},{passive:true});
  addEventListener('resize',resize);
  addEventListener('pageshow',e=>{if(e.persisted)stop()});
  document.addEventListener('focusin',e=>{if(playing&&e.target!==button)stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
  if(motion.addEventListener)motion.addEventListener('change',()=>{if(motion.matches)stop()});
  resize();
})();
})();
