/* saber.js — Aba "Saber técnico" da análise (SPEC Sobrevivência S16, Issue #327). Só leitura: usa a contagem do S0
   (Descoberta.summary) e não muda nada na simulação.
   Para cada técnica mostra:
     - quantos vivos a sabem;
     - como foi aprendida: faísca, observação, ensino, manual ou já sabida no início;
     - se há manual, quantas vezes se perdeu e se está perdida agora;
     - o degrau medido (SPEC §2.3), que é leitura e não portão:
         gestual       só passou por faísca ou observação;
         nominal       já foi ensinada, com inteligibilidade abaixo de .6;
         procedimental foi ensinada com inteligibilidade de .6 ou mais;
         escrita       existe manual;
         padronizada   existe manual, e uma guilda (espec.js) tem alguém que a sabe. */
const Saber = (() => {
  'use strict';
  const DEGRAUS=['gestual','nominal','procedimental','escrita','padronizada'];
  function nameOf(s,id){
    if(id.startsWith('obra:')){const k=id.slice(5);return (typeof Works!=='undefined'&&Works.DESIGNS[k]?.name)||k}
    if(id.startsWith('dev:')){const k=id.slice(4);return (typeof Technic!=='undefined'&&Technic.DEVICES?.[k]?.name)||k}
    const r=s.tech?.byId?.get(id);
    if(r){const g=s.econ?.GOODS?.[r.out];return (g?.name||r.out||id)+(r.op?' ('+r.op+')':'')}
    return id;
  }
  function guildKnows(s,id){
    const groups=new Set();for(const g of s.groups||[])if(g&&!g.dead&&g.espec==='guilda')groups.add(g.id);
    if(!groups.size)return false;
    for(const a of s.agents){
      if(a.dead||!groups.has(a.group))continue;
      if(id.startsWith('obra:')?a.designs?.has(id.slice(5)):id.startsWith('dev:')?a.devKnow?.has(id.slice(4)):a.tech?.has?.(id)||a.tech?.includes?.(id))return true;
    }
    return false;
  }
  function degrau(s,id,r){
    if(r.registrada)return guildKnows(s,id)?4:3;
    if(r.ensino>0)return (r.inteligibilidadeMax||0)>=.6?2:1;
    return 0;
  }
  function rows(s){
    if(typeof Descoberta==='undefined')return [];
    const sum=Descoberta.summary(s)||{};
    return Object.entries(sum).map(([id,r])=>({id,nome:nameOf(s,id),sabem:r.sabem||0,faisca:r.faisca||0,observacao:r.observacao||0,ensino:r.ensino||0,
      manual:r.manual||0,inicial:r.inicial||0,registrada:!!r.registrada,perdas:r.perdas||0,perdida:!!r.perdida,degrau:DEGRAUS[degrau(s,id,r)]}))
      .sort((x,y)=>y.sabem-x.sabem||y.perdas-x.perdas||(x.nome<y.nome?-1:1));
  }
  function panel(s,{help,safe}){
    if(typeof Descoberta==='undefined'||s.cfg.descoberta===0)return '<h3>Saber técnico</h3>'+help('A contagem de difusão (descoberta.js) está desligada nesta partida.');
    const R=rows(s);
    if(!R.length)return '<h3>Saber técnico</h3>'+help('Nenhuma técnica foi registrada ainda.');
    const by={};for(const d of DEGRAUS)by[d]=0;for(const r of R)by[r.degrau]++;
    const risco=R.filter(r=>!r.registrada&&r.sabem>0&&r.sabem<=2).length,perdidas=R.filter(r=>r.perdida).length;
    const td=x=>'<td>'+x+'</td>';
    return '<h3>Saber técnico</h3>'
      +help('Leitura, não portão: nenhum degrau é exigido para usar uma técnica. Em risco de perda: técnica sem manual que só uma ou duas pessoas vivas sabem.')
      +'<p>'+R.length+' técnicas · '+DEGRAUS.map(d=>d+' '+by[d]).join(' · ')+' · em risco de perda '+risco+' · perdidas agora '+perdidas+'</p>'
      +'<table><tr><th>Técnica</th><th>Sabem</th><th>Faísca</th><th>Observação</th><th>Ensino</th><th>Manual</th><th>Início</th><th>Registrada</th><th>Perdas</th><th>Degrau</th></tr>'
      +R.map(r=>'<tr>'+td(safe(r.nome)+(r.perdida?' <b>(perdida)</b>':''))+td(r.sabem)+td(r.faisca)+td(r.observacao)+td(r.ensino)+td(r.manual)+td(r.inicial)
        +td(r.registrada?'sim':'não')+td(r.perdas)+td(r.degrau)+'</tr>').join('')+'</table>';
  }
  return {panel,rows,DEGRAUS};
})();
