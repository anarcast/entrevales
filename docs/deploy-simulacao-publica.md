# Simulação pública compartilhada

O serviço descrito em [`render.yaml`](../../render.yaml) executa um único motor público por vez. A página e os endpoints são somente leitura; cada visitante recebe snapshots da mesma instância por Server-Sent Events. Cada partida, inclusive na inicialização do serviço, sorteia semente, população (8–64), mapa (1–2,6), fundos (1–10), recursos, produção, clima, doenças, vida e cultura, normas, grupos, perfis e pontos de partida. Os limites de população e mapa acomodam o serviço compartilhado do Render. Os snapshots de `/api/state` incluem a configuração inicial completa em `configuration`, além de `seed` e `run`, para reprodução da partida.

Quando o último habitante morre, o servidor publica o estado de extinção, encerra somente o worker da simulação pública e cria um novo worker com outra configuração aleatória. O processo HTTP, as conexões SSE e a fila de baterias permanecem ativos. A sequência de atualizações continua crescente. Reiniciar o processo ou publicar uma revisão nova começa outra partida desde o início.

## Ativação no Render

1. Entre no Render com a conta que tem acesso ao repositório `anarcast/entrevales`.
2. Crie um **Blueprint** e selecione esse repositório e a branch `main`; o Render lê o `render.yaml` da raiz.
3. Confirme a criação do serviço gratuito `entrevales-single-simulation-ih5k` e espere o primeiro deploy ficar disponível em `https://entrevales-single-simulation-ih5k.onrender.com`.
4. Confira `/health` (deve retornar `healthy: true` e, depois da inicialização, `ready: true`) e abra a raiz para acompanhar a simulação.

O serviço tem uma instância e `autoDeployTrigger: commit`, então um commit incorporado em `main` inicia deploy novo e reinicia a simulação. A workflow `live-simulation-keepalive.yml` consulta `/health` a cada dez minutos para reduzir o tempo em suspensão no plano grátis.

## Aba de baterias

A pagina tem uma segunda aba para o laboratorio. A sessao administrativa e verificada no servidor (cookie `HttpOnly`, oito horas); o codigo e `BATTERY_ADMIN_CODE`, com `admin` como valor padrao se a variavel nao estiver configurada. A criacao e os downloads JSON/CSV exigem sessao. O servico limita cada partida a 15 minutos simulados, cada bateria a 60 partidas, mantem ate 20 baterias ativas e executa no maximo duas ao mesmo tempo; as outras aguardam na fila. A execucao usa `Bateria.rodar()` e os criterios do `docs/planos/PROTOCOLO_TESTES.md`, incluindo paradas precoces, `zStop` e alertas contabeis.

Fila, andamento e logs ficam em memoria no processo Render; o download inclui configuracao, amostras, motivo de parada, erros contabeis e eventos de fila. Reinicio ou novo deploy apaga o historico e reinicia a fila. A simulacao publica segue na primeira aba e continua somente leitura.

## Limites do plano gratuito

O serviço usa memória local e não grava checkpoints. Se o Render suspender, substituir ou reiniciar a instância, a partida começa de novo. A workflow de keepalive reduz a suspensão por inatividade, mas não transforma o plano gratuito em hospedagem com disponibilidade garantida. O avanço depende da CPU disponível e pode ser mais lento que o relógio real. O motor não expõe ações para reiniciar, pausar, acelerar ou editar a partida.

