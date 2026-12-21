/* Sides: descritor genérico de parte de um pacto (SPEC §10.1), retrocompatível com p.a/p.b/p.ga/p.gb.
     side = {kind:'agent'|'group'|'muni'|'state', id, signerId, authMode, mandateRef, binding}
     kind e id vêm do pacto (pessoa, grupo) ou do ente (município, Estado). signerId é quem assina agora: o representante atual (Social.repOf),
     então se o assinante morre ou perde o cargo o pacto continua no ente e passa ao sucessor. authMode: 'direto' (pessoa), 'assembleia' (houve voto do grupo,
     p.votes), 'lider' (sem voto: pacto imposto ou do líder), 'prefeito' (muni), 'gestor' (Estado). mandateRef: o registro do voto {sim,de,frame}.
     binding (0..1): adesão interna ao que foi assinado. assembleia = parcela que votou sim; lider = laço médio dos membros com o líder (Social.rel);
     direto = 1. Assinatura com binding baixo gera o pacto, mas os membros que não aderiram ganham rancor contra o assinante enquanto o pacto acumula
     faltas (contestação), proporcional a (1 − binding). Patrimônio separado: Sides.treasury(s,side) devolve de onde sai multa/dívida do ente (município: mu.pot).
     Medidas: s.sides = {pactos, assinaturaFraca, contestacoes, substituicoes}. cfg.sides=0 desliga. Não cria pacto novo nem muda quem pode firmar. */
const Sides = (() => {
  'use strict';
  const {min,max}=Math;
  const FPM=120;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  const S=s=>s.sides??={pactos:0,assinaturaFraca:0,contestacoes:0,substituicoes:0};
  function bindingOf(s,p,side,g){
    if(!g)return 1;
    const v=p.votes?.[side];
    if(v&&v.n>0)return clamp(v.yes/v.n);
    const l=s.all[g.leader];if(!l||!g.members.length)return .5;
    let tot=0,n=0;for(const id of g.members){const m=s.all[id];if(!m||m.dead||m===l)continue;tot+=clamp(Social.rel(m,l.id));n++}
    return n?tot/n:.5;
  }
  function describe(s,p,side){
    const gid=side==='a'?p.ga:p.gb,id=side==='a'?p.a:p.b,g=G(s,gid);
    const rep=Social.repOf(s,p,side);
    if(gid==null)return {kind:'agent',id,signerId:id,authMode:'direto',mandateRef:null,binding:1};
    const v=p.votes?.[side];
    return {kind:'group',id:gid,signerId:rep?.id??id,authMode:v?'assembleia':'lider',
      mandateRef:v?{sim:v.yes,de:v.n,frame:p.frame}:null,binding:bindingOf(s,p,side,g)};
  }
  // Ente que não é grupo de pacto: município (prefeito) ou Estado (governante); mesmo formato, para quando houver pacto entre eles.
  function entity(s,kind,id){
    const E=s.est;if(!E)return null;
    if(kind==='muni'){const mu=(E.munis||[]).find(z=>z.id===id&&!z.dead);return mu?{kind,id,signerId:mu.mayor,authMode:'prefeito',mandateRef:null,binding:1}:null}
    if(kind==='state'){const st=(E.states||[]).find(z=>z.id===id&&!z.dead);return st?{kind,id,signerId:st.ruler,authMode:'gestor',mandateRef:null,binding:clamp(st.legit??.5)}:null}
    return null;
  }
  // De onde saem multas e dívidas do ente: município (mu.pot); para os demais, o signatário ainda responde com o próprio bem.
  function treasury(s,side){
    if(side?.kind==='muni'){const mu=(s.est?.munis||[]).find(z=>z.id===side.id&&!z.dead);if(mu)return {get:()=>mu.pot||0,take:n=>{const x=min(n,mu.pot||0);mu.pot=(mu.pot||0)-x;return x}}}
    return null;
  }
  function minute(s){
    if(s.cfg.sides===0)return;
    const T=S(s);T.pactos=0;
    for(const p of s.pacts){
      if(p.ga==null&&p.gb==null)continue;
      T.pactos++;
      p.sd??={};
      for(const side of ['a','b']){
        const gid=side==='a'?p.ga:p.gb;if(gid==null)continue;
        const d=describe(s,p,side),old=p.sd[side];
        if(old&&old.signerId!==d.signerId){T.substituicoes++;}
        if(!old&&d.binding<.5)T.assinaturaFraca++;
        p.sd[side]=d;
        // Contestação: pacto com faltas e baixa adesão faz os membros que não aderiram desconfiarem do assinante (a cada 5 min).
        if(d.binding<.5&&(p.misses||0)>0&&s.tick%5===0){
          const g=G(s,gid),signer=s.all[d.signerId];if(!g||!signer||signer.dead)continue;
          for(const id of g.members){const m=s.all[id];if(!m||m.dead||m===signer)continue;Social.grudge(m,signer.id,.05*(1-d.binding));}
          T.contestacoes++;
        }
      }
    }
  }
  function summary(s){const T=S(s);return {...T}}
  return {describe,entity,treasury,minute,summary,bindingOf};
})();
// Registro do módulo sem editar a linha MODS de economy.js (docs/GIT_PROTOCOLO.md §7.3).
(globalThis.EntrevalesMods??=[]).push({nome:'Sides',ordem:100,mod:Sides});
