/* cavernas-painel.js — Cavernas no menu e na análise (CV-11, #560). SÓ LEITURA da partida; nenhum valor daqui volta ao motor.
   Menu, aba Mundo: cavernas escassas, posse física, quantidade, parcela de profundas e os riscos que já existem (urso que invade, fechar caverna).
   Análise, aba "Natureza e obras": mapa das cavernas, quem usa, quem reivindica, que acordo vale, o que se achou, bloqueios e ursos.
   Riscos do fundo (riscos.js, CV-7) e armadilhas de urso (arapuca.js, CV-9): por caverna, o ar, a escora, quem a teme; no total, o que aconteceu e o que se aprendeu. */
var CavernasPainel = (() => {
  'use strict';
  const liga = (key, name, help, padrao) => ({ key, tab: 'mundo', name, type: 'toggle', unit: '?', family: 'mundo', numeric: true, default: padrao, help });
  const vezes = (key, name, help, m) => ({ key, tab: 'mundo', name, type: 'range', unit: '×', family: 'mundo', min: 0, max: m, step: .1, default: 1, help });
  (globalThis.EntrevalesMenu ??= []).push(
    liga('cavernasEscassas', 'Cavernas escassas', 'Poucas cavernas, espalhadas e com fundo. Desligado, há caverna para todos. Use junto com a posse física.', 0),
    liga('cavernaPosse', 'Posse física de abrigos', 'Só se usa o que está ao alcance da mão: a casa deixa de ser um depósito acessível de longe, e a posse vem do uso.', 0),
    { ...vezes('cavernas', 'Quantidade de cavernas', 'Vale com cavernas escassas. O mapa padrão tem cerca de 11.', 3), min: .2 },
    vezes('cavernasProfundas', 'Cavernas profundas', 'Vale com cavernas escassas. Zero deixa todas rasas; no padrão, cerca de uma em cada cinco é profunda.', 5),
    liga('ursoInvasao', 'Urso invade caverna ocupada', 'Um urso com fome pode entrar em abrigo com gente dentro.', 1),
    liga('recursosCavernas','Recursos do interior','Veios finitos nas galerias e fundos, descobertos por exploracao.',1),
    liga('riscosCaverna', 'Riscos no fundo', 'Ar que acaba, desabamento, morcegos e doenças para quem desce. Vale com cavernas escassas.', 1),
    liga('armadilhaUrso', 'Armadilha de urso', 'As pessoas podem armar no mato ou na caverna e aprendem onde pega. Quem não foi avisado pode se ferir.', 1),
    liga('tamparCavernas', 'Fechar cavernas', 'As pessoas podem tampar uma caverna ou derrubar a boca dela, até com gente dentro. Vale com cavernas escassas e posse física.', 1));
  const vivo = a => a && !a.dead, NIVEL = ['só a boca', 'a entrada', 'a galeria', 'o fundo'];
  // Ar que há agora no nível mais gasto, de 0 a 1 (a mesma reposição de riscos.js, sem gravar nada).
  function ar(s, c) { let v = 1; for (const k in c.ar || {}) { const A = c.ar[k]; v = Math.min(v, Math.min(12, A.v + (c.closed ? 0 : (k >= 2 ? 1.5 : 4) * (s.frame - A.f) / 120)) / 12) } return v }
  // Tudo o que se sabe de cada caverna de pedra, num formato só.
  function dados(s) {
    const mora = new Map(), entra = new Map();
    for (const a of s.agents) { if (vivo(a)) { (mora.get(a.cave) || mora.set(a.cave, []).get(a.cave)).push(a); const c = a.dentro?.caverna; if (c) (entra.get(c) || entra.set(c, []).get(c)).push(a) } }
    return s.world.caves.filter(c => !c.camp && !c.dead).map((c, i) => {
      const sabem = s.agents.map(a => a.grutas?.get(c.uid)).filter(k => k && k.nivel >= 0), bens = new Map();
      for (const k of sabem) for (const b of k.bens) bens.set(b.k, Math.max(bens.get(b.k) || 0, b.n));
      return { c, i: i + 1, prof: c.prof || 1, moram: mora.get(c) || [], dentro: entra.get(c) || [], dono: Social.owner(s, c), acordos: s.pacts.filter(p => !p.misunderstood && p.ta.concat(p.tb).some(x => x.obj === c.uid)),
        sabem: sabem.length, ate: sabem.reduce((v, k) => Math.max(v, k.nivel), -1), bens: [...bens.keys()], urso: c.status === 'hibernating', fechada: c.closed || null,
        ar: ar(s, c), escora: !!c.escora, temem: s.agents.filter(a => vivo(a) && a.medoCaverna?.get(c.uid) > 0).length, armas: (s.arapucas || []).filter(p => p.c === c).length };
    });
  }
  const cor = d => d.fechada ? '#8b8f96' : d.urso ? '#a0632e' : d.moram.length ? '#e0a83a' : '#5fbf5f';
  function mapa(s, l) {
    const W = s.world, w = 420, k = w / W.w, h = Math.round(W.h * k);
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="max-width:100%;height:auto;background:#0002;border-radius:8px" role="img" aria-label="Mapa das cavernas">` +
      l.map(d => { const x = (d.c.x * k).toFixed(1), y = (d.c.y * k).toFixed(1), r = d.prof >= 3 ? 9 : 6.5; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor(d)}" stroke="#1b1d22" stroke-width="${d.prof >= 3 ? 3 : 1}"/>` + (l.length <= 40 ? `<text x="${x}" y="${(+y + 3).toFixed(1)}" font-size="8" text-anchor="middle" fill="#1b1d22">${d.i}</text>` : '') }).join('') + '</svg>';
  }
  function panel(s, { help, n, safe }) {
    const l = dados(s), T = s.tot || {}, esc = s.cfg.cavernasEscassas === 1, nome = a => safe(a.name), linha = (a, b) => `<div class="an-line"><span>${a}</span><strong>${b}</strong></div>`;
    if (!l.length) return `<section class="an-block an-gap"><h3>Cavernas</h3>${help('Não há cavernas neste vale.')}</section>`;
    const bola = (c, t) => `<span style="white-space:nowrap;margin-right:12px"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c}"></span> ${t}</span>`;
    const vistas = l.filter(d => d.moram.length || d.dentro.length || d.dono || d.acordos.length || d.sabem || d.urso || d.fechada || d.temem || d.armas), mostra = (esc ? l : vistas).slice(0, 24);
    const estado = d => [d.urso ? 'urso hibernando' : '', d.fechada ? (d.fechada.modo === 'queda' ? 'boca derrubada' : 'tampada') : '', d.ar < .35 ? 'pouco ar' : '', d.escora ? 'escorada' : '', d.armas ? 'armadilha dentro' : '', d.temem ? d.temem + (d.temem > 1 ? ' pessoas a temem' : ' pessoa a teme') : ''].filter(Boolean).join(', ') || '—';
    const gente = d => d.moram.length ? d.moram.slice(0, 3).map(nome).join(', ') + (d.moram.length > 3 ? ' e mais ' + (d.moram.length - 3) : '') : 'ninguém';
    const resource=k=>{const color=typeof MineracaoCaverna!=='undefined'&&MineracaoCaverna.colors[k];return (color?'<span style="display:inline-block;width:9px;height:9px;background:'+color+';border:1px solid #999;border-radius:2px;margin-right:3px"></span>':'')+safe(s.econ.GOODS[k]?.name||k)};
    const achou = d => !esc ? '—' : d.sabem ? d.sabem + (d.sabem > 1 ? ' pessoas conhecem ' : ' pessoa conhece ') + 'até ' + NIVEL[d.ate + 1] + (d.bens.length ? ': ' + d.bens.map(resource).join(', ') : '') : 'ninguém entrou';
    const tabela = mostra.length ? `<div style="overflow-x:auto"><table class="an-gap" style="width:100%;text-align:left"><tr><th>Nº</th><th>Tipo</th><th>Quem mora</th><th>Dentro agora</th><th>Quem reivindica</th><th>Acordo que vale</th><th>O que se conhece</th><th>Situação</th></tr>` +
      mostra.map(d => `<tr><td>${d.i}</td><td>${d.prof >= 3 ? 'profunda' : 'rasa'}</td><td>${gente(d)}</td><td>${d.dentro.length}</td><td>${d.dono ? safe(s.all[d.dono.id]?.name || '?') : 'ninguém'}</td><td>${d.acordos.length ? safe(d.acordos[0].label) + (d.acordos.length > 1 ? ' (+' + (d.acordos.length - 1) + ')' : '') : '—'}</td><td>${achou(d)}</td><td>${estado(d)}</td></tr>`).join('') + '</table></div>' +
      (mostra.length < (esc ? l : vistas).length ? help('Mostrando as primeiras 24.') : '') : help('Ninguém usou nem reivindicou uma caverna ainda.');
    return `<section class="an-block an-gap"><h3>Cavernas</h3>${help(l.length + ' no vale, ' + l.filter(d => d.prof >= 3).length + ' profundas (borda grossa), ' + l.filter(d => d.moram.length).length + ' com moradores.')}${mapa(s, l)}
      <div class="an-description">${bola('#5fbf5f', 'sem morador')}${bola('#e0a83a', 'com moradores')}${bola('#a0632e', 'urso')}${bola('#8b8f96', 'fechada')}</div>${tabela}</section>
      <div class="an-columns an-gap"><section class="an-block"><h3>Exploração</h3>${esc ? linha('Idas à entrada, galeria e fundo', n(T.grutaVista_0 || 0) + ' / ' + n(T.grutaVista_1 || 0) + ' / ' + n(T.grutaVista_2 || 0)) + linha('Vezes que alguém contou a outro', n(T.grutaContada || 0)) + linha('Mapas riscados e lidos', n(T.grutaMapa || 0) + ' / ' + n(T.grutaMapaLido || 0)) + linha('Exploracoes de veio',n(T.grutaMineracao||0)) : help('Só há exploração com cavernas escassas (menu, aba Mundo).')}</section>
      <section class="an-block"><h3>Acidentes, ursos e bloqueios</h3>${linha('Ursos que hibernaram em cavernas', n(T.ursoHiberna || 0))}${linha('Invasões de urso em abrigo ocupado', n(T.ursoInvadiuOcupada || 0))}${linha('Pessoas expulsas por urso', n(T.ursoExpulsos || 0))}${linha('Ursos barrados na entrada', n(T.ursoBarrado || 0))}${linha('Cavernas fechadas e reabertas', n(['urso', 'esconder', 'negar', 'sepultar'].reduce((v, m) => v + (T['tampa_' + m] || 0), 0)) + ' / ' + n(T.tampaReaberta || 0))}${linha('Pessoas trancadas / mortas presas', n(T.tampaPresos || 0) + ' / ' + n(T.tampaMortos || 0))}</section>
      ${riscos(s, T, linha, help, n)}${armas(s, T, linha, help, n)}</div>`;
  }
  function riscos(s, T, linha, help, n) {
    const t = k => n(T['risco' + k] || 0), on = typeof Riscos !== 'undefined' && Riscos.on(s);
    return `<section class="an-block"><h3>Riscos no fundo</h3>${on ? linha('Descidas com pouco ar / sem ar', t('ArBaixo') + ' / ' + t('SemAr')) + linha('Desabamentos / que fecharam a boca', t('Desabamento') + ' / ' + t('Preso')) + linha('Ataques de morcego / raiva', t('Morcego') + ' / ' + t('Raiva')) + linha('Mal do pulmão', t('Pulmao')) + linha('Galerias escoradas', t('Escora')) + linha('Pessoas que temem alguma caverna', n(s.agents.filter(a => vivo(a) && a.medoCaverna?.size).length)) : help('Só há riscos com cavernas escassas e a opção "Riscos no fundo" (menu, aba Mundo).')}</section>`;
  }
  // O que as pessoas esperam de cada lugar, a mesma conta de arapuca.js: todos começam igual e mudam com o que viram.
  function armas(s, T, linha, help, n) {
    if (typeof Arapuca === 'undefined' || !Arapuca.on(s)) return `<section class="an-block"><h3>Armadilhas de urso</h3>${help('Desligadas no menu, aba Mundo.')}</section>`;
    const t = k => n(T['arapuca' + k] || 0), G = s.agents.filter(a => vivo(a) && a.adult), viu = G.filter(a => ['aberto', 'caverna'].some(l => a.arapucaSaber?.[l]?.t > 0)), m = l => viu.reduce((v, a) => { const k = a.arapucaSaber[l]; return v + (1 + k.a) / (10 + k.t) }, 0) / viu.length;
    return `<section class="an-block"><h3>Armadilhas de urso</h3>${linha('Armadas no mato / na caverna', t('Armada_aberto') + ' / ' + t('Armada_caverna'))}${linha('Ursos pegos no mato / na caverna', t('Urso_aberto') + ' / ' + t('Urso_caverna'))}${linha('Pegos na armadilha da entrada', t('Entrada'))}${linha('Pessoas feridas por elas', t('Ferido'))}${viu.length ? linha('Chance que se espera no mato / na caverna', Math.round(100 * m('aberto')) + '% / ' + Math.round(100 * m('caverna')) + '%') + help(viu.length + (viu.length > 1 ? ' pessoas já viram ou ouviram falar de uma.' : ' pessoa já viu ou ouviu falar de uma.')) : help('Ninguém tem experiência com elas: todos esperam o mesmo dos dois lugares.')}</section>`;
  }
  // Frase do painel da caverna clicada.
  function conhecida(s, c) {
    if (s.cfg.cavernasEscassas !== 1) return 'Só se conhece a entrada.';
    let q = 0, m = -1; for (const a of s.agents) { const k = a.grutas?.get(c.uid); if (k && k.nivel >= 0) { q++; m = Math.max(m, k.nivel) } }
    return q ? q + (q > 1 ? ' pessoas a conhecem' : ' pessoa a conhece') + ', até ' + NIVEL[m + 1] + '.' : 'Ninguém a explorou ainda.';
  }
  return { dados, panel, conhecida };
})();
