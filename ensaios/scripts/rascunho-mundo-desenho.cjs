// Rascunho da SPEC_MUNDO_VIVO: desenha 9 sementes e um recorte com as bordas do relevo. Uso: node ensaios/scripts/rascunho-mundo-desenho.cjs [semente] [pasta]
const PASTA=(process.argv[3]||require('os').tmpdir())+'/';
const {make,COR,png}=require('./rascunho-mundo.cjs');
// folha com 9 mapas + um recorte ampliado com as bordas laterais
const niv=e=>e<=0?0:Math.min(12,Math.max(1,Math.ceil(e*16)));
function mapa(M,px,buf,W,ox,oy){for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){const i=y*M.W+x,c=COR[M.bio[i]];let k=1;if(M.e[i]>0){const a=M.e[Math.max(0,i-1)],b=M.e[Math.max(0,i-M.W)];k=Math.max(.6,Math.min(1.25,1+2.4*((M.e[i]-Math.max(0,a))+(M.e[i]-Math.max(0,b)))))}else k=Math.max(.55,1+M.e[i]*1.2);
 for(let q=0;q<px;q++)for(let p=0;p<px;p++){const o=((oy+y*px+q)*W+ox+x*px+p)*3;for(let j=0;j<3;j++)buf[o+j]=Math.max(0,Math.min(255,c[j]*k))}}}
const op=[['s7'],['s13'],['s26'],['s9'],['s39'],['s29'],['s30'],['s21'],['s28']];
{const px=2,cw=240*px,ch=157*px,W=cw*3+20,H=ch*3+20,b=Buffer.alloc(W*H*3,255);op.forEach(([s],n)=>{const M=make(s);console.log(s,M.forma,M.clima);mapa(M,px,b,W,(n%3)*(cw+10),Math.floor(n/3)*(ch+10))});png(W,H,b,PASTA+'folha.png')}
{const M=make(process.argv[2]||'s13');let best=[0,0],bv=-1;const vw=64,vh=42;for(let y=2;y<M.H-vh;y+=4)for(let x=2;x<M.W-vw;x+=4){let r=0,mn=99,mx=0,mar=0;for(let q=0;q<vh;q+=3)for(let p=0;p<vw;p+=3){const i=(y+q)*M.W+x+p;if(M.rio[i])r++;if(M.e[i]<=0)mar++;const h=niv(M.e[i]);mn=Math.min(mn,h);mx=Math.max(mx,h)}const v=(mx-mn)*3+Math.min(r,14)+Math.min(mar,40)*.4;if(v>bv){bv=v;best=[x,y]}}
 const px=16,W=vw*px,H=vh*px,b=Buffer.alloc(W*H*3);const put=(x,y,c,k=1)=>{if(x<0||y<0||x>=W||y>=H)return;const o=(y*W+x)*3;for(let j=0;j<3;j++)b[o+j]=Math.max(0,Math.min(255,c[j]*k))};
 let sd=7;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;const L=(x,y)=>niv(M.e[Math.max(0,Math.min(M.H-1,y))*M.W+Math.max(0,Math.min(M.W-1,x))]);
 for(let y=0;y<vh;y++)for(let x=0;x<vw;x++){const X=best[0]+x,Y=best[1]+y,i=Y*M.W+X,c=COR[M.bio[i]],h=L(X,Y),agua=M.e[i]<=0||M.rio[i]||M.lago[i],sob=.86+.028*h;
  for(let q=0;q<px;q++)for(let p=0;p<px;p++)put(x*px+p,y*px+q,c,agua?1+.04*(rr()-.5):sob*(1+.10*(rr()-.5)))}
 for(let y=0;y<vh;y++)for(let x=0;x<vw;x++){const X=best[0]+x,Y=best[1]+y,h=L(X,Y),n=L(X,Y-1),w=L(X-1,Y),e=L(X+1,Y),s=L(X,Y+1);
  if(n>h&&h>0){const al=Math.min(15,5*(n-h));for(let q=0;q<al;q++)for(let p=0;p<px;p++){const k=(1-.45*q/al)*((q%5===4)?.82:1)*(.94+.12*rr());put(x*px+p,y*px+q,[150,116,84],k)}for(let q=al;q<al+4;q++)for(let p=0;p<px;p++){const o=((y*px+q)*W+x*px+p)*3;for(let j=0;j<3;j++)b[o+j]*=.78}for(let p=0;p<px;p++)put(x*px+p,y*px-1,[236,230,170],1)}
  if(w>h&&h>0)for(let q=0;q<px;q++)for(let p=0;p<Math.min(5,1+2*(w-h));p++)put(x*px+p,y*px+q,[120,94,70],1);
  if(e>h&&h>0)for(let q=0;q<px;q++)for(let p=0;p<Math.min(4,1+(e-h));p++)put(x*px+px-1-p,y*px+q,[172,138,100],1);
  if(s>h&&h>0)for(let p=0;p<px;p++)put(x*px+p,y*px+px-1,[112,120,80],1)}
 png(W,H,b,PASTA+'recorte.png');console.log('recorte',best)}
