const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('C:/Users/Logus/SimuladorIAs/claude2/pedra-arvore-visual/efeitos.js','utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(src+';this.E=Efeitos',ctx);
const E=ctx.E.nova({nivel:2});
const calls=[];const c={fillRect:(...a)=>calls.push(a),set fillStyle(v){},set globalAlpha(v){}};
const s={vis:[{t:'lasca',d:{em:'t5',x:100,y:100,res:'w'}},{t:'lasca',d:{em:'r1',x:50,y:50,res:'s'}}]};
E.coletar(s,1000);
console.log('particulas vivas apos desenhar:',(E.desenhar(c,1100,null),E.st.vivas));
console.log('tremor t5 em 1050:',E.tremor('t5',1050),'em 1500:',E.tremor('t5',1500),'sem golpe:',E.tremor('zz',1050));
for(const f of [1,.7,.4,.1,0]){calls.length=0;E.rachadura(c,{x:10,y:10,stock:f*8,max:8,variant:1});console.log('stock',f,'retangulos',calls.length)}
E.nivel=0;calls.length=0;E.rachadura(c,{x:10,y:10,stock:1,max:8,variant:1});console.log('desligado',calls.length);