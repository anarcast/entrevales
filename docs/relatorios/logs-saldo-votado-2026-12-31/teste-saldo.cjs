const fs=require('fs'),vm=require('vm');
const ctx={Social:{rel:(a,id)=>a.ties.get(id)||0}};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8')+';this.M=ConselhosSaldo',ctx);
function caso(nome,saldos,comida,lacos,cfg={}){
  const all=saldos.map((v,i)=>({id:i,dead:false,ties:new Map(saldos.map((_,j)=>[j,lacos]))}));
  const s={cfg,all,tot:{},tick:0,frame:0,events:[],cons:{lambda:{f:2}},econ:{foodOf:st=>st.f}};
  const f={id:0,stock:{f:comida}},C={tokens:new Map(saldos.map((v,i)=>[i,v]).filter(x=>x[1]>0)),pot:1};
  const r=ctx.M.liquida(s,f,C,all);
  console.log(nome,JSON.stringify(r),'conta',JSON.stringify([...(f.contas||[])].map(([i,q])=>[i,+q.balance.toFixed(2)])),'fichas restantes',C.tokens.size);
}
caso('muitos credores, comida sobra',[10,8,6,4],100,.5);
caso('um credor grande, sem laco',[20,0,0,0,0],100,0);
caso('um credor grande, lacos fortes',[20,0,0,0,0],100,.9);
caso('promessa maior que o estoque',[20,18,16,0],6,.5);
caso('chave desligada',[10,8],100,.5,{saldoVotado:0});