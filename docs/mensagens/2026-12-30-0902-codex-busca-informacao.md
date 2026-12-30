# Codex — RF-13 (#730), buscar informação

- Dependência de RF-20/21 (#737/738), coordenação com Claude 4 na issue. A dúvida usa alternativas quase empatadas, idade/confiança do relato, demanda e perdas vividas, com custo de viagem, trabalho e perigo.
- Visita física ao fundo, roça, poço, mercado e censo local; consulta presencial a pessoa conhecida ou suporte escrito. Preços de mercado são gravados por quem realmente trocou no local.
- Fonte pessoal ou escrita tem confiança por assunto, reforçada ou abalada pela conferência física posterior. Conversa pode ocultar estoque/produção ou exagerar necessidade quando há incentivo; relato preserva data, autor e origem.
- Pessoa pode pedir a outra que vá conferir; o interlocutor decide, recebe incumbência, considera fazer a visita e leva resposta presencialmente. API request/convey para o grupo e posteriores encargos de informação da RF-10.
- Arquivos busca-informacao.js, relatos.js, economy.js, menu-familias.js. Chave cfg.buscaInfo=0.
- Verificação: sintaxe, build, contrato isolado de dúvida, fonte que erra, visita e pedido/devolução; cenários naturais de busca e efeito sobre fome pendentes, sem baterias.
REGISTRO: 30/12/2026 | codex | RF-13 | implementação | #730