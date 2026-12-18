# Conteúdo do protótipo

Os dados fictícios do Ginga IA ficam aqui, em arquivos: JSON para dados e Markdown para as tarefas, no estilo do Statamic. Não há banco nem servidor. O Vite lê tudo na hora do build (e na hora, no `npm run dev`), e o `src/app/data.ts` transforma no formato que as telas usam.

Nada do que acontece no teste é gravado aqui: notas, textos editados e conversas ficam só na memória do navegador e somem ao recarregar.

| Arquivo | O que tem |
| --- | --- |
| `clubes.json` | Os 3 clubes do white label (mesmos dados, marca diferente): `id` (vai no endereço do site), `nome`, `cor` (cor de ação do site e do escudo) e `escudo` (`listras`, `faixa` ou `diagonal`) |
| `clube.json` | Turma, pessoas, "hoje" (o texto e a `dataDeHoje`, que conta os dias desde o último registro), critérios do modelo do clube, legenda da nota de 1 a 5, o prazo das avaliações (`prazoDasAvaliacoes`), as outras turmas do treinador (`outrasTurmasDoTreinador`, inventadas: atletas, avaliações fechadas e as pendências `emRascunho`, `semRegistro` e `semAutorizacao`, com atletas fictícios só de primeiro nome; aparecem nos cards da página Hoje, mas não abrem) e as outras turmas do painel da coordenação |
| `atletas.json` | Os 16 atletas do Sub-11: nome, posição, se a família autorizou, a situação da avaliação e `foto` (caminho em `public/`; sem `foto`, o avatar mostra a inicial) |
| `atletas/<id>.json` | Um por atleta: `notasDo1oSemestre`, `registros` (a contagem e os dias desde o último saem daqui), `rascunho` por critério com `deOndeSaiu`, `conversaComAFamilia`; nas avaliações `aprovada`, `notasDo2oSemestre`; no Theo A., também a `devolutiva` da tarefa 5. Com poucos registros (`poucos-registros`), sem rascunho |
| `audio-do-treino.json` | O que o treinador fala no áudio da tarefa 1 e como o Ginga separa por atleta |
| `tarefas/*.md` | As 5 tarefas do teste, na ordem do número no nome do arquivo |

## Como editar

- Nomes, posições, textos e números podem mudar à vontade.
- Os ids (`id`, `criterio`, `perfil`, `avaliacao`) são usados pela lógica do protótipo e não podem mudar. Se um id estiver errado, a página fica em branco e o console do navegador mostra o arquivo, o campo e os valores aceitos.
- `avaliacao` de um atleta: `rascunho`, `aprovada` ou `poucos-registros`.
- Mais de `diasParaLembrete` (21) dias desde o último registro coloca o atleta no lembrete da tarefa 2.
- `avaliacao` `rascunho` precisa de `rascunho` no arquivo do atleta; `aprovada` precisa de `notasDo2oSemestre`.
- No rascunho, `deOndeSaiu` lista as datas dos registros de onde saiu cada parágrafo; cada data tem de existir em `registros`.
- Atleta fictício e só com o primeiro nome (e a inicial, quando há dois iguais). Nada de nome real de criança.

## Tarefas

Cada tarefa é um `.md` com um cabeçalho, o cenário e o pedido:

```md
---
id: registrar
perfil: treinador
titulo: Depois do treino
hipotese: H1, registra pelo WhatsApp (áudio ou texto) sem treinamento
---

Cenário, em um ou mais parágrafos.

> O pedido, numa linha que começa com "> ".

## Critério de sucesso (só para quem modera)

Tudo a partir do primeiro título "##" é para quem modera e não aparece no protótipo.
```

`perfil`: `treinador`, `coordenacao` ou `familia`. Depois de mexer no texto de uma tarefa, rode as 5 tarefas no Auto mode (`?demo=1`).
