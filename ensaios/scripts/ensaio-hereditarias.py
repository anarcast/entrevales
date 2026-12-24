# Monta na pasta dada a página do ensaio de ensaio-hereditarias.js (instruções no topo dele). Rodar da raiz.
import os, re, sys

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
ler = lambda f: open(f, encoding='utf-8-sig').read()
order = re.findall(r'[\w-]+\.js', next(l for l in ler('build.ps1').splitlines() if l.startswith('$order =')))
extras = sorted(f for f in os.listdir('.') if f.endswith('.js') and f not in order and not f.endswith('-prior.js'))
files = order[:order.index('economy.js')] + extras + ['economy.js']
teste = ler('ensaios/scripts/ensaio-hereditarias.js')
# DOM falso, o mesmo de bateria.js: alguns módulos tocam no documento ao carregar.
STUB = """self.window=self;const __el=()=>new Proxy(function(){},{get:(t,k)=>k==='getContext'?()=>new Proxy({},{get:()=>()=>({data:[]})}):k==='style'?{}:__el(),apply:()=>__el(),set:()=>true});
self.document={createElement:()=>__el(),getElementById:()=>__el(),querySelector:()=>__el(),querySelectorAll:()=>[],body:__el(),addEventListener(){},fonts:{ready:Promise.resolve()}};
self.localStorage={getItem:()=>null,setItem(){},removeItem(){}};self.requestAnimationFrame=()=>0;
"""
for nome in ('com', 'sem'):  # 'sem' deixa o módulo de fora, para comparar com cfg.hereditarias=0
    src = ';\n'.join(ler(f) for f in files if os.path.exists(f) and not (nome == 'sem' and f == 'hereditarias.js'))
    open(os.path.join(out, nome + '.js'), 'w', encoding='utf-8').write(STUB + src + ';\n' + teste)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write('''<!doctype html><meta charset="utf-8"><pre id="o"></pre><script>
window.R = {};
for (const c of decodeURIComponent(location.hash.slice(1) || 'genes').split(';')) {
  const w = new Worker(c.startsWith('sem') ? 'sem.js' : 'com.js');
  const done = x => { R[c] = x; o.textContent += '== ' + c + '\\n' + x + '\\n'; w.terminate(); };
  w.onmessage = e => done(e.data);
  w.onerror = e => done('ERRO ' + e.message + ' linha ' + e.lineno);
  w.postMessage(c);
}
</script>''')
