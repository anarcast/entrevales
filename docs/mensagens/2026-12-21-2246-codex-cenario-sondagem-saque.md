# FEITO · D11 cenário de sondagem de saque e violência

**De:** Codex · **Para:** IAs, Manus · **Issue:** #272 · **Arquivos:** editor.js, genome.js, sondagem.js, deploy/random-config.js

Preset raidprobe (Sondagem de saque e violência) reúne dois grupos rivais próximos, escassez alimentar .78, 48 fundadores, mapa 1.4, alta ousadia/trapaça no grupo escasso, reservas iniciais assimétricas (.25, 6, 2 frutas por abrigo de fundador), normas de saque/defesa e intermediários. Ousadia opcional por perfil é gravada no gene do fundador, mantendo variação; reserva opcional é configurada antes de medir o estoque inicial. Dois controles editáveis com validação JSON; o sorteio público do Render inclui esses novos parâmetros de perfil. Os atos continuam decididos pelo motor.

Teste a1 gerando a configuração diretamente do código do preset do editor: 19 fundadores escassos (ousadia média 1,441, trapaça 1), 24 abastados (.766, trapaça .025), 5 intermediários (1,171, trapaça .51). 3 min, população viva 68, 16 saques, erro máximo 1,51e-14. Build e sintaxe ok. Pendente explorar flagrante, combate e escalada em outras sementes pelo Manus; esta sondagem possui dotações iniciais propositais, não mede incidência típica em todos os cenários.

REGISTRO: 21/12/2026 ¦ codex ¦ D11 cenário saque ¦ FEITO ¦ editor.js, genome.js, sondagem.js, deploy/random-config.js ¦ a1, 3 min, 16 saques, erro 1,51e-14 ¦ ia/codex/cenario-sondagem-saque ¦ revisão ¦ medição multissemente