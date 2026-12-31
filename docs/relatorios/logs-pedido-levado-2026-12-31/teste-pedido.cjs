const fs=require('fs'),vm=require('vm');
const ctx={Social:{rel:(a,id)=>a.ties.get(id)||0},Lang:{intel:()=>1}};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8')+';this.M=PedidoLevado',ctx);
const P=()=>({id:0,x:0,y:0,solidarity:.5,energy:90,ties:new Map(),dead:false});
const gente=(id,x,extra={})=>({id,x,y:0,solidarity:.7,energy:90,ties:new Map([[0,.3]]),dead:false,...extra});
function caso(nome,outros,escrito=false,cfg={}){
  const all=[P(),...outros],s={cfg,all,frame:0,tot:{},world:{funds:[{x:1000,y:0}]}};const chegou=[];
  if(!ctx.M.on(s)){console.log(nome,'desligado');return}
  for(const a of outros)ctx.M.envia(s,all[0],a,0,'g',escrito,()=>chegou.push(a.id));
  for(s.frame=10;s.frame<=500;s.frame+=10)ctx.M.every10(s);
  console.log(nome,'chegou',JSON.stringify(chegou),JSON.stringify(s.tot));
}
caso('vizinho perto',[gente(1,50)]);
caso('longe, ninguem leva',[gente(1,400)]);
caso('ajudante no caminho',[gente(1,80),gente(2,150)]);
caso('recusa',[gente(1,50,{solidarity:0,ties:new Map()})]);
caso('esquece',[gente(1,50,{energy:20})]);
caso('registro no fundo',[gente(1,950,{writing_system:{}})],true);
caso('sem saber ler',[gente(1,950)],true);
caso('chave desligada',[gente(1,50)],false,{pedidoLevado:0});