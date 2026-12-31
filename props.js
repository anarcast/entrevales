/* Sprites adicionais em pixel art: animais, jazidas, plantações, cercas, melhorias e ícones. */
const Props = (() => {
  'use strict';
  const cache = new Map();
  function canvas(key, w, h, paint) {
    if (!cache.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); cache.set(key, c) }
    return cache.get(key);
  }
  function plot(g, rows, colors, size = 1, x0 = 0, y0 = 0) {
    rows.forEach((l, y) => [...l].forEach((ch, x) => { if (colors[ch]) { g.fillStyle = colors[ch]; g.fillRect(x0 + x * size, y0 + y * size, size, size) } }));
  }
  const flip = (rows) => rows.map(r => [...r].reverse().join(''));
  // Animais virados para a direita. Duas poses de pernas.
  const BODY = {
    cabra: { rows: [
      '............k...', '...........kwk..', '..........owwwo..', '..ooooooooowwbo..', '.owwwwwwwwwwwwo..',
      'twwwwwwwwwwwwo...', '.owwwwwwwwwwwo...', '.oggwwwwwwwggo...'],
      legs: [['..olo......olo..', '..olo......olo..', '..oo.......oo...'], ['...olo....olo...', '..olo......olo..', '..oo........oo..']],
      colors: { o: '#3a2f3a', w: '#f4efe2', g: '#d6ccb9', k: '#8d6a48', b: '#241a26', l: '#a39684', t: '#f4efe2' } },
    javali: { rows: [
      '................', '...oooooooo......', '..obbbbbbbboo....', '.obbbbbbbbbbbooo.', 'obbbbbbbbbbbbbebo',
      'obbbbbbbbbbbbbbsso', '.obddbbbbbbbbbbo..', '..obddddddddbbo...'],
      legs: [['...odo....odo....', '...odo....odo....', '...oo.....oo.....'], ['..odo......odo...', '...odo....odo....', '...oo.....oo.....']],
      colors: { o: '#24181e', b: '#6b4636', d: '#4a2f27', e: '#f7e27a', s: '#f3ead8' } },
    lobo: { rows: [
      '.............o.o..', '............ogogo.', '...........ogggggo', '.oooooooooogggeggo', 'tgggggggggggggggo.',
      'ttgggggggggggggoo.', '.oggllllllllggo...', '..ogglllllllggo...'],
      legs: [['...ogo.....ogo....', '...ogo.....ogo....', '...oo......oo.....'], ['..ogo.......ogo...', '...ogo.....ogo....', '...oo.......oo....']],
      colors: { o: '#232330', g: '#7f8496', l: '#b9bccb', e: '#ffd35a', t: '#6c7184' } },
    cervo: { rows: [
      '...........k.k...', '...........kok....', '..........obbbo...', '..oooooooobbbebo..', '.obbbbbbbbbbbbo...',
      'tbbbbbbbbbbbbo....', '.obbbbbbbbbbbo....', '..obwwwwwwwbo.....'],
      legs: [['..olo......olo...', '..olo......olo...', '..oo.......oo....'], ['...olo....olo....', '..olo......olo...', '..oo........oo...']],
      colors: { o: '#2e2018', b: '#a8693c', w: '#e9d3b4', k: '#d9c09a', e: '#1b1414', l: '#6d4a2e', t: '#e9d3b4' } },
    capivara: { rows: [
      '................', '..........oooo..', '..oooooooobbbbo.', '.obbbbbbbbbbbebo', 'obbbbbbbbbbbbbbo', 'obddbbbbbbbbbbo.', '.oddddddddddoo..'],
      legs: [['..oo.......oo...', '..oo.......oo...'], ['...oo.....oo....', '..oo.......oo...']],
      colors: { o: '#2a1e16', b: '#8a6440', d: '#6e4e32', e: '#120c0a' } },
    ave: { rows: [
      '.....ooo.', '....orreo', '.oooorrrkk', 'owwwwwwwo.', '.owwwwwo..', '..ooooo...'],
      legs: [['...k.k....', '...k.k....'], ['..k...k...', '...k.k....']],
      colors: { o: '#2a2224', w: '#c9a46a', r: '#c84a3a', e: '#111', k: '#e0a030' } },
    boi: { rows: [
      'k..............k..', 'kk...........okko.', '.oooooooooooobbbbo', 'obbbwwbbbbbbbbbbebo', 'obbwwwbbbbbbbbbbbbo', 'tbbbbbbbbbwwbbbbbo.', '.obbbbbbbbwwbbbbo..', '.obbbbbbbbbbbbbbo..'],
      legs: [['..olo.......olo...', '..olo.......olo...', '..oo........oo....'], ['...olo.....olo....', '..olo.......olo...', '..oo........oo....']],
      colors: { o: '#1e1612', b: '#5e3a26', w: '#e9dcc4', k: '#e8e0c8', e: '#0e0a08', l: '#3a261a', t: '#3a261a' } },
    cavalo: { rows: [
      '.............oo...', '............obbo..', '...........obbbeo.', '..ooooooooobbbbbo.', '.obbbbbbbbbbbbbo..', 'mbbbbbbbbbbbbbo...', 'mobbbbbbbbbbbo....', '..obbbbbbbbbbo....'],
      legs: [['..olo.......olo...', '..olo.......olo...', '..oo........oo....'], ['...olo.....olo....', '..olo.......olo...', '..oo........oo....']],
      colors: { o: '#241812', b: '#8a5530', e: '#0e0a08', l: '#5e3a20', m: '#2a1a12' } },
    onca: { rows: [
      '.............o.o..', '............oyyyo.', '...........oyyyyyo', '.ooooooooooyypyeyo', 'tyyypyyypyyyyyyyo.', 'tyypyyyyypyyypyoo.', '.oyyyyypyyyyyyo...', '..owwwwwwwwwwo....'],
      legs: [['...oyo.....oyo....', '...oyo.....oyo....', '...oo......oo.....'], ['..oyo.......oyo...', '...oyo.....oyo....', '...oo.......oo....']],
      colors: { o: '#231a12', y: '#d9a43a', p: '#3a2614', e: '#2a6a2a', w: '#f2e2b8', t: '#d9a43a' } },
    urso: { rows: [
      '..............oo..', '.............obbo..', '..ooooooooooobbbbo.', '.obbbbbbbbbbbbbbebo', 'obbbbbbbbbbbbbbbbbo', 'obbbbbbbbbbbbbbbbo.', 'obbbbbbbbbbbbbbbo..', '.obbddddddddbbbo...'],
      legs: [['..obbo.....obbo...', '..obbo.....obbo...', '..ooo......ooo....'], ['...obbo...obbo....', '..obbo.....obbo...', '..ooo......ooo....']],
      colors: { o: '#1a120e', b: '#5a3e2c', d: '#3e2a1e', e: '#0a0606' } },
    cobra: { rows: [
      '..........oo.', '.........ogeo', '..oo....ogo..', '.ogggoooggo..', 'ogyogggggo...', '.oo.oooo.....'],
      legs: [[''], ['']],
      colors: { o: '#1a2a12', g: '#5a8a2a', y: '#c8d84a', e: '#e8402a' } }
  };
  function animal(ctx, n, frame) {
    // Caribu (S2): corpo do cervo em pelagem cinza.
    const b = BODY[n.species]||(n.species==='caribu'&&{...BODY.cervo,colors:{...BODY.cervo.colors,b:'#8d8a80',l:'#4f4b45',w:'#e8e6df'}})||(typeof Especies!=='undefined'&&Especies.corpo(n.species,BODY)); if (!b) return;
    const pose = n.walking ? frame % 2 : 0, dir = n.dir < 0 ? -1 : 1;
    const key = 'an-' + n.species + pose + dir;
    const rows = b.rows.concat(b.legs[pose]);
    const w = Math.max(...rows.map(r => r.length));
    const c = canvas(key, w, rows.length + 2, g => {
      g.fillStyle = '#12302a40'; g.fillRect(2, rows.length, w - 4, 2);
      plot(g, dir > 0 ? rows : flip(rows.map(r => r.padEnd(w, '.'))), b.colors);
    });
    ctx.drawImage(c, Math.round(n.x - w / 2), Math.round(n.y - rows.length - 1));
  }
  // Jazida de pedra: blocos que diminuem conforme a extração.
  function ore(ctx, o) {
    const k = Math.max(1, Math.ceil(4 * o.stock / o.max));
    const key = 'ore-' + (o.variant % 3) + '-' + k;
    const c = canvas(key, 30, 22, g => {
      const pal = [['#2c2738', '#56506a', '#8a849a', '#c1bccb', '#eeeaf2'], ['#2d2a30', '#5d5560', '#94888f', '#c9bcbf', '#f2e6e2'], ['#262a35', '#4c5668', '#7d8a9e', '#b4c0cf', '#e7eef5']][o.variant % 3];
      g.fillStyle = '#12302a38'; g.fillRect(3, 18, 24, 3);
      const blocks = [[6, 9, 8, 9], [15, 7, 10, 11], [10, 3, 8, 8], [21, 11, 6, 7]].slice(0, k);
      for (const [x, y, w, h] of blocks) {
        g.fillStyle = pal[0]; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = pal[2]; g.fillRect(x, y, w, h);
        g.fillStyle = pal[3]; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h - 2);
        g.fillStyle = pal[1]; g.fillRect(x + w - 2, y + 2, 2, h - 2); g.fillRect(x + 2, y + h - 2, w - 2, 2);
        g.fillStyle = pal[4]; g.fillRect(x + 1, y + 1, 1, 1);
        g.fillStyle = '#9fe0ff'; if ((x + y) % 3 === 0) g.fillRect(x + w - 4, y + 3, 1, 1);
      }
    });
    ctx.drawImage(c, Math.round(o.x - 15), Math.round(o.y - 20));
  }
  // Solo lavrado (camada de chão) e plantas (camada ordenada).
  function soil(ctx, cell) {
    ctx.fillStyle = '#7b5038'; ctx.fillRect(cell.x - 17, cell.y - 13, 34, 26);
    ctx.fillStyle = '#93623f';
    for (let j = 0; j < 4; j++) ctx.fillRect(cell.x - 16, cell.y - 12 + j * 7, 32, 3);
  }
  function crop(ctx, cell) {
    const p = cell.crop; if (!p) return;
    const stage = p.growth >= 1 ? 3 : p.growth > .55 ? 2 : p.growth > .2 ? 1 : 0, kind = p.kind || 'g';
    const RIPE = { g: ['#f7d55a', '#e5ac38'], y: ['#d8c070', '#8a6a3a'], r: ['#6fae45', '#3f7a2a'], f: ['#f06a4a', '#c8402a'], q: ['#ff4a3a', '#c02a1a'], z: ['#b8e07a', '#6aa84a'] }[kind] || ['#f7d55a', '#e5ac38'];
    const c = canvas('crop-' + kind + stage, 9, 12, g => {
      const green = ['#5fae45', '#3f8f3c', '#2f7a37'], gold = [RIPE[0], RIPE[1], RIPE[1]];
      if (stage === 0) { g.fillStyle = green[0]; g.fillRect(4, 9, 1, 2); g.fillRect(3, 9, 1, 1); g.fillRect(5, 8, 1, 1) }
      else {
        const h = stage === 1 ? 6 : 10;
        g.fillStyle = green[2]; g.fillRect(4, 11 - h, 1, h);
        g.fillStyle = green[1]; g.fillRect(2, 11 - h + 3, 2, 1); g.fillRect(5, 11 - h + 5, 2, 1);
        if (stage >= 2) { g.fillStyle = stage === 3 ? gold[1] : green[0]; g.fillRect(3, 11 - h, 3, 3); g.fillStyle = stage === 3 ? gold[0] : '#8fd162'; g.fillRect(3, 11 - h, 1, 2) }
      }
    });
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ctx.drawImage(c, Math.round(cell.x + i * 10 - 4), Math.round(cell.y + j * 8 - 10));
  }
  function fence(ctx, cell) {
    const x0 = cell.x - 22, y0 = cell.y - 18, x1 = cell.x + 22, y1 = cell.y + 18;
    const rail = (ax, ay, bx, by) => { ctx.fillStyle = '#5a3527'; ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax) || 2, Math.abs(by - ay) || 2); ctx.fillStyle = '#c3844d'; ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax) || 1, Math.abs(by - ay) ? Math.abs(by - ay) : 1) };
    for (const y of [y0 - 4, y1 - 4]) { rail(x0, y, x1, y); if (cell.fence > 1) rail(x0, y - 4, x1, y - 4) }
    for (const x of [x0, x1]) rail(x, y0 - 4, x, y1 - 4);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [cell.x, y0], [cell.x, y1], [x0, cell.y], [x1, cell.y]]) {
      ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 2, y - 10, 4, 11);
      ctx.fillStyle = cell.fence > 1 ? '#9aa0ad' : '#b0703e'; ctx.fillRect(x - 1, y - 9, 2, 9);
      ctx.fillStyle = '#ffd08a'; ctx.fillRect(x - 1, y - 9, 1, 2);
    }
  }
  function shelter(ctx, cave) {
    const x = Math.round(cave.x), y = Math.round(cave.y), L = cave.level;
    if (L >= 1) {
      // Porta de tábuas na entrada.
      ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 7, y - 15, 14, 15);
      ctx.fillStyle = '#a5643a'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 6 + i * 3, y - 14, 2, 13);
      ctx.fillStyle = '#e2a160'; ctx.fillRect(x - 6, y - 10, 12, 1);
    }
    if (L >= 2) {
      // Muretas de pedra dos lados.
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const bx = x + s * (17 + i * 5) - 3, by = y - 6 + i;
        ctx.fillStyle = '#2c2738'; ctx.fillRect(bx - 1, by - 1, 7, 7);
        ctx.fillStyle = '#a7a2b2'; ctx.fillRect(bx, by, 5, 5); ctx.fillStyle = '#d9d4de'; ctx.fillRect(bx, by, 5, 1);
      }
    }
    if (L >= 3) {
      // Telhado de palha sobre a entrada.
      ctx.fillStyle = '#3d2420';
      for (let j = 0; j < 9; j++) ctx.fillRect(x - 14 + j, y - 30 + j, 28 - 2 * j + 2 * j, 1);
      ctx.fillStyle = '#d9a64a'; ctx.beginPath(); ctx.moveTo(x - 16, y - 18); ctx.lineTo(x, y - 31); ctx.lineTo(x + 16, y - 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2cf72'; for (let i = -12; i <= 12; i += 4) ctx.fillRect(x + i, y - 22 + Math.abs(i) * .5, 1, 4);
      ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 15, y - 18, 30, 2);
    }
  }
  function fundLevel(ctx, f) {
    const x = Math.round(f.x), y = Math.round(f.y), L = f.level;
    if (L >= 1) for (const [dx, dy] of [[-20, 2], [18, 4]]) {
      ctx.fillStyle = '#3d2420'; ctx.fillRect(x + dx - 5, y + dy - 8, 10, 8);
      ctx.fillStyle = '#c88a4a'; ctx.fillRect(x + dx - 4, y + dy - 7, 8, 6); ctx.fillStyle = '#efc07a'; ctx.fillRect(x + dx - 4, y + dy - 7, 8, 1);
    }
    // Cada nível de depósito acrescenta um galpão de tábuas (madeira) ao lado.
    if (L >= 2) shed(ctx, x + 34, y + 2, 20);
    if (L >= 3) shed(ctx, x - 36, y + 2, 24);
    if (L >= 4) shed(ctx, x + 2, y + 22, 22);
  }
  // Galpão de tábuas para guardar coisas.
  function shed(ctx, x, y, w) {
    ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x, y + 1, w * .6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d2420'; ctx.fillRect(x - w / 2 - 1, y - 15, w + 2, 16);
    ctx.fillStyle = '#a5643a'; ctx.fillRect(x - w / 2, y - 14, w, 14);
    ctx.fillStyle = '#7a4a2a'; for (let i = 0; i < 3; i++) ctx.fillRect(x - w / 2, y - 11 + i * 4, w, 1);
    ctx.fillStyle = '#3d2420'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 4, y - 13); ctx.lineTo(x, y - 24); ctx.lineTo(x + w / 2 + 4, y - 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4a33'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 2, y - 14); ctx.lineTo(x, y - 22); ctx.lineTo(x + w / 2 + 2, y - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1b1d'; ctx.fillRect(x - 3, y - 9, 6, 9);
  }
  // Depósito do fundo comum: galpão de madeira com toras empilhadas segundo o que há guardado.
  function depot(ctx, f) {
    const x = Math.round(f.x), y = Math.round(f.y);
    shed(ctx, x, y + 4, 26);
    const q = Math.min(1, (Economy.quantity ? Economy.quantity(f.stock) : 0) / 30), logs = Math.round(q * 6);
    for (let i = 0; i < logs; i++) {
      const lx = x + 16 + (i % 3) * 5, ly = y + 3 - Math.floor(i / 3) * 4;
      ctx.fillStyle = '#3d2420'; ctx.fillRect(lx - 1, ly - 4, 6, 5); ctx.fillStyle = '#b0703e'; ctx.fillRect(lx, ly - 3, 4, 3); ctx.fillStyle = '#e2a160'; ctx.fillRect(lx, ly - 3, 1, 3);
    }
  }
  // Poço: anel de pedras, água no meio (mais turva quando entope) e um balde na trave.
  function well(ctx, w) {
    const x = Math.round(w.x), y = Math.round(w.y);
    ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x, y + 1, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2738'; ctx.fillRect(x - 9, y - 9, 18, 10);
    ctx.fillStyle = '#a7a2b2'; ctx.fillRect(x - 8, y - 8, 16, 8);
    ctx.fillStyle = w.q > .35 ? '#3f86c9' : '#6b5a3e'; ctx.fillRect(x - 5, y - 8, 10, 3);
    ctx.fillStyle = '#d9d4de'; ctx.fillRect(x - 8, y - 8, 16, 1);
    ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 8, y - 18, 2, 10); ctx.fillRect(x + 6, y - 18, 2, 10); ctx.fillRect(x - 8, y - 19, 16, 2);
    ctx.fillStyle = '#a5643a'; ctx.fillRect(x - 2, y - 17, 4, 4);
  }
  // Oficina do ferreiro: paredes de pedra e argila, telhado de tábuas, forja acesa e bigorna na frente.
  function smithy(ctx, m, now, hot=false) {
    const x = Math.round(m.x), y = Math.round(m.y);
    ctx.fillStyle = '#00000024'; ctx.beginPath(); ctx.ellipse(x, y + 2, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2738'; ctx.fillRect(x - 17, y - 22, 34, 24);
    ctx.fillStyle = m.integrity > .4 ? '#8c7f78' : '#6e6660'; ctx.fillRect(x - 16, y - 21, 32, 22);
    ctx.fillStyle = '#4a3226'; ctx.fillRect(x - 19, y - 28, 38, 7); ctx.fillStyle = '#6b4a37'; ctx.fillRect(x - 19, y - 28, 38, 2);
    ctx.fillStyle = '#1a1620'; ctx.fillRect(x - 6, y - 15, 12, 15);
    const f = 1 + Math.floor((now || 0) / 140) % 2;
    if(hot){ctx.fillStyle = '#e8742a'; ctx.fillRect(x - 4, y - 7, 8, 6 + f); ctx.fillStyle = '#ffd36a'; ctx.fillRect(x - 2, y - 5, 4, 3);}
    ctx.fillStyle = '#3a3640'; ctx.fillRect(x + 8, y - 5, 9, 3); ctx.fillRect(x + 10, y - 2, 5, 3);
    ctx.fillStyle = '#5a5560'; ctx.fillRect(x + 8, y - 6, 9, 1);
    ctx.fillStyle = '#4a3226'; ctx.fillRect(x + 8, y - 36, 3, 8); ctx.fillStyle = '#9a948f'; ctx.fillRect(x + 7, y - 40, 5, 5);
  }
  // Vala de irrigação: trincheira segmento a segmento da margem até os lotes; com água quando pronta.
  function ditch(ctx, d) {
    const k = Math.min(1, d.done / d.n);
    const x1 = d.a.x + (d.b.x - d.a.x) * k, y1 = d.a.y + (d.b.y - d.a.y) * k;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#5a3d2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(d.a.x, d.a.y); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = d.built ? (d.silt > .6 ? '#7a6a48' : '#4a90d0') : '#8b6a45'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.a.x, d.a.y); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  }
  // Fogueira: madeira (toras cruzadas, some quando acaba) ou pedra (círculo de pedras, reacende).
  function hearth(ctx, h) {
    const x = Math.round(h.x), y = Math.round(h.y);
    ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x, y + 1, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (h.type === 'stone') {
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, sx = Math.round(x + Math.cos(a) * 9), sy = Math.round(y + Math.sin(a) * 4);
        ctx.fillStyle = '#2c2738'; ctx.fillRect(sx - 3, sy - 4, 6, 5); ctx.fillStyle = '#a7a2b2'; ctx.fillRect(sx - 2, sy - 3, 4, 3); ctx.fillStyle = '#d9d4de'; ctx.fillRect(sx - 2, sy - 3, 4, 1);
      }
      if (!h.lit) { ctx.fillStyle = '#4b4650'; ctx.fillRect(x - 5, y - 2, 10, 2) }
    } else {
      ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 8, y - 4, 16, 4); ctx.fillRect(x - 4, y - 7, 8, 4);
      ctx.fillStyle = '#a5643a'; ctx.fillRect(x - 7, y - 3, 14, 2); ctx.fillRect(x - 3, y - 6, 6, 2);
    }
  }
  // Ícones 32×32 para efeitos e diário.
  const ICONS = {
    stone: [['....oooo....', '..oossssoo..', '.osslsssso..', 'osslssssddo.', 'osssssssddo.', '.osssssddo..', '..oooooooo..'], { o: '#2c2738', s: '#a7a2b2', l: '#e6e1ea', d: '#6e687e' }],
    plant: [['.....gg.....', '....gllg....', '..gg.gg.gg..', '.gllggggllg.', '..gg.gg.gg..', '.....gg.....', '..bbbbbbbb..', '.bddbddbddb.'], { g: '#3f8f3c', l: '#8fd162', b: '#93623f', d: '#6b4430' }],
    grain: [['.....y......', '....yly.....', '...yyyy.y...', '....yy.yly..', '..y.g.yyyy..', '.yly.g.yy...', '..yy.g.g....', '....gggg....', '.....gg.....'], { y: '#e5ac38', l: '#fbe489', g: '#4f8f3a' }],
    hunt: [['.........ss.', '........sls.', '.......sss..', '......bs....', '.....b......', '....b.......', '...b........', '..b.........', '.b..........'], { s: '#c9cfd8', l: '#f4f7fb', b: '#9b5c35' }],
    meat: [['....rrrr....', '..rrpprrr...', '.rppprrrrr..', '.rpprrrrrrw.', '..rrrrrrrww.', '....rrrr.ww.', '..........w.'], { r: '#c8423f', p: '#ff8f86', w: '#f6efe0' }],
    tame: [['..k......k..', '..kwwwwwwk..', '.owwwwwwwwo.', '.owbwwwwbwo.', '..owwppwwo..', '...owwwwo...', '....oooo....'], { o: '#3a2f3a', w: '#f4efe2', k: '#8d6a48', b: '#241a26', p: '#f2a0a0' }],
    fence: [['.p...p...p..', 'pwp.pwp.pwp.', 'rrrrrrrrrrrr', 'pwp.pwp.pwp.', 'rrrrrrrrrrrr', 'pwp.pwp.pwp.', 'pwp.pwp.pwp.'], { p: '#3d2420', w: '#b0703e', r: '#c3844d' }],
    build: [['.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', '..wwwwwwww..', '..wwwddwww..', '..wwwddwww..'], { r: '#d9a64a', w: '#a5643a', d: '#2a1b1d' }],
    token: [['...oooooo...', '..oyyyyyyo..', '.oyylyyyyyo.', '.oyyyxxyyyo.', '.oyyxyyxyyo.', '.oyyyxxyyyo.', '..oyyyyyyo..', '...oooooo...'], { o: '#5a3d1f', y: '#d9b25a', l: '#fff0b8', x: '#7a5426' }],
    credit: [['...oooooo...', '..oyyyyyyo..', '.oyylyyyyyo.', '.oyyyxxyyyo.', '.oyyxyyxyyo.', '.oyyyxxyyyo.', '..oyyyyyyo..', '...oooooo...'], { o: '#5a3d1f', y: '#ffd35a', l: '#fff6cf', x: '#8a5a1a' }],
    trade: [['..a.........', '.aaaaaaaa...', '..a.........', '............', '.........b..', '...bbbbbbbb.', '.........b..'], { a: '#8edca5', b: '#ffce65' }],
    attack: [['o.........o.', 'oo.......oo.', '.oto...oto..', '..otooooto..', '...ottttto..', '...oteetto..', '....otttto..', '.....oooo...'], { o: '#232330', t: '#7f8496', e: '#ff5a4a' }],
    destroy: [['.g....x...g.', '..g..xx..g..', '...xxxxxx...', '..xxxxxxxx..', '...xxxxxx...', '..g.xx..g...', '.g...x....g.'], { g: '#5fae45', x: '#8b5a3c' }],
    punish: [['.rrrrrrrrr..', 'rwwwwwwwwwr.', 'rwrrrrrrrwr.', 'rwwwwwwwwwr.', '.rrrrrrrrr..'], { r: '#d8473f', w: '#ffd2c8' }],
    claim: [['.f..........', '.ffff.......', '.fffff......', '.fff........', '.f..........', '.f..........', '.f..........', 'bbb.........'], { f: '#ffce65', b: '#7a4a2a' }],
    gossip: [['.wwwwww.....', 'wwkwkwkw....', '.wwwwww.....', '...w..wwwww.', '......wkwkww', '.......wwww.'], { w: '#e8f2ff', k: '#4a5570' }],
    shell: [['....pppp....', '..pplplpp...', '.pllplplpp..', '.plplplplp..', '..pplplpp...', '...oooooo...'], { p: '#f7c6b5', l: '#fff0e6', o: '#b5766a' }],
    leaf: [['.......gg...', '.....ggll...', '...gglllg...', '..glllgg....', '.gllgg......', '.gg.........', 'b...........'], { g: '#4f9a3c', l: '#9ad86a', b: '#6b4430' }],
    ritual: [['..p.....p...', '.ppp...ppp..', '..w.....w...', '..w..y..w...', '....yry.....', '...yrrry....', '..oooooooo..'], { p: '#f7c6b5', w: '#8a6a52', y: '#ffd35a', r: '#ff7a3c', o: '#5a3d1f' }],
    offer: [['.....y......', '....yry.....', '...yrrry....', '...yrwry....', '..ggrrrgg...', '..oooooooo..'], { y: '#ffd35a', r: '#ff7a3c', w: '#fff2b0', g: '#9ad86a', o: '#5a3d1f' }],
    burn: [['....y...y...', '...yry.yry..', '..yrrrrrrry.', '..yrrwwrrry.', '...rrwwwrr..', '....gggg....', '.....bb.....'], { y: '#ffd35a', r: '#ff6a3c', w: '#fff2b0', g: '#2f5f2f', b: '#5a3d2a' }],
    extinguish: [['.....b......', '....bbb.....', '...bbwbb....', '...bwbbb....', '....bbb.....', '..g......g..', '.ggg....ggg.'], { b: '#5ab0ff', w: '#d8f0ff', g: '#7a7a8a' }],
    sleep: [['........zzz.', '..........z.', '........zzz.', '.....zz.....', '......z.....', '.....zz.....', 'oooooooooo..', 'obbbbbbbbo..'], { z: '#cfe0ff', o: '#3d2420', b: '#8b6bd8' }],
    child: [['....hhh.....', '...hsssh....', '...sesss....', '....sss.....', '...ccccc....', '...ccccc....', '....l.l.....'], { h: '#6b4430', s: '#ffd0b0', e: '#241a26', c: '#7fd6ff', l: '#5a3d2a' }],
    love: [['.rr...rr....', 'rllr.rllr...', 'rlllrlllr...', '.rlllllr....', '..rlllr.....', '...rlr......', '....r.......'], { r: '#d8476f', l: '#ff8fb1' }],
    birth: [['....ww......', '...wssw.....', '..wsesw.....', '..wssssw....', '.wbbbbbbw...', '.wbbbbbbw...', '..wwwwww....'], { w: '#f4efe2', s: '#ffd0b0', e: '#241a26', b: '#ffcf67' }],
    death: [['....ss......', '...ssss.....', '.ssssssss...', '...ssss.....', '...ssss.....', '...ssss.....', '.gggggggg...'], { s: '#a7a2b2', g: '#4f7a3c' }],
    grow: [['.....g......', '....ggg.....', '...g.g.g....', '.....g......', '..s..g..s...', '.sss.g.sss..', '..s.....s...'], { g: '#8fd162', s: '#ffd0b0' }],
    night: [['...yyy......', '..yy........', '.yy.....w...', '.yy.........', '.yy.....w...', '..yy........', '...yyy..w...'], { y: '#f3e9a0', w: '#cfe0ff' }],
    day: [['.....y......', '..y..y..y...', '...yyyyy....', '.yyyyyyyyy..', '...yyyyy....', '..y..y..y...', '.....y......'], { y: '#ffd35a' }],
    vote: [['.kkkkkkkk...', '.kwwwwwwk...', '.kwggwwwk...', '.kwwggwwk...', '.kwwwwgwk...', '.kkkkkkkk...', '..b....b....'], { k: '#3a3a4a', w: '#f4efe2', g: '#5fae45', b: '#7a4a2a' }],
    group: [['..a....b....', '.aaa..bbb...', '..a....b....', '.aaa..bbb...', '....c.......', '...ccc......', '....c.......', '...ccc......'], { a: '#ffcf67', b: '#7fd6ff', c: '#ff8fb1' }],
    torch: [['....y.....', '...yry....', '...yrry...', '....rr....', '....bb....', '....bb....', '....bb....', '....bb....'], { y: '#ffd35a', r: '#ff6a3c', b: '#8b5a3c' }],
    fire: [['....y...y...', '...yry.yry..', '..yrrrrrrry.', '..yrrwwrrry.', '...rrwwwrr..', '..bbbbbbbb..'], { y: '#ffd35a', r: '#ff6a3c', w: '#fff2b0', b: '#5a3d2a' }]
  };
  // Local de fundo ainda não construído: estacas e materiais juntados aos poucos.
  function site(ctx, f, now) {
    const x = Math.round(f.x), y = Math.round(f.y);
    const need = Economy.FUND_BUILD, p = f.progress;
    const k = Math.min(1, ((p.w / need.w) + (p.s / need.s) + (p.h / need.h)) / 3);
    ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x, y + 1, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, sx = Math.round(x + Math.cos(a) * 18), sy = Math.round(y + Math.sin(a) * 7);
      ctx.fillStyle = '#3d2420'; ctx.fillRect(sx - 1, sy - 7, 3, 8); ctx.fillStyle = '#a5643a'; ctx.fillRect(sx, sy - 6, 1, 6);
    }
    const logs = Math.round(p.w * 1.2), stones = Math.round(p.s * 1.5);
    for (let i = 0; i < Math.min(8, logs); i++) { ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 12 + (i % 4) * 4, y - 2 - Math.floor(i / 4) * 3, 4, 3); ctx.fillStyle = '#b0703e'; ctx.fillRect(x - 11 + (i % 4) * 4, y - 1 - Math.floor(i / 4) * 3, 2, 1) }
    for (let i = 0; i < Math.min(6, stones); i++) { ctx.fillStyle = '#6e687e'; ctx.fillRect(x + 5 + (i % 3) * 4, y - 1 - Math.floor(i / 3) * 3, 3, 3); ctx.fillStyle = '#d9d4de'; ctx.fillRect(x + 5 + (i % 3) * 4, y - 1 - Math.floor(i / 3) * 3, 3, 1) }
    if (k > 0) { ctx.fillStyle = '#1c1b24cc'; ctx.fillRect(x - 14, y + 6, 28, 3); ctx.fillStyle = '#ffcf67'; ctx.fillRect(x - 14, y + 6, Math.round(28 * k), 3) }
  }
  // Abrigo coletivo junto ao fundo: maior a cada melhoria.
  function hall(ctx, f) {
    if (!f.shelter) return;
    const x = Math.round(f.x) - 6, y = Math.round(f.y) - 26, w = f.shelter > 1 ? 46 : 32, h = f.shelter > 1 ? 18 : 13;
    ctx.fillStyle = '#3d2420'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#8b5a3c'; ctx.fillRect(x - w / 2, y + 4, w, h - 4);
    ctx.fillStyle = '#d9a64a'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 4, y + 6); ctx.lineTo(x, y - 9 - f.shelter * 2); ctx.lineTo(x + w / 2 + 4, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2cf72'; for (let i = -w / 2 + 2; i < w / 2; i += 5) ctx.fillRect(x + i, y + 2 - Math.max(0, 8 - Math.abs(i) * .5), 1, 4);
    ctx.fillStyle = '#2a1b1d'; ctx.fillRect(x - 3, y + h - 7, 7, 7);
    if (f.shelter > 1) { ctx.fillStyle = '#a7a2b2'; for (let i = 0; i < 5; i++) ctx.fillRect(x - w / 2 + 2 + i * 9, y + h - 2, 6, 3) }
  }
  // Chamas sobre uma árvore em chamas.
  function flames(ctx, x, y, now, k = 1) {
    x = Math.round(x); y = Math.round(y);
    for (let i = 0; i < 6; i++) {
      const ph = now / 90 + i * 1.7, h = 6 + 6 * Math.abs(Math.sin(ph)) * k;
      const fx = x - 10 + i * 4 + Math.round(Math.sin(ph * 1.3) * 1.5), fy = y - 10 - (i % 3) * 7;
      ctx.fillStyle = '#ff6a3c'; ctx.fillRect(fx, fy - h, 3, h);
      ctx.fillStyle = '#ffd35a'; ctx.fillRect(fx + 1, fy - h * .6, 1, h * .6);
    }
    ctx.fillStyle = '#3a3a4a55';
    for (let i = 0; i < 3; i++) { const t = (now / 1400 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + Math.sin(t * 6 + i) * 6, y - 30 - t * 30, 3 + t * 5, 0, Math.PI * 2); ctx.fill() }
  }
  function grave(ctx, g) {
    const x = Math.round(g.x), y = Math.round(g.y);
    ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x - 5, y - 1, 10, 3);
    ctx.fillStyle = '#3d2420'; ctx.fillRect(x - 1, y - 10, 3, 10); ctx.fillRect(x - 4, y - 7, 9, 2);
    ctx.fillStyle = '#a7a2b2'; ctx.fillRect(x, y - 9, 1, 8); ctx.fillRect(x - 3, y - 7, 7, 1);
  }
  function shore(ctx, h) {
    const n = Math.round(h.stock * 2.2), x = Math.round(h.x), y = Math.round(h.y);
    for (let i = 0; i < n; i++) {
      const sx = x - 7 + ((i * 7) % 15), sy = y - 2 + ((i * 5) % 5);
      ctx.fillStyle = '#b5766a'; ctx.fillRect(sx, sy + 1, 3, 1);
      ctx.fillStyle = i % 2 ? '#f7c6b5' : '#fff0e6'; ctx.fillRect(sx, sy, 3, 1);
    }
  }
  function icon(type) {
    const d = ICONS[type]; if (!d) return null;
    return canvas('ic-' + type, 32, 32, g => {
      const [rows, colors] = d;
      const w = Math.max(...rows.map(r => r.length)), size = Math.floor(28 / Math.max(w, rows.length));
      plot(g, rows, colors, size, Math.round((32 - w * size) / 2), Math.round((32 - rows.length * size) / 2));
    });
  }
  // Depósitos (argila, junco, cardume, minério, sal, trigo selvagem): o desenho encolhe com o estoque.
  const DEP = { gu:['#4a372c','#8b7052','#b69c73'],sl:['#827d72','#d9d1be','#f3efdf'],
    ex:['#7e6822','#e9ca42','#fff19a'],cq:['#526e8a','#a3d9e7','#f3ffff'],ct:['#929087','#dad9c8','#fff8dc'],
    cg:['#593a5b','#a574a0','#e4c3d8'],r: ['#5a3a1e', '#a8743e', '#3f8a3a'], u: ['#5a3a2a', '#e8d8c0', '#c0402a'], n: ['#4a3018', '#8a5a2a', '#4f8a3a'],
    q: ['#2f6a2a', '#5aa83a', '#e03a2a'], z: ['#2a5a3a', '#6ab07a', '#d8f0a0'], y: ['#4a6a2a', '#8ab84a', '#c8a050'],
    t: ['#5a3a1a', '#3f8a3a', '#a85a2a'], i: ['#5a3a18', '#e0b040', '#2a1a0a'], e: ['#8a7a5a', '#f4eee0', '#c8b890'],
    a: ['#8a5a3c', '#c58a5c', '#e0b48a'], j: ['#3f6b35', '#78a84f', '#c7d98a'], o: ['#3a3540', '#7a6d78', '#d08a52'],
    l: ['#8c8a9a', '#e9e6ee', '#ffffff'], g: ['#8a6a2a', '#d8b450', '#f4dc8a'], p: ['#1b4a6a', '#6ec0e0', '#d8f4ff'],
    fe: ['#3a2a28', '#7a4a3a', '#b0603a'], ag: ['#3a3a44', '#9aa0ae', '#eef2f8'], au: ['#5a4a1a', '#c8a030', '#ffe070'], cm: ['#141418', '#2a2a30', '#5a5a66'],
    cv: ['#1a1414', '#2e2626', '#6a5a50'], al: ['#3f6b35', '#78a84f', '#ffffff'], tu: ['#3f6b35', '#5a8a3a', '#d8402a'], ta: ['#2f5a3a', '#4a8a5a', '#3a5ad8'],
    tj: ['#4a6a2a', '#8ab84a', '#f0c020'], co: ['#5a3a1a', '#3f8a3a', '#8a6a3a'], pu: ['#4a1a5a', '#8a2a9a', '#c070d0'], fl: ['#4a6a2a', '#e060a0', '#f0d040'], sm: ['#d8d8d0', '#f4f4ee', '#a8c8d8'], es: ['#6a3a1a', '#c8502a', '#e8a030'] };
  function deposit(ctx, d, now) {
    const k = Math.max(0, Math.min(4, Math.ceil(4 * d.stock / d.max)));
    const pal = DEP[d.res]; if (!pal) return;
    if (d.res === 'p') {
      if (k === 0) return;
      for (let i = 0; i < k + 1; i++) {
        const t = now / 700 + i * 1.7 + d.uid;
        const x = Math.round(d.x + 10 * Math.sin(t) + (i - 2) * 5), y = Math.round(d.y + 4 * Math.cos(t * 1.3));
        ctx.fillStyle = pal[1]; ctx.fillRect(x, y, 3, 1); ctx.fillStyle = pal[2]; ctx.fillRect(x + (Math.sin(t) > 0 ? 2 : 0), y, 1, 1);
      }
      return;
    }
    const c = canvas('dep-' + d.res + k, 26, 16, g => {
      g.fillStyle = '#12302a30'; g.fillRect(2, 12, 22, 3);
      if (k === 0) { g.fillStyle = pal[0]; g.fillRect(6, 11, 14, 2); return; }
      const spots = [[4, 8], [12, 6], [18, 9], [9, 3]].slice(0, k);
      for (const [x, y] of spots) {
        if (d.res === 'u' || d.res === 'cg') { g.fillStyle = pal[0]; g.fillRect(x + 2, y + 5, 2, 4); g.fillStyle = (x + y) % 2 ? pal[2] : pal[1]; g.fillRect(x, y + 2, 6, 3); g.fillStyle = pal[1]; g.fillRect(x + 1, y + 3, 1, 1); }
        else if(d.res==='cq'){g.fillStyle=pal[0];g.fillRect(x,y+3,6,7);g.fillStyle=pal[1];g.beginPath();g.moveTo(x+3,y);g.lineTo(x+7,y+4);g.lineTo(x+3,y+10);g.lineTo(x,y+5);g.fill();g.fillStyle=pal[2];g.fillRect(x+3,y+2,1,5)}
        else if (d.res === 'i') { g.fillStyle = pal[2]; g.fillRect(x, y, 7, 9); g.fillStyle = pal[1]; for (let j = 0; j < 4; j++) g.fillRect(x + 1, y + 1 + 2 * j, 5, 1); g.fillStyle = pal[0]; g.fillRect(x + 3, y + 6, 1, 2); }
        else if (d.res === 'e') { g.fillStyle = pal[0]; g.fillRect(x - 1, y + 5, 9, 3); g.fillStyle = pal[1]; g.fillRect(x + 1, y + 3, 2, 3); g.fillRect(x + 4, y + 4, 2, 2); g.fillStyle = pal[2]; g.fillRect(x + 1, y + 5, 1, 1); }
        else if (d.res === 't' || d.res === 'n') { g.fillStyle = pal[0]; g.fillRect(x + 3, y + 1, 1, 9); g.fillStyle = pal[1]; g.fillRect(x, y, 7, 2); g.fillRect(x - 1, y + 1, 2, 2); g.fillRect(x + 6, y + 1, 2, 2); g.fillStyle = pal[2]; g.fillRect(x + 2, y + 2, 1, 2); g.fillRect(x + 4, y + 2, 1, 2); }
        else if (d.res === 'j' || d.res === 'g' || d.res === 'q' || d.res === 'z' || d.res === 'y' || d.res === 'r') {
          g.fillStyle = pal[0]; for (let i = 0; i < 4; i++) g.fillRect(x + i * 2, y + 1 + (i % 2), 1, 9 - (i % 2));
          g.fillStyle = pal[1]; for (let i = 0; i < 4; i++) g.fillRect(x + i * 2, y + (i % 2), 1, 4);
          g.fillStyle = pal[2]; g.fillRect(x + 2, y, 1, 2);
        } else {
          g.fillStyle = pal[0]; g.fillRect(x - 1, y + 2, 9, 6);
          g.fillStyle = pal[1]; g.fillRect(x, y + 2, 7, 4);
          g.fillStyle = pal[2]; g.fillRect(x + 1, y + 2, 3, 1);
        }
      }
    });
    ctx.drawImage(c, Math.round(d.x - 13), Math.round(d.y - 13));
  }
  // Instalações: armadilha, jiqui, cerco de pesca, forno, celeiro, canal, moquém.
  function device(ctx, d, hot=false) {
    const c = canvas('dev-' + d.type + (d.stock > .2 || d.agua > 0 ? 1 : 0)+(hot?'h':''), 20, 18, g => {
      g.fillStyle = '#12302a30'; g.fillRect(2, 14, 16, 3);
      const o = '#2a1d18', w = '#8b5a34', l = '#c8955c';
      if (d.type === 'armadilha') { g.fillStyle = o; g.fillRect(4, 8, 12, 6); g.fillStyle = w; g.fillRect(5, 9, 10, 4); g.fillStyle = l; g.fillRect(4, 6, 1, 3); g.fillRect(15, 6, 1, 3); g.fillRect(4, 6, 12, 1); }
      else if (d.type === 'covo' || d.type === 'cerco') { g.fillStyle = o; for (let i = 0; i < 6; i++) g.fillRect(3 + i * 3, 4 + (i % 2), 1, 10); g.fillStyle = l; g.fillRect(3, 8, 16, 1); g.fillRect(3, 12, 16, 1); }
      else if (d.type === 'forno') { g.fillStyle = '#5c3a2c'; g.fillRect(3, 6, 14, 8); g.fillStyle = '#b06a42'; g.fillRect(4, 5, 12, 8); g.fillStyle = '#241414'; g.fillRect(8, 9, 4, 4); if(hot){g.fillStyle = '#ffb04a'; g.fillRect(9, 11, 2, 2);} }
      else if (d.type === 'celeiro') { g.fillStyle = o; g.fillRect(4, 3, 12, 11); g.fillStyle = '#c9a25a'; g.fillRect(5, 4, 10, 9); g.fillStyle = '#7a5a30'; g.fillRect(3, 2, 14, 2); }
      else if (d.type === 'forja') { g.fillStyle = '#4a2c22'; g.fillRect(2, 7, 12, 8); g.fillStyle = '#9a5a3c'; g.fillRect(3, 6, 10, 7); g.fillStyle = '#241414'; g.fillRect(5, 9, 5, 3); if(hot){g.fillStyle = '#ff8a2a'; g.fillRect(6, 10, 3, 2);} g.fillStyle = '#5a6068'; g.fillRect(14, 10, 5, 2); g.fillRect(16, 12, 1, 3); }
      else if (d.type === 'altoforno') { g.fillStyle = '#4a2c22'; g.fillRect(5, 1, 10, 14); g.fillStyle = '#a8653f'; g.fillRect(6, 1, 8, 13); g.fillStyle = '#7a4630'; for (let j = 0; j < 4; j++) g.fillRect(6, 3 + j * 3, 8, 1); g.fillStyle = '#241414'; g.fillRect(8, 10, 4, 4); if(hot){g.fillStyle = '#ffb04a'; g.fillRect(9, 11, 2, 3);} }
      else if (d.type === 'pote') { g.fillStyle = '#8a4a2e'; g.fillRect(4, 6, 12, 8); g.fillStyle = '#c0703f'; g.fillRect(5, 5, 10, 8); g.fillStyle = d.agua > 0 ? '#5f7f86' : '#d9b877'; g.fillRect(6, 5, 8, 2); g.fillStyle = '#5c2f20'; g.fillRect(8, 4, 4, 2); }
      else if (d.type === 'moquem') { g.fillStyle = o; g.fillRect(3, 4, 1, 10); g.fillRect(16, 4, 1, 10); g.fillStyle = l; g.fillRect(3, 6, 14, 1); g.fillRect(3, 9, 14, 1); g.fillStyle = '#b23a2a'; g.fillRect(6, 7, 3, 2); g.fillRect(11, 7, 3, 2); if(hot){g.fillStyle = '#ffb04a'; g.fillRect(8, 12, 4, 2);} }
      else { g.fillStyle = '#3d8fb0'; g.fillRect(2, 10, 16, 3); g.fillStyle = w; g.fillRect(2, 9, 16, 1); g.fillRect(2, 13, 16, 1); }
      if (d.stock > .2 && d.type !== 'canal') { g.fillStyle = '#fff3b0'; g.fillRect(15, 2, 3, 3); }
    });
    ctx.drawImage(c, Math.round(d.x - 10), Math.round(d.y - 15));
  }
  // Toco e muda: árvore derrubada que ninguém replantou, ou muda crescendo.
  function stump(ctx, t) {
    ctx.fillStyle = '#12302a30'; ctx.fillRect(Math.round(t.x - 6), Math.round(t.y), 12, 2);
    ctx.fillStyle = t.burnt ? '#2a2228' : '#5b3a24'; ctx.fillRect(Math.round(t.x - 4), Math.round(t.y - 4), 8, 4);
    ctx.fillStyle = t.burnt ? '#4a3a3a' : '#c99a62'; ctx.fillRect(Math.round(t.x - 3), Math.round(t.y - 5), 6, 1);
  }
  // Obras: panela fixa, fornalha, decantador, poço, escavação, canteiro de obra coletiva.
  // Roda do moinho: gira com a água, para na seca e aparece partida quando quebra. fase 0..3.
  function roda(g, x, y, fase, estado) {
    const o = '#2a1d18', m = '#8a5a34', l = '#c99a62', px = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h) };
    for (const [a, b, w, h] of [[-2, -5, 5, 1], [-2, 5, 5, 1], [-5, -2, 1, 5], [5, -2, 1, 5], [-4, -4, 2, 1], [3, -4, 2, 1], [-4, 4, 2, 1], [3, 4, 2, 1], [-4, -3, 1, 1], [4, -3, 1, 1], [-4, 3, 1, 1], [4, 3, 1, 1]]) px(m, a, b, w, h);
    const R = [[[1, 0], [0, 1]], [[1, .4], [-.4, 1]], [[.7, .7], [-.7, .7]], [[.4, 1], [-1, .4]]][fase];
    for (const [u, v] of R) for (let r = -4; r <= 4; r++) px(l, Math.round(u * r), Math.round(v * r));
    px(o, 0, 0, 1, 1);
    if (estado === 'quebrado') { g.clearRect(x + 2, y - 5, 4, 4); px(m, 5, 5, 2, 1) }
    g.fillStyle = estado === 'seco' ? '#a5865a' : '#3d8fb0'; g.fillRect(x - 6, y + 6, 13, 2);
    if (estado === 'girando') { g.fillStyle = '#d8f0ff'; g.fillRect(x - 5 + fase * 3, y + 6, 2, 1); g.fillRect(x + 4 - fase, y + 5, 1, 1) }
  }
  function moinho(ctx, w, now) {
    const d = typeof MoinhoTempo !== 'undefined' && w.vazao != null ? w : null;
    const estado = d?.quebrado ? 'quebrado' : d && w.vazao < .25 ? 'seco' : 'girando';
    const fase = estado === 'girando' ? Math.floor(now / (260 / Math.max(.3, w.vazao ?? 1))) % 4 : 0;
    const c = canvas('moinho-' + estado + fase, 30, 24, g => {
      g.fillStyle = '#12302a30'; g.fillRect(8, 20, 21, 3);
      g.fillStyle = '#7a7690'; g.fillRect(13, 9, 14, 12); g.fillStyle = '#9a96a8'; g.fillRect(14, 10, 12, 2); g.fillRect(14, 15, 4, 1); g.fillRect(21, 17, 4, 1);
      g.fillStyle = '#8a5a34'; g.fillRect(11, 6, 18, 4); g.fillRect(13, 4, 14, 2); g.fillStyle = '#c99a62'; g.fillRect(13, 4, 14, 1);
      g.fillStyle = '#2a1d18'; g.fillRect(20, 14, 4, 7); g.fillRect(8, 13, 6, 1);
      roda(g, 7, 13, fase, estado);
    });
    ctx.drawImage(c, Math.round(w.x - 15), Math.round(w.y - 20));
  }
  function work(ctx, w, now = 0, hot=false) {
    if (w.type === 'moinho' && w.done) { moinho(ctx, w, now); return; }
    if (w.type === 'templo' && w.done) return;
    if (w.type === 'praca' && w.done) { plaza(ctx, w); return; }
    if (w.type === 'ponte' && w.done) { bridge(ctx, w); return; }
    const key = 'wk-' + w.type + (w.done ? 1 : 0) + (w.found || '') + (w.lenha > .02 ? 'f' : '')+(hot?'h':'');
    const c = canvas(key, 24, 22, g => {
      const o = '#2a1d18';
      g.fillStyle = '#12302a30'; g.fillRect(2, 18, 20, 3);
      if (!w.done) { g.fillStyle = '#8a5a34'; g.fillRect(3, 14, 18, 3); g.fillRect(5, 11, 14, 3); g.fillStyle = '#9a96a8'; g.fillRect(6, 8, 6, 3); g.fillStyle = o; g.fillRect(19, 2, 1, 16); g.fillStyle = '#ffd35a'; g.fillRect(20, 2, 3, 2); return; }
      if (w.type === 'panela') { g.fillStyle = '#5c5a66'; g.fillRect(5, 15, 14, 3); g.fillStyle = '#8a4a2a'; g.fillRect(6, 8, 12, 8); g.fillStyle = '#b8683a'; g.fillRect(7, 8, 10, 2); if(hot){g.fillStyle = '#ffb04a'; g.fillRect(8, 17, 8, 2);} }
      else if (w.type === 'fornalha') { g.fillStyle = '#4a4656'; g.fillRect(4, 6, 16, 13); g.fillStyle = '#7a7690'; g.fillRect(5, 6, 14, 2); g.fillRect(9, 1, 6, 6); g.fillStyle = '#1e1218'; g.fillRect(9, 12, 6, 6); if(hot){g.fillStyle = '#ff8a3a'; g.fillRect(10, 15, 4, 3);} }
      else if (w.type === 'decantador') { for (const [x, h] of [[4, 10], [10, 12], [16, 9]]) { g.fillStyle = o; g.fillRect(x - 1, 18 - h, 6, h); g.fillStyle = '#c58a5c'; g.fillRect(x, 19 - h, 4, h - 2); g.fillStyle = '#e0b48a'; g.fillRect(x, 19 - h, 4, 1); } g.fillStyle = '#6a8a3a'; g.fillRect(3, 7, 18, 1); }
      else if (w.type === 'poco') { g.fillStyle = '#5c5a66'; g.fillRect(4, 10, 16, 8); g.fillStyle = '#9a96a8'; g.fillRect(5, 10, 14, 3); g.fillStyle = '#1e4a6a'; g.fillRect(7, 11, 10, 2); g.fillStyle = o; g.fillRect(5, 2, 1, 9); g.fillRect(18, 2, 1, 9); g.fillRect(5, 2, 14, 1); g.fillStyle = '#c8955c'; g.fillRect(11, 3, 2, 5); }
      else if (w.type === 'escavacao') { g.fillStyle = '#3a2a20'; g.fillRect(4, 10, 16, 7); g.fillStyle = '#1a120e'; g.fillRect(7, 12, 10, 4); g.fillStyle = '#8a6a4a'; g.fillRect(2, 9, 6, 2); g.fillRect(16, 8, 6, 3); if (w.found === 'o') { g.fillStyle = '#d08a52'; g.fillRect(10, 13, 2, 1); } }
      else if (w.type === 'casacomercio') { g.fillStyle = '#7a5a34'; g.fillRect(3, 9, 18, 9); g.fillStyle = '#c9a050'; g.fillRect(4, 10, 16, 3); g.fillStyle = '#b8503a'; g.fillRect(2, 4, 20, 5); g.fillStyle = '#e07a5a'; g.fillRect(2, 4, 20, 1); g.fillStyle = '#2a1d18'; g.fillRect(10, 13, 4, 5); }
      else if (w.type === 'torre') { g.fillStyle = o; g.fillRect(6, 7, 2, 12); g.fillRect(16, 7, 2, 12); g.fillStyle = '#8a5a34'; g.fillRect(7, 11, 10, 1); g.fillRect(7, 15, 10, 1); g.fillRect(4, 5, 16, 3); g.fillStyle = '#9a96a8'; g.fillRect(9, 3, 6, 2); if (w.lenha > .02) { g.fillStyle = '#ff8a3a'; g.fillRect(10, 1, 4, 2); g.fillStyle = '#ffd35a'; g.fillRect(11, 0, 2, 2); } }
      else if (w.type === 'moinho') { g.fillStyle = '#7a7690'; g.fillRect(8, 8, 13, 10); g.fillStyle = '#9a96a8'; g.fillRect(9, 9, 11, 2); g.fillStyle = '#8a5a34'; g.fillRect(6, 4, 16, 4); g.fillStyle = o; g.fillRect(14, 12, 4, 6); g.fillStyle = '#5a3a24'; g.fillRect(1, 9, 8, 8); g.fillStyle = '#c99a62'; g.fillRect(4, 9, 2, 8); g.fillRect(1, 12, 8, 2); }
      else { g.fillStyle = '#8a5a34'; g.fillRect(4, 12, 16, 5); }
    });
    ctx.drawImage(c, Math.round(w.x - 12), Math.round(w.y - 19));
  }
  // Praça: chão batido, canteiro central e árvores; a cor do canteiro segue o estilo (cultura de quem a ergueu e frequenta)
  // e cada nível de ornamento acrescenta flores e conchas coloridas.
  function plaza(ctx, w) {
    const st = (w.style && w.style.cul) || [.5, .5, .5, .5, .5, .5], orn = w.orn || 0;
    const hue = Math.round(360 * (st[0] * .5 + st[1] * .3 + st[2] * .2)) % 360;
    const c = canvas('pc-' + Math.round(hue / 20) + '-' + orn, 56, 34, g => {
      g.fillStyle = '#12302a30'; g.fillRect(4, 29, 48, 4);
      g.fillStyle = '#a8966a'; g.fillRect(4, 12, 48, 17); g.fillStyle = '#c9b88c'; g.fillRect(6, 13, 44, 14);
      g.fillStyle = 'hsl(' + hue + ',45%,42%)'; g.fillRect(23, 16, 10, 8); g.fillStyle = 'hsl(' + hue + ',55%,62%)'; g.fillRect(24, 16, 8, 2);
      for (const x of [7, 41]) { g.fillStyle = '#5a3a24'; g.fillRect(x + 3, 9, 2, 6); g.fillStyle = '#3d6f2e'; g.fillRect(x, 3, 8, 7); g.fillStyle = '#58993f'; g.fillRect(x + 1, 3, 5, 3); }
      g.fillStyle = '#7a5a34'; g.fillRect(11, 23, 9, 2); g.fillRect(36, 23, 9, 2);
      for (let i = 0; i < orn * 3; i++) { g.fillStyle = 'hsl(' + ((hue + i * 55) % 360) + ',75%,62%)'; g.fillRect(9 + i * 5, 15 + (i % 2) * 8, 2, 2); }
    });
    ctx.drawImage(c, Math.round(w.x - 28), Math.round(w.y - 28));
  }
  function bridge(ctx, w) {    if (w.bridge?.nx != null && typeof MundoPinta !== 'undefined') { MundoPinta.ponte(ctx, w.bridge); return } const half = 46;
    ctx.fillStyle = '#3d2420'; ctx.fillRect(Math.round(w.x - half), Math.round(w.y - 8), half * 2, 16);
    ctx.fillStyle = '#9a6a3c'; for (let x = -half + 1; x < half - 1; x += 4) ctx.fillRect(Math.round(w.x + x), Math.round(w.y - 7), 3, 14);
    ctx.fillStyle = '#5a3527'; ctx.fillRect(Math.round(w.x - half), Math.round(w.y - 9), half * 2, 2); ctx.fillRect(Math.round(w.x - half), Math.round(w.y + 7), half * 2, 2);
  }
  // Templo: plataforma de pedra, colunas e um fogo sagrado. A cor do teto segue o credo.
  function temple(ctx, T, now) {
    const hue = Math.round(360 * (T.creed[0] * .5 + T.creed[1] * .3 + T.creed[2] * .2)) % 360;
    const c = canvas('tp-' + Math.round(hue / 20), 46, 44, g => {
      g.fillStyle = '#12302a40'; g.fillRect(3, 39, 40, 4);
      g.fillStyle = '#5c5a66'; g.fillRect(2, 34, 42, 6); g.fillStyle = '#9a96a8'; g.fillRect(3, 34, 40, 2);
      g.fillStyle = '#d8d2e0'; for (const x of [6, 15, 27, 36]) g.fillRect(x, 16, 4, 18);
      g.fillStyle = '#7a7690'; for (const x of [6, 15, 27, 36]) g.fillRect(x + 3, 16, 1, 18);
      g.fillStyle = 'hsl(' + hue + ',45%,38%)'; g.fillRect(2, 10, 42, 6); g.fillRect(8, 5, 30, 5); g.fillRect(16, 1, 14, 4);
      g.fillStyle = 'hsl(' + hue + ',55%,58%)'; g.fillRect(3, 10, 40, 1); g.fillRect(9, 5, 28, 1);
    });
    ctx.drawImage(c, Math.round(T.x - 23), Math.round(T.y - 42));
    const f = Math.floor(now / 120) % 3;
    ctx.fillStyle = '#ff8a3a'; ctx.fillRect(Math.round(T.x - 2), Math.round(T.y - 14 - f), 4, 4 + f); ctx.fillStyle = '#ffe07a'; ctx.fillRect(Math.round(T.x - 1), Math.round(T.y - 12), 2, 2);
    for (let i = 0; i < (T.orn || 0); i++) { ctx.fillStyle = 'hsl(' + ((hue + 40 + i * 60) % 360) + ',75%,62%)'; ctx.fillRect(Math.round(T.x - 19 + i * 16), Math.round(T.y - 8), 3, 7); ctx.fillRect(Math.round(T.x + 16 - i * 16), Math.round(T.y - 8), 3, 7); }
  }
  // Muro de pedra em volta de um fundo: um anel por nível.
  function wall(ctx, f) {
    for (let lv = 0; lv < f.wall; lv++) {
      const R = 74 + 10 * lv;
      for (let k = 0; k < 40; k++) {
        const a = k / 40 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < .25) continue;
        const x = Math.round(f.x + Math.cos(a) * R), y = Math.round(f.y + Math.sin(a) * R * .62);
        ctx.fillStyle = '#4a4656'; ctx.fillRect(x - 4, y - 7, 9, 8); ctx.fillStyle = (k + lv) % 2 ? '#9a96a8' : '#857f96'; ctx.fillRect(x - 3, y - 7, 7, 5);
      }
    }
  }
  // Carroça com rodas puxada por quem a tem.
  function cart(ctx, x, y, dir, frame) {
    const bx = Math.round(x - dir * 16), by = Math.round(y - 8);
    ctx.fillStyle = '#3d2420'; ctx.fillRect(bx - 8, by - 2, 16, 7); ctx.fillStyle = '#a8743e'; ctx.fillRect(bx - 7, by - 1, 14, 5);
    ctx.fillStyle = '#5a3527'; ctx.fillRect(Math.round(Math.min(bx, x)), by + 2, Math.abs(Math.round(x - bx)), 1);
    for (const wx of [bx - 5, bx + 5]) { ctx.fillStyle = '#2a1d18'; ctx.fillRect(wx - 2, by + 4, 5, 5); ctx.fillStyle = '#c8955c'; ctx.fillRect(wx + (frame % 2 ? -1 : 1), by + 6, 1, 1); }
  }
  return { deposit, device, stump, animal, ore, soil, crop, fence, shelter, fundLevel, depot, hearth, shed, well, ditch, smithy, icon, site, hall, flames, grave, shore, work, temple, wall, cart };
})();
