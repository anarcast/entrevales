/* Lê saídas do censo-mecanicas.cjs e resume o funil.
   node ensaios/scripts/censo-resumo.cjs <pasta> <prefixo> [acoes|pactos|marcos|tot|serie|geral]  */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [,,dir,pre='',modo='geral']=process.argv;
const R=fs.readdirSync(dir).filter(f=>f.startsWith(pre)&&f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
const vars=[...new Set(R.map(r=>r.rotulo))],por=v=>R.filter(r=>r.rotulo===v);
const chaves=(k)=>[...new Set(R.flatMap(r=>Object.keys(r[k]||{})))].sort();
const sum=(l,f)=>l.reduce((n,r)=>n+(f(r)||0),0),mx=(l,f)=>Math.max(-1e9,...l.map(r=>f(r)??-1e9));
const p=(x,n)=>String(x).padEnd(n);
if(modo==='geral')for(const v of vars){const l=por(v);console.log(p(v,14),'n='+l.length,'min='+l.map(r=>r.minutos),'pop='+l.map(r=>r.serie.at(-1)?.pop),'nasc='+l.map(r=>r.nascimentos),'mort='+l.map(r=>r.mortes),'fundos='+l.map(r=>r.serie.at(-1)?.fundos),'maiorGrupo='+l.map(r=>r.serie.at(-1)?.maiorGrupo),'pactos='+l.map(r=>Object.values(r.assinados).reduce((a,b)=>a+b,0)),'unioes='+l.map(r=>r.unioes),'marcos='+l.map(r=>Object.keys(r.marcos).length),'err='+Math.max(...l.map(r=>r.errMax)).toExponential(1))}
if(modo==='acoes')for(const v of vars){const l=por(v);console.log('== '+v+' (n = avaliada, pos = valor>0, perto = <.5 da melhor, ini, fim, fim0 = sem ganho, max)');
  const ks=[...new Set([...chaves('acao'),...chaves('inicios')])];
  for(const k of ks.sort((a,b)=>sum(l,r=>r.inicios[b])-sum(l,r=>r.inicios[a])))console.log(p(k,20),p(sum(l,r=>r.acao[k]?.n),8),p(sum(l,r=>r.acao[k]?.pos),8),p(sum(l,r=>r.acao[k]?.perto),7),p(sum(l,r=>r.inicios[k]),7),p(sum(l,r=>r.tot['fin_'+k]),7),p(sum(l,r=>r.tot['fin0_'+k]),6),mx(l,r=>r.acao[k]?.max))}
if(modo==='pactos')for(const v of vars){const l=por(v);console.log('== '+v+' (oferta, ambos>0, viável, assinado, melhor min(ua,ub))');
  const ks=[...new Set([...chaves('pacto'),...chaves('assinados')])];
  for(const k of ks.sort((a,b)=>sum(l,r=>r.pacto[b]?.pos)-sum(l,r=>r.pacto[a]?.pos)))console.log(p(k,30),p(sum(l,r=>r.pacto[k]?.n),7),p(sum(l,r=>r.pacto[k]?.pos),7),p(sum(l,r=>r.pacto[k]?.ok),6),p(sum(l,r=>r.assinados[k]),5),mx(l,r=>r.pacto[k]?.ambos))}
if(modo==='marcos'){const def=R[0].marcosDef;for(const d of def)console.log(p(d,24),vars.map(v=>v+': '+por(v).map(r=>r.marcos[d]??'-').join(',')).join('  |  '))}
if(modo==='tot'){for(const k of chaves('tot').filter(k=>!/^fin0?_/.test(k)))console.log(p(k,26),vars.map(v=>p(por(v).map(r=>+(r.tot[k]||0).toFixed(1)).join(','),34)).join('| '))}
if(modo==='serie')for(const r of R)console.log(r.rotulo,r.semente,r.serie.map(x=>x.t+':'+x.pop+'/f'+x.fundos+'/g'+x.maiorGrupo+'/v'+x.vAvg).join(' '));
