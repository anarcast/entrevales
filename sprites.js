// Atlas procedural em pixels. A origem de cada desenho é o ponto de contato com o chão.
const Art = (() => {
  const cache = new Map(), colors=Object.create(null), W=64, H=76, X=30, Y=68, round=Math.round;
  const ink='#302634', bark=['#402431','#673538','#8f4a33','#b36334','#da863e','#ffc468','#ffe492'];
  const oak=[
    ['#163d32','#155337','#267338','#459535','#69b53c','#96ce3f','#bbe546','#e4f36e'],
    ['#173b34','#115437','#1e713b','#33953e','#53b543','#7fd442','#b0e851','#e2f57a'],
    ['#193c30','#1d5431','#397635','#609332','#8db536','#b3ce39','#d3e34d','#fff47c']
  ];
  const pine=[
    ['#173334','#135048','#1b6c54','#238956','#39a35e','#66bf62','#b2db65','#e1ef81'],
    ['#17343b','#104945','#176257','#188169','#309c70','#59b87b','#8ad47f','#cdf28c'],
    ['#1a3636','#154c3f','#1d643e','#2b8643','#4ea048','#73bc4d','#b7da5b','#eeed70']
  ];
  const stone=[
    ['#292538','#3e394a','#595565','#817c7d','#aaa292','#d5c3a4','#f7dcad'],
    ['#282739','#3b4153','#565f70','#797f89','#a7ada8','#ced2b9','#f6e9cc'],
    ['#2e2632','#45343d','#6d5050','#90706a','#b4967d','#e1c097','#f7d8a0']
  ];
  const grass=oak[0];
  function paint(type,variant,frame,amount) {
    let seed=(variant*18743+37249)>>>0;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const R=(a,b)=>a+Math.floor(rand()*(b-a+1));
    const canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
    let pixels=Array(W*H), shadows=[];
    function p(x,y,c){x=X+round(x);y=Y-round(y);if(x>=0&&x<W&&y>=0&&y<H)pixels[x+y*W]=c}
    function box(x,y,w,h,c){
      for(let j=0;j<h;j++) for(let i=0;i<w;i++) p(x+i,y+j,c)
    }
    function line(x,y,u,v,c){
      let n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=n;i++)p(x+(u-x)*i/n,y+(v-y)*i/n,c)
    }
    function oval(x,y,w,h,c){
      for(let i=-h;i<=h;i++){
        const s=Math.floor((w+.45)*Math.sqrt(1-(i/(h+.38))**2)); box(x-s,y+i,2*s+1,1,c)
      }
    }
    function poly(c,...v){
      let low=99,high=-99;
      for(let i=1;i<v.length;i+=2){low=Math.min(low,v[i]);high=Math.max(high,v[i])}
      for(let y=low;y<=high;y++){
        const cuts=[];
        for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
          let a=v[i+1],b=v[j+1];
          if((a>y)!=(b>y))cuts.push(v[i]+(v[j]-v[i])*(y-a)/(b-a))
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i<cuts.length;i+=2){
          for(let x=Math.ceil(cuts[i]);x<=cuts[i+1];x++)p(x,y,c)
        }
      }
      for(let i=0,j=v.length-2;i<v.length;j=i,i+=2)line(v[i],v[i+1],v[j],v[j+1],c)
    }
    const shade=(w,h,d=1)=>{shadows.push([d,0,w,h,.20],[1,0,round(w*.57),Math.max(1,h-1),.22])};
    function sprig(x,y,size=3,k=grass){
      for(let i=-1;i<=1;i++) {
        let h=R(1,size), dx=i*R(1,2);
        line(x+i,y,x+dx+i,y+h,k[2]); line(x+i,y+1,x+dx+i,y+h+1,k[5]);p(x+dx+i,y+h+1,k[6])
      }
      box(x-1,y,3,1,k[3])
    }
    function trunk(w,h,fork=false) {
      const k=bark;
      poly(k[0], -w-3,0, -w,4,-w,h,w,h,w,4,w+3,0,w,0,w-2,1,0,-1,-w,1);
      poly(k[2],-w-2,1,-w,4,-w+1,h,w-1,h,w-1,4,w+1,1,w-1,2,0,0,-w+1,2);
      line(-w+1,3,-w+1,h-1,k[4]);line(-w+1,4,-w-2,1,k[4]);
      line(-w+2,4,-w+2,8,k[3]);line(0,1,0,5,k[4]);line(1,7,1,h,k[1]);
      line(w,2,w+1,1,k[3]); line(w-1,4,w-1,9,k[1]);
      line(-w,1,-w+1,3,k[1]);p(-1,2,k[1]);p(-1,3,k[1]);
      if(fork) for(let d of [-1,1]){
        const y=7+(d>0?2:0);
        poly(k[0],d*2,y+1,d*6,y+3,d*10,y+10,d*6,y+9,d*2,y+5);
        poly(k[2],d*2,y+2,d*6,y+4,d*8,y+8,d*3,y+5);
        line(d*3,y+4,d*7,y+8,k[3]);
      }
      sprig(-w-2,0,2); if(variant%3) sprig(w+1,0,2);
    }
    // Desenha grupos de folhas com bordas irregulares, sombra e reflexos.
    function crown(x,y,w,h,k,light=0){
      const col=v=>k[Math.max(1,Math.min(7,v+light))];
      for(let j=-h;j<=h;j++){
        let d=Math.round(w*Math.sqrt(1-(j/(h+.32))**2)),left=-d+R(-1,0),right=d+R(0,1);
        for(let i=left;i<=right;i++){
          let f=1-((i/w+.28)**2+(j/h-.55)**2)*.72-.24*(i/w);
          let l=f<-.45?1:f<-.08?2:f<.35?3:f<.78?4:5;
          if(j<=-h+1)l-=1;
          p(x+i,y+j,col(l));
        }
      }
      for(let n=0;n<w*h*.47;n++){
        let a=rand()*6.28,r=Math.sqrt(rand()),i=round(w*r*Math.cos(a)),j=round(h*r*Math.sin(a));
        let f=1-((i/w+.28)**2+(j/h-.55)**2)*.72-.24*(i/w);
        let l=(f<-.45?1:f<-.08?2:f<.35?3:f<.78?4:5)+R(-1,1);
        let s=R(1,3),u=x+i,v=y+j;
        box(u,v,s,1,col(l));
        if(s>1)box(u+R(-1,1),v+1,s-1,1,col(l+1));
        if(l>4 && rand()<.4)p(u-1,v,col(l+1));
      }
      for(let n=0;n<w*.5;n++){
        let a=rand()*Math.PI, i=round((w+1)*Math.cos(a)), j=-round(h*Math.sin(a));
        box(x+i,y+j,2,1,col(2));p(x+i+1,y+j-1,col(1));p(x+i-1,y+j+1,col(3));
      }
      for(let n=0;n<w*.33;n++){
        let u=x+R(-w+1,round(w/2)),v=y+R(1,h-1);
        box(u,v,2,1,col(5));box(u+1,v+1,2,1,col(6))
      }
    }
    function fruit(x,y) {
      p(x,y+2,ink);p(x-1,y+3,ink);
      box(x+1,y+2,2,1,'#295024');box(x+1,y+3,2,1,'#ddfa58');
      box(x-2,y-1,5,3,'#822536');box(x-1,y-2,3,1,'#682336');
      box(x-1,y-1,3,3,'#de3530');box(x-1,y,2,2,'#ff6035');
      p(x-1,y+1,'#ffedac');p(x+1,y-1,'#bf2038')
    }
    function tree(){
      const k=oak[[0,1,0,2,1,0][variant%6]], t=variant%3-1;
      shade(17,4,4);trunk(4,21,true);
      oval(0,26+t,16,12,k[1]);
      const layers=[
        [-4,19,8,6,-1],[6,21,9,7,-1],[12,26,7,7,0],
        [-11,22,8,7,0],[-7,28,10,8,0],[3,26,8,7,0],
        [8,33,9,8,0],[-10,34,8,7,0],[1,35,9,7,0],
        [-2,40,9,6,1]
      ];
      let flip=variant%2?-1:1;
      for(const [u,v,w,h,l] of layers){
        let x=u*flip+R(-1,1),y=v+R(-1,1)+round(t*(v-17)/9);
        crown(x,y,w+R(-1,1),h,k,l-(x>7?1:0));
      }
      const positions=[[-8,30],[10,24],[2,37],[-12,21],[3,27],[11,34],[0,19]];
      for(let i=0;i<amount;i++){
        const [x,y]=positions[i]; fruit(x*flip+R(-1,1),y+R(-1,1)+round(t*(y-17)/9))
      }
    }
    function conifer(){
      const k=pine[[0,1,2,1,0,1][variant%6]],size=[1,.85,1.08,.94,1.025,.90][variant%6];
      shade(round(16*size),4,4);trunk(3,16);
      function tier(mid,b,w,h,l){
        const col=n=>k[Math.max(0,Math.min(7,n+l))];
        const top=b+h;
        for(let j=0;j<=h;j++){
          const v=j/h, r=w*(1-v)**1.30*Math.min(1,.34+.09*j);
          for(let i=-round(r);i<=round(r);i++){
            let c=(i<-.48*r?4:i<-.12*r?3:i<.52*r?2:1);
            if(j<4)c-=1;
            p(mid+i,b+j,col(c))
          }
        }
        const steps=round(w/4);
        for(let j=steps;j>=0;j--) {
          for(let d of [-1,1]){
            if(j===0&&d===1)continue;
            const i=round(w*j/steps),f=j/steps;
            let x=mid+i*d+R(-1,1), y=b+round(6*f*f)+R(-3,-1), u=mid+round(i*.33)*d,v=b+round(h*.68);
            if(j===steps)y--;
            let c=j===0?3:d===-1?4:2;
            if(j===0)d=R(-1,1)||1;
            poly(col(0),x+d,y,x-3*d,y+1,x-5*d,y+4,u,v, x,y+3,x+2*d,y+3);
            poly(col(c-2),x+d,y+1,x-2*d,y+1,x-5*d,y+5,u,v,u+d,v, x,y+3,x+2*d,y+3);
            poly(col(c-1),x,y+2,x-3*d,y+3,u,v,u+d,v, x-d,y+4,x+d,y+3);
            poly(col(c),x-d,y+4,x-3*d,y+4,u,v,u+d,v,x,y+5,x+d,y+5);
            line(x-d,y+5,x-3*d,y+7,col(c+1));
            if(rand()>.4){p(x-d,y+6,col(c+2));p(x-2*d,y+6,col(c+1))}
            line(x-2*d,y+3,x-3*d,y+4,col(c));
            if(rand()>.4)p(x-3*d,y+3,col(c+1));
            if(j===steps){
              line(x-d,y+2,x+2*d,y+1,col(c-1));
              line(x,y+3,x+2*d,y+2,col(c));
              p(x+3*d,y+2,col(c));p(x+d,y+3,col(c+1));
            }
            if(d===-1 && j>0) {
              p(x-d,y+6,col(c+1));p(x-d,y+7,col(c+1));p(x-2*d,y+7,col(c+2));
              p(x-3*d,y+8,col(c+1));
            }
          }
        }
        poly(col(3),mid,top,mid+2,top-4,mid,top-3,mid+1,top-6,mid-2,top-5);
        line(mid,top,mid-1,top-4,col(4));line(mid,top-4,mid-2,top-6,col(5));
        line(mid,top-1,mid-2,top-4,col(5));p(mid,top-2,col(6));
      }
      const levels=[[12,16,22,0],[22,13,19,0],[31,9,17,0],[40,5,18,1]];
      for(let [b,w,h,l] of levels)tier(R(-1,1),round(b*size),round(w*size)+R(-1,1),round(h*size),l)
    }
    function rock(x,y,w,h,k=stone[0]){
      const u=Math.max(1,round(w*.6)),a=round(h*.6),b=round(h*.35);
      poly(k[0],x-w,y+1,x-w,y+a,x-u,y+h,x+u-1,y+h,x+w,y+a-1,x+w,y+1,x+w-2,y,x-u,y);
      poly(k[2],x-w+1,y+1,x-w+1,y+a,x-u,y+h-1,x+u-1,y+h-1,x+w-1,y+a-1,x+w-1,y+1,x+w-2,y+1);
      poly(k[3],x-w+1,y+1,x-w+1,y+a,x-u,y+h-1,x+u-1,y+h-1,x+1,y+a,x-1,y+1);
      poly(k[4],x-w+1,y+2,x-w+1,y+a,x-u,y+h-1,x+u-1,y+h-1,x+u-2,y+a+1,x-u,y+a);
      line(x-w+1,y+a,x-u,y+h-1,k[5]);line(x-u,y+h-1,x+1,y+h-1,k[5]);p(x-u,y+h-1,k[6]);
      line(x+w-1,y+1,x+u,y+1,k[1]); if(w>5){box(x+1,y+b+1,2,1,k[2]);p(x+3,y+b,k[1]);p(x-2,y+b,k[4])}
    }
    function cavern(){
      const k=stone[variant%3],h=variant%2,offset=variant%3-1;
      shade(20,4);
      poly(k[1],-17,1,-15,12,-11,19,-4,24,7,23,15,15,17,1);
      rock(-5+offset,14,9,9+h,k); rock(5+offset,11,9,11+h,k);
      rock(-11,5,6,13+h,k);rock(12,3,6,12,k);
      poly('#211b2d',-10,1,-10,11,-6,16,5,16,10,11,10,1);
      poly('#140f21',-7,2,-7,10,-4,14,3,14,7,10,7,2);
      for(let j=0;j<2;j++){
        const d=j===0?1:-1;
        rock(d*11,1,4,7,k);rock(d*11,7,4,6,k);rock(d*8,12,5,6,k);
      }
      rock(offset,15,6,6+h,k);
      rock(-16,0,4,6,k);rock(15,0,5,5,k);
      rock(18,-1,2,3,k);rock(-12,-1,3,3,k);
      poly('#573540',-7,1,-5,3,5,3,7,1);
      line(-6,1,5,1,'#8d5550');box(-4,2,3,1,'#75444b');
      for(let j=0;j<3;j++) {
        const k=oak[0],x=[-5,6,-12][j]+offset,y=[22+h,20+h,16][j],w=[7,5,4][j];
        for(let i=-w;i<=w;i++){
          let t=y-round(2.8*(i/w)**2)+R(0,1),a=R(1,3);
          box(x+i,t-a,1,a,k[1]);box(x+i,t-a+1,1,a,k[3]);box(x+i,t,1,R(1,2),k[5]);p(x+i,t+1,k[R(5,7)]);
        }
      }
      sprig(-15,4,3);sprig(16,3,2);sprig(11,0,2);
      if(variant%2){sprig(2,22,2);sprig(-11,0,2)}
      if(amount){
        box(-6,2,5,4,bark[0]);box(-5,3,4,2,bark[3]);box(-5,5,4,1,bark[5]);p(-3,3,bark[1]);p(-3,4,bark[1])
      }
    }
    function camp(){
      shade(12,3);const k=stone[0];
      oval(0,4,10,4,'#592d32');
      for(let [x,y] of [[-4,7],[0,8],[4,7],[8,5],[9,3],[-8,5],[-9,3]])rock(x,y,2,3,k);
      for(const s of [-1,1]) {
        poly(bark[0],-s*6,2,-s*8,4,-s*7,6,s*6,10,s*7,8,s*6,6);
        line(-s*6,5,s*6,9,bark[3]);line(-s*6,4,s*6,8,bark[2]);
        box(-s*6-1,3,3,3,bark[4]);box(-s*6-1,4,2,2,bark[5]);p(-s*6,4,bark[2])
      }
      for(const d of [-1,1]){
        oval(d*6,4,2,2,bark[0]);oval(d*6,4,1,1,bark[5]);p(d*6,4,bark[3]);p(d*6-1,5,bark[6])
      }
      const c=['#a62e2a','#ec4322','#ff7c17','#ffbd24','#fff365','#fffdd8'];
      const shift=t=>[-1,0,1,2,0,-1][(frame+t)%6];
      let a=shift(0),b=shift(2),d=shift(4);
      poly(c[0], -4,5,-7,9,-6,14+a,-4,12,-3,14,-2,18+b,0,21+b,1,17+a,4,13,6,15+d,6,9,3,5);
      poly(c[1], -4,6,-6,9,-6,13+a,-4,11,-2,14+a,-1,17+b,0,20+b,1,16+a,3,12,5,14+d,5,9,3,6);
      poly(c[2], -4,6,-5,9,-5,11+a,-3,10,-1,13,0,17+b,2,12,3,10,4,12+d,4,8,2,6);
      poly(c[3],-3,6,-4,9,-3,8,-2,11+d,0,14+a,1,11,3,10+b,3,7,1,6);
      poly(c[4],-2,6,-3,8,-2,10+a,0,9,1,12+d,2,8,1,6);
      poly(c[5],-1,6,-1,8,0,9+a,1,7,1,6);
      for(let i=0;i<3;i++){
        let n=(frame+2*i)%6,x=[-5,4,2][i]+shift(i),y=16+n*2;
        box(x,y,1,n%2+1,c[n>3?2:4])
      }
      for(let [x,y] of [[-8,1],[8,1],[-5,-1],[5,-1],[0,-2]]){
        rock(x,y,2,3,k);box(x-1,y+2,3,1,'#eb9856');p(x-1,y+2,'#ffd16f')
      }
    }
    function stump(){
      shade(9,2);trunk(4,7);oval(0,7,5,2,bark[0]);oval(0,7,4,1,bark[5]);box(-2,7,4,1,bark[3]);p(0,7,bark[6]);p(-3,8,bark[6])
    }
    function sapling(){
      shade(6,2);box(-1,0,2,9,bark[1]);line(-1,1,-1,8,bark[4]);line(0,5,4,9,bark[2]);line(-1,4,-5,7,bark[2]);
      for(let [x,y,d] of [[-4,6,-1],[3,8,1],[0,9,-1]]){
        poly(grass[3],x,y,x+3*d,y+1,x+4*d,y+3,x+d,y+3,x-d,y+2);
        line(x,y+2,x+3*d,y+3,grass[6]);p(x+d,y+1,grass[5])
      }
      sprig(1,0,2)
    }
    function log(){
      poly(bark[0],-5,1,-5,4,3,7,5,6,5,3,-3,0);
      poly(bark[3],-4,3,-3,5,3,7,5,5,4,3,-2,1);line(-3,5,3,7,bark[4]);line(-1,2,4,4,bark[1]);
      oval(-3,2,2,2,bark[1]);oval(-3,2,1,1,bark[5]);p(-3,2,bark[3]);p(-4,3,bark[6]);p(2,5,bark[2])
    }
    function tool(){
      for(let i=0;i<6;i++){box(i-4,i,2,2,bark[2]);p(i-4,i+1,bark[5])}
      poly(stone[1][1],-2,7,0,9,5,5,3,3);line(-2,7,3,3,stone[1][2]);line(-1,8,4,4,stone[1][4]);line(0,9,5,5,stone[1][5]);line(3,3,5,5,stone[1][3]);p(4,5,stone[1][6])
    }
    let edge=ink;
    switch(type){
      case 'fruit': tree();edge='#1b3c2b';break;
      case 'wood': conifer();edge='#143738';break;
      case 'cave': cavern();break;
      case 'fire': camp();break;
      case 'rock': shade(7,2);rock(-1,0,5+variant%2,7,stone[variant%3]);rock(4,-1,2,3,stone[variant%3]);break;
      case 'bush': shade(9,2);crown(3,5,5,4,oak[variant%3],-1);crown(-2,6,5,5,oak[variant%3]);sprig(3,0,2);edge=grass[0];break;
      case 'stump': stump();break;
      case 'sapling': sapling();edge=grass[0];break;
      case 'log': log();break;
      case 'apple': fruit(0,3);break;
      case 'tool': tool();break;
    }
    // Resolve as cores e a sombra juntas e corta a margem transparente do sprite.
    const output=ctx.createImageData(W,H), data=output.data;
    let minX=W,minY=H,maxX=0,maxY=0;
    for(const [x,y,w,h,a] of shadows){
      for(let i=-h;i<=h;i++){
        const s=round(w*Math.sqrt(1-(i/(h+.25))**2));
        for(let j=-s;j<=s;j++) {
          const t=((X+x+j)+(Y-y+i)*W)*4;
          data[t]=22;data[t+1]=55;data[t+2]=38;
          data[t+3]+=round((255-data[t+3])*a)
        }
      }
    }
    for(let i=0;i<pixels.length;i++){
      let c=pixels[i],t=i*4;
      if(!c && (pixels[i-1]||pixels[i+1]||pixels[i-W]||pixels[i+W])){
        if(type==='fire' && Y-Math.floor(i/W)>10)continue;
        c=edge
      }
      if(c){
        let rgb=colors[c];
        if(!rgb)rgb=colors[c]=parseInt(c.slice(1),16);
        data[t]=rgb>>16;data[t+1]=(rgb>>8)&255;data[t+2]=rgb&255;data[t+3]=255
      }
      if(data[t+3]){
        const x=i%W,y=(i/W)|0;
        if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y
      }
    }
    canvas.width=Math.max(1,maxX-minX+1);canvas.height=Math.max(1,maxY-minY+1);
    ctx.putImageData(output,-minX,-minY);
    return {canvas,dx:minX-X,dy:minY-Y}
  }
  function draw(ctx,type,x,y,variant=0,frame=0,amount=1) {
    variant=(variant>>>0)%12;
    if(type==='fire'||type==='apple'||type==='log'||type==='tool')variant=0;
    frame=type==='fire'?(frame>>>0)%6:0;
    amount=type==='fruit'?Math.ceil(Math.max(0,Math.min(1,amount))*7):type==='cave'&&amount>0?1:0;
    const key=type+'-'+variant+'-'+frame+'-'+amount;
    if(!cache.has(key))cache.set(key,paint(type,variant,frame,amount));
    const sprite=cache.get(key);
    ctx.drawImage(sprite.canvas,round(x)+sprite.dx,round(y)+sprite.dy)
  }
  return {draw}
})();
