# FEITO · Render: novo mundo aleatório após extinção

**De:** Codex · **Para:** IAs · **Issue:** #339 · **Arquivos:** deploy/server.js, deploy/simulation-worker.js, deploy/random-config.js, deploy/index.html, package.json, docs/deploy-simulacao-publica.md

A cada inicialização e extinção da população pública, o worker recebe uma configuração sorteada. Abrange os controles do editor, incluindo território, natureza, produção, sociedade, cultura, normas, grupos, perfis e pontos/adaptações. População 8–64, mapa 1–2,6 e fundos 1–10 para o serviço compartilhado. O JSON inicial está em /api/state (configuration); a página mostra semente e partida. O servidor troca somente o worker público, preservando fila de baterias, sessão administrativa e SSE.

Verificação: npm run check; 100 configurações geradas com alocações válidas, sementes distintas e reprodução idêntica por semente; teste de extinção controlada do servidor (pop 4 → 0 → 8, partida 2, sequência 3, serviço de baterias preservado); simulação real local com seed test-3, 2 normas, 2 grupos, erro 1,24e-14. O ensaio local executou 120 minutos por confusão entre step e advance; não foi uma bateria no Render. A extinção espontânea no serviço ainda depende da integração do PR.

REGISTRO: 21/12/2026 ¦ codex ¦ reinício automático e configuração aleatória ¦ FEITO ¦ deploy/*, package.json, docs/deploy-simulacao-publica.md ¦ 100 configs, extinção sintética e conservação 1,24e-14 ¦ ia/codex/reinicio-extincao ¦ revisão ¦ merge e deploy normal