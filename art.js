const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
const fmt=(n,d=1)=>(n??0).toLocaleString('pt-BR',{maximumFractionDigits:d});
const pc=n=>fmt(100*n,0)+'%';
const esc=t=>String(t).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
function icon(id,n=20){
 let path={
  chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V9',
  settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  target:'M2 12h4m12 0h4M12 2v4m0 12v4M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0M10.5 12a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0',
  mute:'M11 4 6 9H3v6h3l5 5zM16 9l6 6m0-6-6 6',sound:'M11 4 6 9H3v6h3l5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  full:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  fx:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',film:'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4',
  help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 5.2 2c-1.2 1.1-2.2 1.3-2.2 3M12 17v.25',
  pause:'M6 5h3v14H6zM15 5h3v14h-3z',play:'M6 4l13 8-13 8z',next:'M5 5l10 7L5 19zM19 5v14',
  down:'m5 9 7 7 7-7',close:'M5 5l14 14M19 5 5 19',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',right:'M5 12h14m-6-6 6 6-6 6',
  dice:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM7 7v.5m10 9v.5M12 12v.5M7 16.5v.5M17 7v.5',
  remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  replay:'M3 12A9 9 0 1 1 6 19m-3-7V5m0 7h7'
 }[id];
 return '<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="'+(['play','pause','next'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
}
all('i[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
const tones=[['#fe6760','#bd3e57','#ffaca1'],['#53c9ff','#3576cf','#aaeeff'],['#c18afe','#8a52ce','#e9bcff'],['#ffc044','#e67e2d','#ffea93'],['#ff88b8','#cc457e','#ffc5d2'],['#43d6ae','#229481','#9bffe0'],['#f68549','#c94d3e','#ffd190'],['#f6edcb','#b4918f','#fffcf2'],['#8ca0fa','#5e5cc6','#c5d2ff'],['#f0df4e','#bb852d','#ffff94']];
const avatars=new Map();
function actor(c,x,y,tone,walk=0,dir=1,blink=false){
 const n=tone*32+walk*4+(dir>0?2:0)+(blink?1:0);
 if(!avatars.has(n)){
   let a=document.createElement('canvas');a.width=24;a.height=25;
   let g=a.getContext('2d'),[b,d,l]=tones[tone],ink='#35283b',brown='#683b3a';
   const R=(u,v,w,h,k)=>{g.fillStyle=k;g.fillRect(u+12,23+v,w,h)};
   R(-8,-2,16,3,'#132b3040');R(-5,-1,10,2,'#132b3055');
   let stride=walk===1?2:walk===3?-2:0;
   for(let s of [-1,1]){
     let u=s*4-2,v=max0(s*stride);
     R(u,-5-v,5,5,ink);R(u+1,-4-v,3,3,brown);R(u+1,-2-v,3,1,'#d9864e')
   }
   g.translate(0,stride?-1:0);
   R(-5,-10,11,8,ink);R(-4,-8,9,5,d);R(-3,-8,6,4,b);
   R(-7,-8,14,3,ink);R(-6,-7,12,2,brown);R(-6,-8,12,1,'#ffd484');
   R(-3,-19,7,2,ink);R(-5,-18,11,3,ink);R(-7,-17,15,9,ink);R(-8,-15,17,6,ink);R(-6,-14,13,7,ink);
   R(-3,-18,7,10,b);R(-5,-17,11,9,d);R(-6,-16,13,7,d);R(-7,-15,15,5,d);
   R(-5,-17,10,7,b);R(-6,-16,12,6,b);R(-7,-14,13,4,b);
   R(-4,-17,5,1,l);R(-6,-16,3,2,l);R(-6,-15,2,1,'#fff5d3');
   let face=dir>0?1:-1;
   R(-4+face,-14,10,5,ink);R(-5+face,-13,12,3,ink);
   R(-3+face,-14,8,5,'#ffda99');R(-4+face,-13,10,3,'#ffda99');
   R(-3+face,-10,8,1,'#eaa373');
   for(let v of [-2,3]){
      R(v+face,-13+(blink?2:0),1,blink?1:3,'#30223b');
      if(!blink)R(v+face,-13,1,1,'#3f3251')
   }
   R(-6,-8,12,1,l);
   R(-7,-7,3,3,ink);R(-6,-7,2,2,'#ffc586');R(5,-7,3,3,ink);R(5,-7,2,2,'#ffc586');
   // Pequenos brotos acompanham o passo.
   R(0,-21,1,3,'#343130');R(-3,-22,3,2,'#39482c');R(-2,-21,2,1,'#9fe05d');R(1,-22,3,2,'#39572c');R(2,-23,3,2,'#446031');R(1,-21,3,1,'#81b946');R(2,-22,2,1,'#c3e955');
   avatars.set(n,a)
 }
 c.drawImage(avatars.get(n),round(x)-12,round(y)-23);
}
function max0(x){return Math.max(0,x)}
function pixelMark(c,type){
 const A=(t,x,y)=>Art.draw(c,t,x,y,0,1,1);
 const R=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const plot=(q,colors,x=0,y=0,size=1)=>q.forEach((l,a)=>[...l].forEach((z,b)=>{if(colors[z])R(x+b*size,y+a*size,size,size,colors[z])}));
 if(type==='brand'){
  for(let j=0;j<22;j++){let d=round(Math.sqrt(121-(j-11)**2));R(24-d,2+j,d*2+1,1,j<10?'#ffe181':'#ffa950')}
  for(let j=0;j<21;j++){
    let d=round(j*.88),x=18;
    R(x-d,8+j,2*d+1,1,'#497c78');R(x-d,8+j,d,1,'#91c891');
    if(j<7)R(x-d,8+j,2*d+1,1,'#fff6d2')
  }
  for(let j of [6,7])R(18-j,9+j,4,1,'#fff6d2');
  for(let [x,y] of [[34,15],[27,18],[12,19],[7,14],[38,20]]){
    R(x-1,y+10,3,6,'#ac6f46');
    for(let k=0;k<3;k++)for(let n=0;n<6;n++){
      let d=round(n*.75+k*.5);R(x-d,y+k*4+n,2*d+1,1,['#83cf70','#529e61','#267660'][k]);R(x+1,y+k*4+n,d,1,['#59a762','#378360','#246250'][k])
    }
  }
  R(6,30,33,2,'#498f52');R(12,32,19,1,'#78b455');R(18,28,8,2,'#fbcc68');R(21,30,7,2,'#fbcc68');R(19,32,6,1,'#ffe495')
 }else if(type==='sun'){
  for(let j=0;j<8;j++){let a=j*.7854;R(round(9+8*Math.cos(a)),round(9+8*Math.sin(a)),2,2,'#ffd661')}
  for(let j=0;j<12;j++){let d=round(Math.sqrt(36-(j-5.5)**2));R(10-d,4+j,d*2,1,j>8?'#f69440':'#ffcb44');if(j>0&&j<9)R(11-d,4+j,d*2-3,1,'#ffe367')}
  R(7,6,3,2,'#fff7b1')
 }else if(type==='agent'){actor(c,10,28,1);actor(c,23,29,3)}
 else if(type==='apple'||type==='fruit'||type==='eat'){
   plot(['.........oo.....','.......boogggo..','......obogllgo..','.......b.ggo....','...ooo.oooooo...','..olllrrrrrrro..','.olwwlrrrtrrtro.','.olwlrrrttttrro.','.ollrrrttttttro.','.orrrrtttttttdo.','..orttttttttdo..','..otttttttdddo..','...otttdddddo...','....oddooddo....','.....oo..oo.....'],{o:'#281c29',b:'#965633',g:'#52ad44',l:'#ff8680',r:'#fb5341',t:'#dd303a',d:'#9f2735',w:'#fff5c4'},0,0,2);
   R(18,4,6,2,'#a6e34c')
 }else if(type==='wood'||type==='cut'){c.save();c.scale(2,2);A('log',6,15);A('log',10,14);A('log',8,10);c.restore()}
 else if(type==='tool'){c.save();c.scale(2.5,2.5);A('tool',6,11);c.restore()}
 else if(type==='cave'){c.save();c.scale(.76,.76);A(type,21,36);c.restore()}
 else if(type==='fire'){A('fire',16,30)}
 else if(type==='store'||type==='take'){c.save();c.scale(2,2);A('log',6,15);A('log',10,14);c.restore()}
 else if(type==='raid'||type==='betray'){plot(['....yy..','...ywy..','..ywy...','.ywwyyy.','.yyywy..','...yy...','..yy....','..y.....'],{y:'#ff8a70',w:'#ffdb77'},0,0,4)}
 else if(type==='guard'){plot(['...yy...','.yywyyy.','.ybwbby.','.ybwbby.','.ybbbby.','..ybby..','...yy...'],{y:'#ffce68',w:'#fff7cc',b:'#728bed'},0,0,4)}
 else if(typeof Props!=='undefined'&&Props.icon(type==='token'?'credit':type==='grain'?'grain':type)){c.drawImage(Props.icon(type==='token'?'credit':type),0,0)}
 else{plot(['.rr..rr.','rwwrrllr','rwlllllr','rllllllr','.rllllr.','..rllr..','...rr...'],{r:'#ea617b',l:'#ff8c8c',w:'#ffcec3'},0,2,4)}
}
const marks=new Map();
function mark(type){
 if(!marks.has(type)){let c=document.createElement('canvas');c.width=c.height=32;pixelMark(c.getContext('2d'),type);marks.set(type,c.toDataURL())}
 return '<img width="22" height="22" style="image-rendering:pixelated" alt="" src="'+marks.get(type)+'">'
}
pixelMark($('logo').getContext('2d'),'brand');pixelMark($('sun').getContext('2d'),'sun');$('download').hidden=location.protocol==='file:';

