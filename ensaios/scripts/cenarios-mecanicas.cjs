/* Cenários curtos: montam em t0 o que uma partida natural leva 30 a 60 min para acumular e passam o censo por cima.
   Uso, da raiz: node ensaios/scripts/cenarios-mecanicas.cjs <cenário|lista> <semente> <pasta de saída> [cfgJSON] [trocasJSON]
   Tudo o que entra em estoque vai para s.acc.produced (o erro contábil tem de ficar abaixo de 1e-8).
   Um cenário prova que o caminho FUNCIONA; não prova que ele surge sozinho (isso é papel das partidas naturais). */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process');
// Funções coladas dentro de "preparar" (rodam no motor, com s e Motor à vista).
const BASE = `
const ad=()=>s.agents.filter(a=>a.adult&&!a.dead),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dar=(a,o)=>{for(const k in o){const c=a.cave?.stock??a.stock;c[k]=(c[k]||0)+o[k];s.acc.produced[k]=(s.acc.produced[k]||0)+o[k]}};
// Junta os adultos em n grupos pelos abrigos mais próximos de n centros.
const grupos=n=>{const L=ad(),cs=[L[0]];while(cs.length<n){let b=null,bd=-1;for(const a of L){const d=Math.min(...cs.map(c=>D(a.cave,c.cave)));if(d>bd&&d<900){bd=d;b=a}}if(!b)break;cs.push(b)}
  s.groups.length=0;for(const a of s.agents)a.group=-1;const out=[];
  for(const c of cs){const m=L.filter(a=>cs.reduce((p,q)=>D(a.cave,q.cave)<D(a.cave,p.cave)?q:p)===c);if(m.length<3)continue;const id=s.groupSerial++;
    const g={id,name:'Grupo '+id,members:m.map(a=>a.id),leader:m[0].id,initial:true,born:0,cul:m[0].cul.slice()};s.groups.push(g);if(s.groupNames)s.groupNames[id]=g.name;for(const a of m){a.group=id;a.ident=.7}out.push(g)}
  for(const g of out)for(const i of g.members)for(const j of g.members)if(i!==j)s.all[i].ties.set(j,Math.max(.5,s.all[i].ties.get(j)||0));return out};
const fundo=(g,o)=>{const m=g.members.map(i=>s.all[i]),x=m.reduce((v,a)=>v+a.cave.x,0)/m.length,y=m.reduce((v,a)=>v+a.cave.y,0)/m.length,p=s.world.dry(x,y)?{x,y}:{x:m[0].cave.x+30,y:m[0].cave.y+30};
  const f=s.world.addFund(p.x,p.y);Motor.Oficios?.initFund?.(s,f);f.built=true;f.group=g.id;f.founder=m[0].id;f.level=2;for(const a of m){f.builders.set(a.id,1);a.fund=f.id;a.buildAt=0}Motor.Social.founded(s,f);
  for(const k in o||{}){f.stock[k]=(f.stock[k]||0)+o[k];s.acc.produced[k]=(s.acc.produced[k]||0)+o[k]}return f};
const letrados=()=>{for(const a of ad()){a.langSkill=5;a.writing_system=true}};
const ideias=()=>{for(const a of ad())for(const k in Motor.Works.DESIGNS)a.designs.add(k)};
`;
const C = {
  aldeia: { min: 60, cobre: 'partida longa com oportunidade: 4 grupos com fundo, metade letrada (bloco F de bateria-unica.cjs)',
    faz: 'const G=grupos(4);for(const g of G)fundo(g,{f:10,g:8,w:6,s:6});for(const a of ad()){dar(a,{f:3,g:3,w:3,s:2,a:2});if(a.id%2){a.langSkill=5;a.writing_system=true}}' },
  vila: { min: 12, cobre: 'obras coletivas e domésticas, regimes de fundo, templo, praça, muro, moinho, banquete, retirada e depósito',
    faz: 'ideias();for(const g of grupos(3))fundo(g,{f:20,g:20,w:15,s:15});for(const a of ad())dar(a,{f:4,g:4,w:6,s:6,a:4,j:3,c:2});' },
  letras: { min: 12, cobre: 'pactos compostos, mandato, sanção, casa de tabuletas, manual, censo, mapa, ideologias de nível 4 e 5',
    faz: 'letrados();const G=grupos(4);fundo(G[0],{f:20});for(const a of ad())dar(a,{f:4,a:4,w:4,g:3});' },
  roca: { min: 14, cobre: 'plantio, colheita, adubo, irrigação, mofo, silo, moagem, pão, vigia da roça',
    faz: "for(const a of ad()){for(const k in s.econ.GOODS)if(0)k;for(const k of ['g','f','y','r'])a.crops.add(k);a.designs.add('silo');dar(a,{g:5,y:2,f:3,hs:1,w:3,s:3})}const r=Motor.Technic.recipe(s,'moer',['g','s'],null,true);if(r)for(const a of ad())Motor.Technic.learn(s,a,r,null,true);" },
  oficina: { min: 12, cobre: 'forja, fundição, peças de metal, forno, celeiro, vaso, couro, tecido, tintura',
    faz: "for(const a of ad()){for(const k in Motor.Technic.DEVICES)a.devKnow?.add(k);a.designs.add('fornalha');dar(a,{f:4,m:2,w:5,s:4,a:6,fe:3,o:2,cv:3,cm:2,pe:2,al:2,tu:1,j:3})}" },
  fome: { min: 12, cobre: 'pedido, furto, saque, reparação, sanção, boicote, revide, migração, guerra por comida',
    faz: 'const G=grupos(3);for(const i of G[0].members)dar(s.all[i],{f:14,m:4,g:8});', choques: [{ em: 1, fn: 'seca' }] },
  guerra: { min: 12, cobre: 'guerra, exército, marcha, fogo de guerra, flechas, trégua, rendição, tributo, imposição',
    faz: "letrados();const G=grupos(2);for(const a of ad())dar(a,{f:5,ls:1,ar:1,ac:1,tc:1,w:4});for(const i of G[0].members)for(const j of G[1].members){s.all[i].ties.set(j,-.8);s.all[j].ties.set(i,-.8);s.all[i].grudge.set(j,.5);s.all[j].grudge.set(i,.5)}s.feuds.set(Motor.Social.key2(G[0].id,G[1].id),4);for(const a of ad()){a.boldness=Math.max(a.boldness,.7);a.victimized=1}" },
  troca: { min: 12, cobre: 'mercado, crédito, marca, custódia, consignação, casa de comércio, comércio entre grupos, especialização',
    faz: "letrados();const G=grupos(3),K=[{g:14,y:4},{p:8,l:5,c:6},{w:10,s:8,ks:1,pe:3}];G.forEach((g,n)=>{fundo(g,{});for(const i of g.members)dar(s.all[i],{f:2,...K[n%3]})});for(const a of ad())a.designs.add('casacomercio');" },
  poder: { min: 12, cobre: 'Estado por contrato, por indivíduo e por coalizão, polícia, imposto, município, motim, queda',
    faz: "letrados();const G=grupos(4);for(const g of G)fundo(g,{f:15,g:15});const R=s.all[G[0].leader];R.status=1;dar(R,{f:20,g:20});for(const a of ad()){a.victimized=1.5;dar(a,{f:4});if(a!==R&&a.defer)for(const d of ['guerra','juizo','partilha'])a.defer[d]?.set(R.id,.6)}" },
  peste: { min: 12, cfg: { disutility: .25 }, cobre: 'doença, remédio (ervas), cura, órfão, herança, fundo em crise (T-2, #521)',
    faz: 'const G=grupos(3);for(const g of G)fundo(g,{f:120,z:6});for(const f of s.world.funds)f.wall=1;s.pol??={};s.pol.recentRaids=6;s.tot??={};s.tot.raidsNear={};for(const f of s.world.funds)s.tot.raidsNear[f.id]=8;const L=ad();for(const a of L){dar(a,{f:4,z:3,w:2});a.debtTo??=new Map();for(const b of L.slice(0,6))if(b!==a)a.debtTo.set(b.id,1.2)}', choques: [{ em: 1, fn: 'peste' }, { em: 2, fn: 'fome' }] },
  ilha: { min: 12, cfg: { bridges: 3, disutility: .25 },cobre: 'barco, cais, sal, coco, tartaruga, viagem entre ilhas (T-2, #521)',
    faz: "ideias();const G=grupos(2);for(const g of G)fundo(g,{f:8});for(const a of ad()){a.designs.add('cais');dar(a,{f:4,w:7,s:4,co:3,sm:3,cn:1,j:3})}for(const p of s.world.bridges)p.integrity=.3;" },
  bicho: { min: 12, cfg: { disutility: .25 }, cobre: 'cavalo, cão, rebanho, pasto, onça, isca, corda, pastorear (T-2, #521)',
    faz: "for(const a of ad())dar(a,{f:4,j:3,m:3,rs:1,w:2,c:2});const G=grupos(2);for(const g of G)fundo(g,{f:8,m:6});ad().slice(0,8).forEach((a,i)=>{const d={uid:'D'+(s.tech.devSerial++),id:s.tech.devSerial,kind:'device',type:'canal',x:Math.round(a.cave.x+20+i*3),y:Math.round(a.cave.y+20),owner:a.id,mat:null,eff:.8,integrity:.12,stock:0,born:s.frame,home:null,dep:null,cell:null,claims:new Map(),guards:new Set(),crew:0};s.tech.devices.push(d);s.register(d)});" },
  cidade: { min: 12, cobre: 'zona, lotação, mofo, incêndio, aluguel: adultos juntos num raio de 90 px, cfg.urbanReal ligado (T-2, #521)',
    faz: "s.cfg.urbanReal=1;ideias();const L=ad(),cx=L.reduce((v,a)=>v+a.x,0)/L.length,cy=L.reduce((v,a)=>v+a.y,0)/L.length;L.forEach((a,i)=>{const r=20+(i%5)*14,t=i*2.4;a.x=cx+r*Math.cos(t);a.y=cy+r*Math.sin(t)});const G=grupos(2);for(const g of G)fundo(g,{f:12,g:8});for(const f of s.world.funds)f.wall=1;for(const a of L)dar(a,{f:4,w:6,s:6,a:3,y:2});" },
};
module.exports = { C, BASE };
if (require.main === module) {
  const [, , nome = 'lista', semente = 'rio', pasta = '.', over = '{}', trocas = '[]'] = process.argv;
  if (nome === 'lista' || !C[nome]) { for (const k in C) console.log(k.padEnd(9), C[k].min + ' min', C[k].cobre); process.exit(nome === 'lista' ? 0 : 1) }
  const c = C[nome], op ={ preparar: 's=>{' + BASE + c.faz + '}', choques: c.choques || [], trocas: JSON.parse(trocas) };
  const r = spawnSync(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), semente, String(c.min), path.join(pasta, 'cen-' + nome + '-' + semente + '.json'), nome, JSON.stringify({ ...(c.cfg || {}), ...JSON.parse(over) }), JSON.stringify(op)], { cwd: path.resolve(__dirname, '..', '..'), encoding: 'utf8' });
  process.stdout.write(r.stdout || ''); if (r.status) { process.stderr.write((r.stderr || '').slice(0, 1500)); process.exit(r.status) }
}
