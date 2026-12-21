# Simulação pública compartilhada

O serviço descrito em [`render.yaml`](../../render.yaml) executa um único motor de simulação por processo. A página e os endpoints são somente leitura; cada visitante recebe snapshots da mesma instância por Server-Sent Events. O estado inicial é fixo (`a1`, população 16, mapa 1, fundos 4), a configuração documentada para repetir partidas no laboratório do projeto. Reiniciar o processo ou publicar uma revisão nova começa outra partida desde o início.

## Ativação no Render

1. Entre no Render com a conta que tem acesso ao repositório `anarcast/entrevales`.
2. Crie um **Blueprint** e selecione esse repositório e a branch `main`; o Render lê o `render.yaml` da raiz.
3. Confirme a criação do serviço gratuito `entrevales-single-simulation-ih5k` e espere o primeiro deploy ficar disponível em `https://entrevales-single-simulation-ih5k.onrender.com`.
4. Confira `/health` (deve retornar `healthy: true` e, depois da inicialização, `ready: true`) e abra a raiz para acompanhar a simulação.

O serviço tem uma instância e `autoDeployTrigger: commit`, então um commit incorporado em `main` inicia deploy novo e reinicia a simulação. A workflow `live-simulation-keepalive.yml` consulta `/health` a cada dez minutos para reduzir o tempo em suspensão no plano grátis.

## Limites do plano gratuito

O serviço usa memória local e não grava checkpoints. Se o Render suspender, substituir ou reiniciar a instância, a partida começa de novo. A workflow de keepalive reduz a suspensão por inatividade, mas não transforma o plano gratuito em hospedagem com disponibilidade garantida. O avanço depende da CPU disponível e pode ser mais lento que o relógio real. O motor não expõe ações para reiniciar, pausar, acelerar ou editar a partida.

