const fs=require('fs'),vm=require('vm');
const ctx={CavernaUso:{available:(a,k)=>a.cave.stock[k]||0},Eletricidade:{fonte:()=>({tipo:'vento'})},Works:{}};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8')+';this.A=Automacao',ctx);
for(const [nome,cfg] of [['padrao',{}],['semDesgaste',{engenhoDesgaste:0}]]){
 const a={id:0,cave:{stock:{g:100}},tech:new Set([1])};
 const w={type:'engenho',done:true,owner:0,inteiro:.12,x:0,y:0};
 const s={cfg,tick:10,all:[a],works:[w],tot:{},acc:{input:{g:0}},emit(){},tech:{byId:new Map([[1,{op:'moer',ins:['g'],amt:[1],keep:[],out:'f',y:1,t:.5,uses:0}]])},
  econ:{unit:()=>0,use:(o,k,n)=>{o.cave.stock[k]-=n;return n},produce:(s,o,k,n)=>n,sk:()=>.5}};
 for(let i=0;i<3;i++)ctx.A.minute(s);
 console.log(nome,'lotes',s.tot.autoLotes,'quebras',s.tot.autoQuebra||0,'inteiro',w.inteiro.toFixed(2),'graoGasto',s.acc.input.g,'sobra',a.cave.stock.g);
}