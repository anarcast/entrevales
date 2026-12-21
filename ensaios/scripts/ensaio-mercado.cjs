const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8');
const files=read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
let src=files.slice(files.indexOf('world.js'),files.indexOf('economy.js')+1).map(read).join(';\n');
function probe(needle,replacement){
  if(!src.includes(needle))throw Error('Sonda desatualizada '+needle);
  src=src.replace(needle,replacement);
}
probe('s.acc.flows.trade+=got+back;', "observeMarketFlow(a,b,'escambo',(got+back)/2);s.acc.flows.trade+=got+back;");
probe('s.acc.flows.credit+=got;s.acc.tokenMoves', "observeMarketFlow(a,b,'circulacaoFicha',got);s.acc.flows.credit+=got;s.acc.tokenMoves");
probe('s.acc.flows.credit+=got;s.acc.issued', "observeMarketFlow(a,b,'emissao',got);s.acc.flows.credit+=got;s.acc.issued");
probe('s.acc.flows.credit+=paid;s.acc.redeemed', "observeMarketFlow(holder,issuer,'resgate',paid);s.acc.flows.credit+=paid;s.acc.redeemed");
probe("else m.flows[p.flow||'gift']+=x;", "else {observeMarketFlow(a,p.to,p.flow||'gift',x);m.flows[p.flow||'gift']+=x}");
const preset=Function('defaults','cfg','t',read('editor.js').split('activePreset=t.value;')[1].split('fundSettings.length=0')[0]+';return cfg;');
for(const name of ['share','market','clans']){
  const rows={};
  const observeMarketFlow=(a,b,k,n)=>{
    const rel=a.group<0||b.group<0?'semGrupo':a.group===b.group?'intra':'inter';
    const v=rows[rel]??={};v[k]=(v[k]||0)+n;
  };
  const {World,Economy,Conselhos}=Function('observeMarketFlow',src+';return {World,Economy,Conselhos}')(observeMarketFlow);
  const seed=process.argv[2]||'a1',cfg=preset(Economy.defaults,{seed},{value:name});
  const w=World.make(cfg);cfg.population=Math.min(cfg.population,w.caves.length);
  const s=Economy.create(cfg,w,World.random(seed+'sim'));let err=0;
  for(let i=0;i<30;i++){Economy.step(s);err=Math.max(err,Math.abs(s.stats.error))}
  const row={name,seed,minutes:30,err,rows,system:Conselhos.system(s),flows:s.cons.flowTot};
  fs.appendFileSync('mercado-115-'+seed+'.jsonl',JSON.stringify(row)+'\n');
  console.log(name,seed,row.system.predominante,row.system.geral,err);
}

