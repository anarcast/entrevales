// Ensaio das doenças hereditárias (hereditarias.js). Sem Node: roda em Web Workers no navegador, um por cenário.
// Uso, da raiz: python ensaios/scripts/ensaio-hereditarias.py <pasta> · python -m http.server -d <pasta> ·
// abrir http://localhost:8000/#genes;off,10,a1;matar,10,a1  (cada cenário é modo,minutos,semente[,cena[,pressão]])
// modos: genes (herança sorteada) · sem (módulo fora) · off (cfg.hereditarias=0) · on · amparar · negar · matar · poupar · boicotar (norma imposta)
onmessage = ev => {
  const [modo = 'on', min = '20', seed = 'a1', cena = '', pressao = ''] = ev.data.split(',');
  const H = typeof Heredit !== 'undefined' ? Heredit : null;
  const show = x => postMessage(x);
  try {
    if (modo === 'genes') {
      // Pais sintéticos com todas as combinações de cópias: a fração de filhos doentes deve seguir Mendel.
      const lines = [];
      for (const [k, D] of Object.entries(H.DIS)) for (const [cm, cf] of [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]]) {
        const s = { cfg: { seed: 'g' + k + cm + cf }, all: [] };
        s.all[0] = { id: 0, herg: { sangue: cm, juntas: cm } }; s.all[1] = { id: 1, herg: { sangue: cf, juntas: cf } };
        const N = 4000; let traco = 0, doente = 0;
        for (let i = 2; i < N + 2; i++) { const g = H.genes(s, s.all[i] = { id: i, mother: 0, father: 1 }); if (g[k]) traco++; if (g[k] >= (D.dom ? 1 : 2)) doente++; }
        lines.push(D.name + ' | mãe ' + cm + ' pai ' + cf + ' | com traço ' + (100 * traco / N).toFixed(1) + '% | doentes ' + (100 * doente / N).toFixed(1) + '%');
      }
      return show('\n' + lines.join('\n'));
    }
    const norma = { amparar: 'ampararHeredit', negar: 'negarAmparoHeredit', matar: 'matarFilhoHeredit', poupar: 'pouparFilhoHeredit', boicotar: 'boicotarHeredit' }[modo];
    const cfg = { ...Economy.defaults(), seed, hereditarias: modo === 'off' ? 0 : 1 };
    // Nos ensaios de norma o traço é mais comum, para haver casos.
    if (norma || modo === 'on3') cfg.hereditariasFreq = cena ? 20 : 3;
    // 5º campo: pressão social (cfg.pressure), para ver a obrigação pesada contra as outras tarefas.
    if (pressao) cfg.pressure = +pressao;
    const w = World.make(cfg); cfg.population = Math.min(cfg.population, w.caves.length);
    const s = Economy.create(cfg, w, World.random(cfg.seed + 'sim'));
    const t0 = Date.now();
    let parou = 0, errMax = 0;
    // Cena (4º campo = 'cena'): todos têm o traço, e a cada 2 min os filhos passam fome e os pais recebem comida.
    const inicio = {};
    const armar = () => { for (const k of s.agents) { const p = s.all[k.mother]; if (!p || p.dead) continue; k.energy = Math.min(k.energy, 30); k.x = p.x + 12; k.y = p.y; p.stock.f += 3; s.acc.produced.f += 3; } };
    const posse = new Set();
    for (let t = 0; t < +min * 120; t++) {
      // A norma imposta é reposta a cada minuto (a difusão pode abandoná-la).
      if (norma && t % 120 === 0 && !s.rules.some(r => r.kind === norma)) Social.register(s, norma, 0, false);
      if (cena && t % 240 === 1) armar();
      Economy.advance(s);
      errMax = Math.max(errMax, Math.abs(s.stats?.error || 0));
      if (cena) for (const a of s.agents) if (a.task && !posse.has(a.task)) { posse.add(a.task); if (a.task.kind === 'assault' || a.task.kind === 'amparar') inicio[a.task.kind] = (inicio[a.task.kind] || 0) + 1; }
      // Limite de tempo real: devolve o que simulou.
      if (t % 120 === 119 && Date.now() - t0 > 80000) { parou = (t + 1) / 120; break; }
    }
    let h = 0; for (const a of s.agents) h = (h * 31 + Math.round(a.x * 100) + 7 * Math.round(a.y * 100) + 13 * Math.round(a.energy * 100)) % 1000000007;
    const out = { modo, min: parou || +min, seed, vivos: s.agents.length, pessoas: s.all.length, assinatura: h, errMax, segundos: Math.round((Date.now() - t0) / 1000) };
    if (H && modo !== 'off') {
      out.heranca = H.summary(s);
      out.tot = Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('heredit')));
      out.normas = s.rules.filter(r => /Heredit/.test(r.kind)).map(r => r.kind);
      out.tarefas = inicio;
      out.costumes = Object.fromEntries(Object.entries(s.conventions || {}).filter(([k]) => /Heredit/.test(k)).map(([k, c]) => [k, Object.keys(c.votes).length]));
    }
    show(JSON.stringify(out));
  } catch (e) { show('ERRO ' + e.stack); }
};
