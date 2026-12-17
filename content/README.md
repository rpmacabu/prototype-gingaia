# Conteúdo do protótipo

Os dados fictícios do Ginga IA ficam aqui, em arquivos: JSON para dados e Markdown para as tarefas, no estilo do Statamic. Não há banco nem servidor. O Vite lê tudo na hora do build (e na hora, no `npm run dev`), e o `src/app/data.ts` transforma no formato que as telas usam.

Nada do que acontece no teste é gravado aqui: notas, textos editados e conversas ficam só na memória do navegador e somem ao recarregar.

| Arquivo | O que tem |
| --- | --- |
| `clube.json` | Clube, turma, pessoas, "hoje", critérios do modelo do clube, legenda da nota de 1 a 10 e as outras turmas do painel da coordenação |
| `atletas.json` | Os 16 atletas do Sub-11, na ordem da lista |
| `atletas/theo-a.json` | O Theo A., o único com ficha e avaliação completas: notas do 1º semestre, registros, rascunho, roteiro da conversa e devolutiva |
| `audio-do-treino.json` | O que o treinador fala no áudio da tarefa 1 e como o Ginga separa por atleta |
| `tarefas/*.md` | As 5 tarefas do teste, na ordem do número no nome do arquivo |

## Como editar

- Nomes, posições, textos e números podem mudar à vontade.
- Os ids (`id`, `criterio`, `perfil`, `avaliacao`) são usados pela lógica do protótipo e não podem mudar. Se um id estiver errado, a página fica em branco e o console do navegador mostra o arquivo, o campo e os valores aceitos.
- `avaliacao` de um atleta: `rascunho`, `aprovada` ou `poucos-registros`.
- `diasSemRegistro` acima de `diasParaLembrete` (21) coloca o atleta no lembrete da tarefa 2.
- No rascunho do Theo, `deOndeSaiu` lista as datas dos registros de onde saiu cada parágrafo; cada data tem de existir em `registros`.
- Atleta fictício e só com o primeiro nome (e a inicial, quando há dois iguais). Nada de nome real de criança.

## Tarefas

Cada tarefa é um `.md` com um cabeçalho, o cenário e o pedido:

```md
---
id: registrar
perfil: treinador
titulo: Depois do treino
hipotese: H1, registra por áudio sem treinamento
---

Cenário, em um ou mais parágrafos.

> O pedido, numa linha que começa com "> ".

## Critério de sucesso (só para quem modera)

Tudo a partir do primeiro título "##" é para quem modera e não aparece no protótipo.
```

`perfil`: `treinador`, `coordenacao` ou `familia`. Depois de mexer no texto de uma tarefa, rode as 5 tarefas no Auto mode (`?demo=1`).
