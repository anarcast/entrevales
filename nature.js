/* Natureza: lotes com fertilidade oculta, jazidas, depósitos de cada bioma e animais.
   Tudo é gerado a partir da semente para que cenários com a mesma semente sejam comparáveis.
   Os estoques vivos (peixes, junco, trigo selvagem, caça) se regeneram de forma logística:
   crescem devagar quando há pouco e quando estão perto do limite, e podem colapsar se explorados demais. */
const Nature = (() => {
  'use strict';
  const CELL = 48;
  function noise(rng, cols, rows, scale) {
    const gw = Math.ceil(cols / scale) + 3, gh = Math.ceil(rows / scale) + 3, g = [];
    for (let i = 0; i < gw * gh; i++) g.push(rng());
    const sm = t => t * t * (3 - 2 * t);
    return (c, r) => {
      const x = c / scale, y = r / scale, i = Math.floor(x), j = Math.floor(y), u = sm(x - i), w = sm(y - j);
      const v = (a, b) => g[a + b * gw];
      return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w;
    };
  }
  // Depósitos: recurso, biomas onde aparecem, quantidade por área, estoque máximo e regeneração.
  // vivo: regeneração logística (pode colapsar); mineral: reposição lenta e constante.
  const DEPOSITS = {
    a: { name: 'barreiro de argila', biomes: ['varzea', 'pantano'], n: 11, max: 9, regen: .02, living: false, bank: [18, 150] },
    j: { name: 'juncal', biomes: ['varzea', 'pantano'], n: 15, max: 7, regen: .09, living: true, bank: [10, 120] },
    p: { name: 'cardume', biomes: null, n: 13, max: 8, regen: .11, living: true, water: true, allee: .14 },
    o: { name: 'veio de cobre', biomes: ['serra', 'deserto'], n: 5, max: 10, regen: .002, living: false },
    fe: { name: 'veio de ferro', biomes: ['serra', 'taiga', 'savana'], n: 6, max: 12, regen: .0015, living: false },
    ag: { name: 'veio de prata', biomes: ['serra'], n: 2.5, max: 6, regen: .001, living: false },
    au: { name: 'aluvião de ouro', biomes: ['serra', 'selva', 'floresta'], n: 2.5, max: 4, regen: .002, living: false, bank: [20, 220] },
    cm: { name: 'afloramento de carvão', biomes: ['taiga', 'serra', 'floresta'], n: 4, max: 12, regen: .001, living: false },
    al: { name: 'algodoal', biomes: ['savana', 'campo', 'selva'], n: 8, max: 5, regen: .07, living: true },
    tu: { name: 'urucuzeiros', biomes: ['selva', 'savana'], n: 5, max: 3, regen: .06, living: true },
    ta: { name: 'anileiras', biomes: ['pantano', 'varzea', 'floresta'], n: 5, max: 3, regen: .06, living: true },
    tj: { name: 'açafroas', biomes: ['campo', 'deserto', 'taiga'], n: 5, max: 3, regen: .06, living: true },
    co: { name: 'coqueiral', biomes: null, island: true, n: 5, max: 6, regen: .06, living: true },
    // Recursos exclusivos de ilhas (SPEC §14.2, #135): sal marinho (conserva melhor que a salina) e especiarias (só crescem na costa insular). Só nascem em ilha (island:true).
    sm: { name: 'salinas marinhas', biomes: null, island: true, n: 2.5, max: 5, regen: .04, living: false },
    fl: { name: 'flores silvestres', biomes: ['campo', 'varzea', 'savana', 'floresta', 'serra', 'selva'], n: 12, max: 3, regen: .09, living: true },
  pu: { name: 'caramujos de púrpura', biomes: null, island: true, n: 2, max: 3, regen: .05, living: true },
    es: { name: 'especiarias das ilhas', biomes: null, island: true, n: 2.5, max: 3, regen: .05, living: true },
    // Carvão das queimadas: só aparece onde uma árvore ardeu (oficios.js), nunca no início.
    cv: { name: 'monte de carvão', biomes: null, n: 0, max: 2, regen: 0, living: false, none: true },
    l: { name: 'salina', biomes: ['campo', 'serra', 'deserto'], n: 4, max: 6, regen: .015, living: false },
    g: { name: 'trigal selvagem', biomes: ['campo', 'savana'], n: 13, max: 5, regen: .07, living: true },
    r: { name: 'roçado de raízes', biomes: ['selva', 'savana', 'floresta'], n: 11, max: 6, regen: .06, living: true, allee: .06 },
    u: { name: 'cogumelos', biomes: ['floresta', 'taiga', 'pantano'], n: 12, max: 4, regen: .16, living: true },
    n: { name: 'castanheiras', biomes: ['taiga', 'floresta', 'selva'], n: 9, max: 6, regen: .05, living: true },
    q: { name: 'pimenteiras e ervas aromáticas', biomes: ['selva', 'savana', 'deserto'], n: 8, max: 3, regen: .08, living: true },
    z: { name: 'ervas medicinais', biomes: ['floresta', 'pantano', 'serra', 'deserto', 'selva', 'taiga'], n: 14, max: 3, regen: .07, living: true, allee: .08 },
    y: { name: 'feijão selvagem', biomes: ['savana', 'campo'], n: 9, max: 5, regen: .07, living: true },
    t: { name: 'tamareiras', biomes: ['deserto', 'savana'], n: 7, max: 6, regen: .05, living: true },
    i: { name: 'colmeias', biomes: ['floresta', 'selva', 'savana'], n: 7, max: 3, regen: .05, living: true, sting: .35 },
    e: { name: 'ninhal', biomes: ['varzea', 'pantano', 'campo', 'savana'], n: 9, max: 3, regen: .12, living: true, allee: .1 }
  };
  // Espécies: tudo o que os outros módulos precisam saber sobre um animal vem desta tabela, não do nome.
  // risk: perigo de caçar; predator: caça gente e animais pequenos; tame: pode ser levado ao cercado (difficulty = dificuldade);
  // milk/eggs: produz leite ou ovos domesticado; venom: picada envenena; crops: revira plantações; draft: puxa carroça.
  const SPECIES = {
    cabra: { name: 'cabra', art: 'uma', hp: 1, tough: .45, meat: 2.6, speed: .7, risk: 0, tame: true, difficulty: 1, milk: true, habitat: ['campo', 'serra', 'savana'], n: 12, docile: true, hide: .4 },
    ovelha: { name: 'ovelha', art: 'uma', hp: 1, tough: .4, meat: 2.4, speed: .65, risk: 0, tame: true, difficulty: .9, wool: true, habitat: ['serra', 'taiga', 'campo'], n: 6, docile: true, hide: .5 },
    tartaruga: { name: 'tartaruga gigante', art: 'uma', hp: 1.5, tough: .35, meat: 4.5, speed: .25, risk: 0, habitat: ['ilha'], n: 9, docile: true, island: true, hide: .3 },
    sucuarana: { name: 'suçuarana', art: 'uma', hp: 1.8, tough: 1.4, meat: 2, speed: 1.55, risk: .8, predator: 1.2, nocturnal: true, habitat: ['serra', 'campo', 'savana', 'floresta'], n: 1.8, hide: .6 },
    cervo: { name: 'cervo', art: 'um', hp: 1, tough: .75, meat: 3.6, speed: 1.25, risk: 0, habitat: ['floresta', 'campo', 'taiga'], n: 8, docile: true, hide: .7 },
    capivara: { name: 'capivara', art: 'uma', hp: 1.2, tough: .5, meat: 3.2, speed: .8, risk: 0, habitat: ['varzea', 'pantano'], n: 7, docile: true, hide: .5 },
    ave: { name: 'ave silvestre', art: 'uma', hp: .6, tough: .3, meat: 1.1, speed: 1.4, risk: 0, tame: true, difficulty: .8, eggs: true, habitat: ['campo', 'savana', 'varzea', 'selva'], n: 10, docile: true, small: true },
    cavalo: { name: 'cavalo', art: 'um', hp: 2, tough: 1.1, meat: 7, speed: 1.3, risk: .15, tame: true, difficulty: 1.9, draft: true, ride: true, habitat: ['campo', 'savana', 'varzea'], n: 3.5, hide: .9 },
    boi: { name: 'boi selvagem', art: 'um', hp: 3, tough: 2, meat: 9, speed: .85, risk: .6, tame: true, difficulty: 2.4, milk: true, draft: true, habitat: ['campo', 'savana'], n: 3.5, hide: 1.4 },
    javali: { name: 'javali', art: 'um', hp: 2, tough: 1.5, meat: 5, speed: .95, risk: .5, crops: true, habitat: ['floresta', 'varzea', 'selva'], n: 5, hide: .7 },
    lobo: { name: 'lobo', art: 'um', hp: 1.6, tough: 1.25, meat: 1.8, speed: 1.35, risk: .7, predator: 1, habitat: ['floresta', 'serra', 'taiga'], n: 3.2, hide: .5 },
    onca: { name: 'onça', art: 'uma', hp: 2, tough: 1.6, meat: 2.2, speed: 1.5, risk: .85, predator: 1.3, nocturnal: true, habitat: ['selva', 'pantano'], n: 1.6, hide: .7 },
    urso: { name: 'urso', art: 'um', hp: 3.5, tough: 2.2, meat: 8, speed: 1, risk: .9, predator: .7, habitat: ['taiga', 'serra'], n: 1.3, hide: 1.2 },
    cobra: { name: 'cobra', art: 'uma', hp: .4, tough: .2, meat: .3, speed: .5, risk: .3, venom: true, habitat: ['selva', 'deserto', 'pantano', 'savana'], n: 6 }
  };
  // Pasto de cada bioma (capim, brotos, folhas ao alcance dos bichos).
  const VEG = { varzea: 1, pantano: .9, selva: 1.1, floresta: .75, campo: .95, savana: .85, taiga: .5, serra: .4, deserto: .12 };
  const FOODDEP = new Set(['p', 'g', 'r', 'u', 'n', 'y', 't', 'i', 'e']);
  const HABITAT = Object.fromEntries(Object.entries(SPECIES).map(([k, v]) => [k, v.habitat]));
  const animalName = n => { const sp = SPECIES[n.species]; return sp ? sp.art + ' ' + sp.name : 'um animal'; };
  function extend(world, cfg) {
    const rng = World.random(cfg.seed + 'nature'); grng = world.grng = rng;
    const foodF = Math.max(.08, (1 - (cfg.scarcityF ?? .25)) / .75), area0 = (world.w * world.h) / (1600 * 1050), dens = Math.pow(area0, -.35), area = area0 * dens, bio = world.biome || (() => 'campo');
    const cols = Math.ceil(world.w / CELL), rows = Math.ceil(world.h / CELL);
    const n1 = noise(rng, cols, rows, 5), n2 = noise(rng, cols, rows, 2);
    const cells = [], BIO_FERT = { varzea: .42, floresta: .08, campo: 0, serra: -.38, pantano: .2, taiga: -.25, selva: .15, savana: -.12, deserto: -.7 };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
      const wet = (world.novo ? world.bankFundo(x, y) < 26 || world.bank(x, y) < 5 : world.bank(x, y) < 26) || world.onBridge(x, y, 14) || y > world.h - 20 || x < 12 || x > world.w - 12;
      const river = Math.max(0, 1 - Math.max(0, world.bank(x, y)) / 260), b = bio(x, y);
      let fert = (world.novo ? world.novo.FERT[world.solo(x, y)] : 0) + .2 + 1.15 * n1(c, r) + .4 * n2(c, r) + .3 * river + BIO_FERT[b];
      // O parâmetro escala o rendimento médio; a variação relativa entre lotes continua a mesma.
      fert = Math.max(.08, Math.min(3, fert * (cfg.fertility ?? 1)));
      cells.push({ id: cells.length, uid: 'p' + cells.length, kind: 'plot', c, r, x, y, fert: wet ? 0 : fert, base: wet ? 0 : fert, biome: b, arable: !wet,
        crop: null, fence: 0, claims: new Map(), guards: new Set(), crew: 0, veg: wet ? 0 : .15 * VEG[b] * (.7 + .3 * rng()), vegMax: wet ? 0 : .15 * VEG[b] });
    }
    const cellAt = (x, y) => {
      const c = Math.max(0, Math.min(cols - 1, Math.floor(x / CELL))), r = Math.max(0, Math.min(rows - 1, Math.floor(y / CELL)));
      return cells[r * cols + c];
    };
    const near = (list, x, y, d) => list.some(p => Math.abs(p.x - x) < d && Math.hypot(p.x - x, p.y - y) < d);
    // Pedra aparece em terrenos áridos e rochosos: serra e deserto.
    const rocks = [], target = Math.round((12 + 70 * (1 - (cfg.scarcityS ?? .35))) * area);
    const quarries = [];
    for (let it = 0; it < 3000 && quarries.length < Math.round(9 * area); it++) {
      const x = 80 + rng() * (world.w - 160), y = 90 + rng() * (world.h - 170);
      const b=bio(x,y);
      if (world.novo ? world.pedregoso(x, y) : (b==='serra'||b==='deserto')&&rng()< (b==='serra'?1:.65)) quarries.push({ x, y });
    }
    if (!quarries.length) for(let it=0;it<12000&&!quarries.length;it++){
      const x=80+rng()*(world.w-160),y=90+rng()*(world.h-170),b=bio(x,y);
      if(world.novo?world.bankFundo(x,y)>40:b==='serra'||b==='deserto')quarries.push({x,y});
    }
    for (let it = 0; it < 24000 && quarries.length && rocks.length < target; it++) {
      const q = quarries[it % quarries.length];
      const x = Math.round(q.x + (rng() - .5) * 260), y = Math.round(q.y + (rng() - .5) * 200);
      if (x < 20 || x > world.w - 20 || y < 40 || y > world.h - 20) continue;
      if (!(world.novo || ['serra','deserto'].includes(bio(x,y))) || world.bank(x, y) < 30 || world.onBridge(x, y, 16) || near(world.caves, x, y, 42) || near(world.funds, x, y, 55) ||
          near(world.trees, x, y, 20) || near(world.paths, x, y, 16) || near(rocks, x, y, 34)) continue;
      const max = 6 + Math.floor(rng() * 7);
      rocks.push({ id: rocks.length, uid: 'r' + rocks.length, kind: 'rock', x, y, stock: max, max, variant: Math.floor(rng() * 12),
        claims: new Map(), guards: new Set(), crew: 0, biome: bio(x, y) });
    }
    // Depósitos de cada bioma.
    const deposits = [];
    for (const [res, d] of Object.entries(DEPOSITS)) {
      if (d.none) continue;
      // A escassez de alimentos vale para toda comida silvestre, não só para as frutas (0,25 é o padrão).
      const want = Math.max(FOODDEP.has(res) ? 1 : 2, Math.round(d.n * area * (FOODDEP.has(res) ? foodF : 1)));
      let made = 0;
      for (let it = 0; it < 20000 && made < want; it++) {
        const x = Math.round(20 + rng() * (world.w - 40)), y = Math.round(50 + rng() * (world.h - 80)), b = world.bank(x, y);
        if (d.water) { if (b > -4 || b < -16 || world.onBridge(x, y, 30)) continue }
        else {
          if (b < 22 || world.onBridge(x, y, 16)) continue;
          const isl = world.island ? world.island(x, y) : false;
          if (d.island ? !isl : (isl && FOODDEP.has(res) && rng() < .5)) continue;
          if (d.biomes && !d.biomes.includes(bio(x, y))) continue;
          if (d.bank && (b < d.bank[0] || b > d.bank[1])) continue;
          if (near(world.caves, x, y, 34) || near(world.funds, x, y, 50) || near(world.trees, x, y, 18) || near(rocks, x, y, 24)) continue;
        }
        if (near(deposits, x, y, d.water ? 70 : 44)) continue;
        // O primeiro bioma da lista é onde o recurso é mais farto.
        const best = d.biomes ? (bio(x, y) === d.biomes[0] ? 1.35 : .8) : 1;
        const max = d.max * (.75 + .5 * rng()) * best * (FOODDEP.has(res) ? Math.sqrt(foodF) : 1);
        deposits.push({ id: deposits.length, uid: 'd' + deposits.length, kind: 'deposit', res, x, y, stock: max * (.6 + .4 * rng()), max,
          regen: d.regen, living: d.living, variant: Math.floor(rng() * 12), biome: d.water ? 'rio' : bio(x, y),
          allee: d.allee, sting: d.sting, claims: new Map(), guards: new Set(), crew: 0 });
        made++;
      }
    }
    // Animais conforme o hábitat de cada espécie.
    const animals = [];
    const spawn = (species, wild = true) => {
      for (let it = 0; it < 4000; it++) {
        const x = 30 + rng() * (world.w - 60), y = 50 + rng() * (world.h - 90);
        if (world.bank(x, y) < 20 || near(world.funds, x, y, 150)) continue;
        // Hábitat rígido: cada espécie só nasce no seu bioma; as das ilhas só nas ilhas, e o continente não povoa as ilhas.
        const isl = world.island ? world.island(x, y) : false, sp0 = SPECIES[species];
        if (sp0.island ? !isl : (isl && species !== 'ave')) continue;
        if (!sp0.island && !HABITAT[species].includes(bio(x, y))) continue;
        animals.push(makeAnimal(animals.length, species, x, y, wild));
        return;
      }
    };
    // Só nasce uma espécie onde há algum hábitat dela; a densidade é por área do bioma, não do mapa.
    const bioArea = {}; for (const c of cells) if (c.arable) bioArea[c.biome] = (bioArea[c.biome] || 0) + 1;
    if (world.island) for (const c of cells) if (c.arable && world.island(c.x, c.y)) { bioArea.ilha = (bioArea.ilha || 0) + 1; c.island = true; }
    const share = sp => SPECIES[sp].habitat.reduce((v, b) => v + (bioArea[b] || 0), 0) / Math.max(1, cells.length);
    const n = {};
    for (const [sp, d] of Object.entries(SPECIES)) n[sp] = d.island ? (world.islands?.length ? Math.round(3 * world.islands.length * (cfg.docile ?? 1)) : 0) : Math.round(d.n * area * Math.min(1.6, 2.2 * share(sp)) * (d.docile ? (cfg.docile ?? 1) : (cfg.wild ?? 1)) * (d.predator ? 1 : foodF));
    for (const [sp, k] of Object.entries(n)) for (let i = 0; i < k; i++) spawn(sp);
    // Margens do rio onde aparecem conchas: sem uso material, só valor cultural.
    const shores = [];
    for (let it = 0; it < 12000 && shores.length < Math.round(26 * Math.sqrt(area)); it++) {
      const x = 20 + rng() * (world.w - 40), y = 50 + rng() * (world.h - 80), b = world.bank(x, y);
      if (b < 12 || b > 26 || world.onBridge(x, y, 20) || near(shores, x, y, 70)) continue;
      shores.push({ id: shores.length, uid: 'h' + shores.length, kind: 'shore', x: Math.round(x), y: Math.round(y), stock: 1.5 + rng(), max: 2.6,
        claims: new Map(), guards: new Set(), crew: 0 });
    }
    // Toda lagoa tem ao menos um cardume; cada cardume sabe a que corpo d'água pertence.
    for (const l of world.lakes || []) {
      if (l.sal) continue; if (!deposits.some(d => d.res === 'p' && (world.novo ? world.lagoDe(d.x, d.y) === l : false) || d.res === 'p' && Math.hypot((d.x - l.x) / l.rx, (d.y - l.y) / l.ry) < 1.05)) {
        const max = 9 + 3 * rng();
        deposits.push({ id: deposits.length, uid: 'd' + deposits.length, kind: 'deposit', res: 'p', x: Math.round(l.x + (world.novo ? 0 : l.rx * .55)), y: Math.round(l.y),
          stock: max * .85, max, regen: DEPOSITS.p.regen, living: true, variant: 1, biome: 'lagoa', claims: new Map(), guards: new Set(), crew: 0 });
      }
    }
    for (const d of deposits) if (d.res === 'p') {
      const l = world.novo ? world.lagoDe(d.x, d.y) : (world.lakes || []).find(l => Math.hypot((d.x - l.x) / l.rx, (d.y - l.y) / l.ry) < 1.1);
      d.water = l ? 'lagoa ' + (l.id + 1) : 'rio'; d.allee = DEPOSITS.p.allee; d.biome = l ? 'lagoa' : 'rio';
    }
    world.shores = shores; world.deposits = deposits;
    world.CELL = CELL; world.cols = cols; world.rows = rows; world.cells = cells; world.cellAt = cellAt;
    world.rocks = rocks; world.animals = animals; world.targets = n; world.HABITAT = HABITAT;
    return world;
  }
  let serial = 0;
  // Genes de comportamento: ousadia (foge menos de gente), velocidade, andança e gosto por andar em bando.
  // Herdam-se da mãe e do pai, com mutação pequena. A caça e a fome selecionam.
  const gauss = r => { let v = 0; for (let i = 0; i < 4; i++) v += r(); return (v - 2) / 1.15; };
  function genesOf(r, ma, pa) {
    const g = {};
    for (const k of ['bold', 'speed', 'roam', 'herd']) {
      const base = ma && pa ? (ma[k] + pa[k]) / 2 : ma ? ma[k] : .5 + .15 * gauss(r);
      g[k] = Math.max(0, Math.min(1, base + .06 * gauss(r)));
    }
    return g;
  }
  let grng = Math.random;
  // O sorteio dos bichos que nascem é o da partida corrente (economy.js, bind).
  const use = s => { grng = s.world.grng || grng; };
  function makeAnimal(id, species, x, y, wild = true, genes = null) {
    const sp = SPECIES[species], g = genes || genesOf(grng);
    const base = { hp: sp.hp, tough: sp.tough * (.8 + .4 * (1 - g.bold)), meat: sp.meat, speed: sp.speed * (.85 + .3 * g.speed) };
    return Object.assign({ id, uid: 'n' + id + '_' + (serial++), kind: 'animal', species, x, y, tx: x, ty: y, dir: 1, walking: false, wild, pen: null,
      tamer: null, dead: false, cool: 0, claims: new Map(), guards: new Set(), crew: 0, born: 0, genes: g, food: .75, age: 6 + 20 * grng(), gen: 0 }, base);
  }
  // ---------- Ecossistema: pasto, fome, envelhecimento e reprodução ----------
  // Dieta: pasto (capim e folhas do chão), onívoro (pasto, frutas caídas, ninhos) ou carne (só o que caça).
  const DIET = { ovelha: 'pasto', tartaruga: 'pasto', sucuarana: 'carne', cabra: 'pasto', cervo: 'pasto', capivara: 'pasto', boi: 'pasto', cavalo: 'pasto', ave: 'onivoro', javali: 'onivoro', urso: 'onivoro', lobo: 'carne', onca: 'carne', cobra: 'carne' };
  const BREED = { ovelha: .17, tartaruga: .05, sucuarana: .05, ave: .3, cabra: .18, capivara: .18, javali: .16, cervo: .13, cobra: .1, boi: .07, cavalo: .09, lobo: .08, onca: .05, urso: .04 };
  const LIFE = { ovelha: 40, tartaruga: 120, sucuarana: 55, ave: 25, cobra: 30, cabra: 40, capivara: 40, javali: 45, cervo: 45, lobo: 50, onca: 55, boi: 60, cavalo: 55, urso: 70 };
  function ecoMinute(s, m) {
    const W = s.world, rng = s.rng; grng = W.grng = rng;
    // Pasto: cresce em direção ao máximo do bioma, mais rápido com clima bom.
    for (const c of W.cells) if (c.vegMax > 0 && c.veg < c.vegMax) c.veg = Math.min(c.vegMax, c.veg + .06 * c.vegMax * (s.grow ? s.grow(c) : 1) * (.3 + c.veg / c.vegMax));
    const count = {};
    for (const n of W.animals) if (!n.dead && n.wild) count[n.species] = (count[n.species] || 0) + 1;
    const born = [];
    let starved = 0, old = 0;
    for (const n of W.animals) {
      if (n.dead) continue;
      const sp = SPECIES[n.species], diet = DIET[n.species];
      n.age = (n.age || 0) + 1;
      // Fome: o corpo gasta conforme o tamanho e a pressa.
      n.food = (n.food ?? .7) - .028 * Math.sqrt(sp.hp) * (.7 + .6 * (n.genes?.speed ?? .5)) * (n.wild ? 1 : .8) * (typeof UrsoFome !== 'undefined' ? UrsoFome.metab(s, n) : 1);
      if (diet !== 'carne') {
        const c = W.cellAt(n.x, n.y), want = Math.min(.12, 1 - n.food);
                // Pasta em volta de onde está (o lote e os vizinhos).
        if (c) for (let dr = -1; dr <= 1 && n.food < .98; dr++) for (let dc = -1; dc <= 1; dc++) {
          const q = W.cells[(c.r + dr) * W.cols + (c.c + dc)]; if (!q || !q.veg || Math.abs(q.c - c.c) > 1) continue;
          const x = Math.min(q.neve >= 2 ? .35 * q.veg : q.veg, want - (n.food - (1 - want))); if (x <= 0) break; q.veg -= x; n.food += x;
        }
        // Na falta de pasto, o cercado ganha um pouco de forragem de quem cuida.
        if (!n.wild && n.food < .3) n.food += .06;
        if (diet === 'onivoro' && n.food < .8) {
          const t = W.trees.find(t => t.type === 'fruit' && !t.removed && t.stock > .2 && Math.abs(t.x - n.x) < 50 && Math.abs(t.y - n.y) < 50);
          if (t) { t.stock -= .15; n.food += .1; }
        }
      } else if (n.species === 'cobra') {
        // Cobras comem pequenos bichos que não aparecem no mapa: vão bem no hábitat e mal fora dele.
        if (sp.habitat.includes(W.biome(n.x, n.y))) n.food += .05;
      }
      n.food = Math.min(1, n.food);
      if (n.food <= 0) { n.dead = true; n.starved = true; n.cause = 'fome'; starved++; continue; }
      if (n.age > LIFE[n.species] * (.8 + .4 * rng()) && rng() < .1) { n.dead = true; n.cause = 'velhice'; old++; continue; }
      // Reprodução: bem alimentado, adulto, com par da mesma espécie por perto; muito bicho junto atrapalha.
      if (n.wild && n.food > .6 && n.age > 8 && rng() < BREED[n.species] * (s.cfg.ecology ?? 1)) {
        const mate = W.animals.find(o => o !== n && !o.dead && o.wild && o.species === n.species && Math.abs(o.x - n.x) < 120 && Math.abs(o.y - n.y) < 120);
        const cap = (W.targets[n.species] || 3) * 1.6;
        if (mate && (count[n.species] || 0) < cap) {
          const g = genesOf(rng, n.genes, mate.genes);
          const b = makeAnimal(W.animals.length + born.length, n.species, n.x + (rng() - .5) * 20, n.y + (rng() - .5) * 14, true, g);
          b.age = 0; b.food = .6; b.gen = Math.max(n.gen || 0, mate.gen || 0) + 1; born.push(b);
          n.food -= .3; count[n.species] = (count[n.species] || 0) + 1;
        }
      }
    }
    for (const b of born) { if (W.bank(b.x, b.y) > 10) { W.animals.push(b); s.register(b); } }
    m.animalBirths = (m.animalBirths || 0) + born.length; m.animalStarved = (m.animalStarved || 0) + starved; m.animalOld = (m.animalOld || 0) + old;
    // Média dos genes por espécie: mostra a seleção acontecendo (por exemplo, bichos mais ariscos onde se caça muito).
    const gm = {};
    for (const n of W.animals) if (!n.dead && n.wild && n.genes) { const g = gm[n.species] ??= { n: 0, bold: 0, speed: 0, herd: 0, roam: 0 }; g.n++; for (const k of ['bold', 'speed', 'herd', 'roam']) g[k] += n.genes[k]; }
    for (const g of Object.values(gm)) for (const k of ['bold', 'speed', 'herd', 'roam']) g[k] /= g.n;
    m.genes = gm; m.vegMean = W.cells.filter(c => c.vegMax > 0).reduce((v, c) => v + c.veg / c.vegMax, 0) / Math.max(1, W.cells.filter(c => c.vegMax > 0).length);
  }
  // Regeneração dos depósitos, chamada a cada 10 subpassos.
  // Peixes têm limiar de colapso: abaixo dele o cardume não se reproduz o bastante e some.
  // Nos rios chegam alguns peixes dos cardumes vizinhos; numa lagoa isolada, o que se perde não volta.
  function regrow(world, growth, dtMin, events) {
    for (const d of world.deposits) {
      if (d.living) {
        const x = d.stock / d.max;
        // Plantas silvestres crescem conforme o clima da região (secas e geadas pesam); peixes não.
        let g = d.regen * growth * x * (1 - x) * (world.growAt && !d.water ? world.growAt(d) : 1);
        if (d.allee) g *= (x - d.allee) / Math.max(.05, x + d.allee);
        let imm = d.allee ? 0 : .0015 * growth;
        if (d.allee && d.water === 'rio') {
          let nb = 0;
          for (const e of world.deposits) if (e !== d && e.res === 'p' && e.water === 'rio' && (world.aoLongo ? world.aoLongo(e, d) : Math.abs(e.y - d.y)) < 520 && e.stock > e.max * .3) nb++;
          imm = .0012 * growth * Math.min(3, nb);
        }
        d.stock = Math.max(0, Math.min(d.max, d.stock + d.max * (g + imm) * dtMin));
        if (d.allee && d.stock < d.max * .015 && !d.extinct) { d.extinct = true; d.stock = 0; if (events) events.push(d) }
        if (d.extinct && d.stock > d.max * .1) d.extinct = false;
      } else if (d.stock < d.max) d.stock = Math.min(d.max, d.stock + d.max * d.regen * growth * .2 * dtMin);
    }
  }
  return { use, extend, makeAnimal, regrow, ecoMinute, genesOf, CELL, DEPOSITS, HABITAT, SPECIES, DIET, LIFE, BREED, animalName };
})();
