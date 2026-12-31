// Rascunho da SPEC_MUNDO_VIVO (secao 3.1): mede 60 sementes.
const {make}=require('./rascunho-mundo.cjs');const rows=[];let tot={};
for(let k=1;k<=60;k++){const M=make('s'+k);const c={};let land=0;for(let i=0;i<M.N;i++){if(M.e[i]<=0)continue;land++;c[M.bio[i]]=(c[M.bio[i]]||0)+1}
 const st=[],cp=new Int32Array(M.N).fill(-1),tam=[];for(let a=0;a<M.N;a++){if(M.e[a]<=0||cp[a]>=0)continue;let n=0;st.push(a);cp[a]=tam.length;while(st.length){const i=st.pop();n++;const x=i%M.W,y=(i/M.W)|0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+u,Y=y+v;if(X<0||Y<0||X>=M.W||Y>=M.H)continue;const j=Y*M.W+X;if(M.e[j]>0&&cp[j]<0){cp[j]=tam.length;st.push(j)}}}tam.push(n)}
 const g=tam.filter(v=>v>120).sort((a,b)=>b-a);const terra=Object.keys(c).filter(b=>!['rio','lago'].includes(b)&&c[b]/land>.01).sort((a,b)=>c[b]-c[a]);for(const b of terra)tot[b]=(tot[b]||0)+1;
 rows.push({s:k,forma:M.forma,clima:M.clima,terra:(100*land/M.N).toFixed(0),massas:g.length,maior:(100*(g[0]||0)/land).toFixed(0),rioPct:(100*(c.rio||0)/land).toFixed(1),lagoPct:(100*(c.lago||0)/land).toFixed(1),nb:terra.length,top:terra.slice(0,4).map(b=>b+' '+(100*c[b]/land).toFixed(0)).join(', '),ms:M.ms.toFixed(0),segunda:(100*(g[1]||0)/land).toFixed(0),altMax:Math.max(...M.e).toFixed(2)})}
console.table(rows);console.log(tot);console.log(make('s1').T);
