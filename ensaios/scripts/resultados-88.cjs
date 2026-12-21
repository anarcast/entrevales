// Gera tabelas a partir de partidas gravadas, inclusive com a bateria em andamento.
const fs=require('node:fs');
const file=process.argv[2];
function aggregate(){
  if(!fs.existsSync(file))return 0;
  const lines=fs.readFileSync(file,'utf8').split('\n');
  lines.pop();
  const raw=lines.map(JSON.parse),rows=raw.filter(r=>!r.error);
  const sum=(rs,f)=>rs.reduce((n,r)=>n+f(r),0);
  function mix(rs,key){
    const v={};
    for(const r of rs)for(const [k,n] of Object.entries(r[key]))v[k]=(v[k]||0)+n;
    return v;
  }
  function cosine(a,b){
    const norm=v=>Math.sqrt(Object.values(v).reduce((n,x)=>n+x*x,0));
    const d=norm(a)*norm(b);
    return d?Object.entries(a).reduce((n,[k,x])=>n+x*(b[k]||0),0)/d:'';
  }
  const tables=[['preset,imprint,n,pop_media,mortes_totais,fracao_energia_menor_25,violacoes,erro_max,tipos_pacto,tipos_norma,peixe_extraido,cacadas,abates,domesticacoes,inventos,dispositivos'],['imprint,preset_a,preset_b,sementes_comuns,cosseno_pactos,cosseno_normas']];
  for(const imprint of [0,1]){
    const names=[...new Set(rows.filter(r=>r.imprint===imprint).map(r=>r.name))].sort();
    const group=name=>rows.filter(r=>r.imprint===imprint&&r.name===name);
    for(const name of names){
      const a=group(name);
      tables[0].push([name,imprint,a.length,sum(a,r=>r.pop)/a.length,sum(a,r=>r.deaths),sum(a,r=>r.lowEnergy)/sum(a,r=>r.personMinutes),sum(a,r=>r.violations),Math.max(...a.map(r=>r.errorMax)),Object.keys(mix(a,'pacts')).length,Object.keys(mix(a,'rules')).length,sum(a,r=>r.fish),...['hunts','kills','tamed','inventions','devicesBuilt'].map(k=>sum(a,r=>r.events[k]))].join(','));
      for(const other of names.filter(x=>x>name)){
        const b=group(other),paired=a.filter(x=>b.some(y=>x.seed===y.seed));
        const matched=b.filter(y=>paired.some(x=>x.seed===y.seed));
        tables[1].push([imprint,name,other,paired.length,...['pacts','rules'].map(k=>cosine(mix(paired,k),mix(matched,k)))].join(','));
      }
    }
  }
  for(const [i,suffix] of ['resumo','similaridade'].entries())fs.writeFileSync(file.replace('.jsonl','-'+suffix+'.csv'),tables[i].join('\n')+'\n');
  return raw.length;
}
if(process.argv.includes('--seguir')){
  const check=()=>{if(aggregate()<152)setTimeout(check,30000)};
  check();
}else console.log(aggregate());
