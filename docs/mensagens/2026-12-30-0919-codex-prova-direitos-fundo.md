# Codex — OR-4, fontes de prova do fundo (#743), etapa independente

- ProvaFundo.transaction(s, ator, fundo, bem, quantidade, tipo) guarda o que testemunhas presentes viram nos atos reais de pôr e tirar. A memória é limitada e envelhece com a conta atual; relatos podem circular entre testemunhas.
- ProvaFundo.resolve(s, observador, pessoa, fundo, razão, bem) retorna {known, source, frame, value}, incluindo memória, vista, testemunha, objeto ou registro disponível. Fatos indisponíveis retornam known=false; não há consulta de saldo alheio à distância.
- Nesta etapa: pertencer, precisar, contribuir, pagar com ficha física. A máquina Potes.direito da OR-2 (#718, Claude 2) ainda não está disponível. A chave provaFundo é opt-in até o ponto de junção, que também deve resolver as demais razões, ler o campo prova e gravar a razão da saída.
- Arquivos: prova-fundo.js, social.js, menu-familias.js. Contrato isolado demonstrou presença, envelhecimento, suporte e ausência de fato; sintaxe, diff e build. Nenhuma bateria.
- Esta etapa não fecha #743. Após #718, integrar a API ao executor e avaliar as cenas especificadas.

REGISTRO: OR-4, etapa independente de aquisição de evidência; integração aguarda #718.