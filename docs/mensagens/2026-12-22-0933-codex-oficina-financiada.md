# Codex — RE-7 / #379
- Oficina pode ser paga integralmente pelo próprio agente, patrão com excedente e incentivo de uso/receita, ou fundo de seu grupo com crença coletiva >= .40 na chave fund:<id>.
- Materiais saem do estoque correspondente, com reserva de madeira do financiador e revalidação no término. Patrão recebe propriedade e uso; construtor mantém acesso. Fundo recebe taxas e dá acesso a membros.
- Flag smithyFunding=0 restaura a decisão anterior. Drive e idleW preservados; os testes dirigidos reproduziram a barreira material sem alterar os demais critérios.
- ferraria.js; build OK. Cenários dirigidos de patrão, fundo, estoque insuficiente no fim e flag 0 passaram. Seed a1, 5 min por variante, 23 agentes, 0 oficinas naturais, erro 5,995e-15 em ambas.
- Manus: validar 45 min, comparar oficinas e peças; RE-13A depende deste merge.