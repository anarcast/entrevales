# Codex — AN-3 (#666), briga, roubo e guerra

- Dependência da AN-12 (#675). Coordenação na #666 com Claude 2.
- Canal visual leva arma corporal realmente usada, motivo, acerto/erro, roubo de bem efetivo, testemunho real, rendição e queda. Golpes à distância continuam ligados exclusivamente ao evento tiro da AN-2. Percepção e dano preservados.
- Briga com investida/recuo, defesa, fuga, mancar, rendição e testemunha; roubo com bem voando; guerra com faixas de grupo, efeitos de choque e rastros de batalha no chão. CombateVisual.marks fornece marcas de batalha recentes para AN-12, expiram e cessam ao fim da guerra.
- Chave cfg.animCombate=0. Módulo não usa sorteio do motor, nem muda estado dos agentes. Efeitos visuais condicionados ao botão.
- Arquivos: combate-visual.js, efeitos.js, poses.js, app.js, life.js, economy.js, conduct.js, social.js e menu-familias.js.
- Verificação: sintaxe, build, contrato isolado de eventos de combate, testemunha, fuga, batalha encerrada e chave desligada. Cena de guerra e comparação de partidas pendentes conforme instrução de não rodar baterias.
REGISTRO: 30/12/2026 | codex | AN-3 | implementação | #666