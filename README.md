# Protótipo do Ginga IA (FIAP · Parcial 04)

Protótipo de média fidelidade do Ginga IA, para o teste com usuários. Clube, adultos e atletas fictícios (Serra Azul
FC, treinador Marcos, coordenadora Renata, a mãe Paula; atletas só com o primeiro nome). Nome do produto ainda
provisório.

A base (moldura do celular, card de tarefas, modo automático, versão celular) veio do `prototype-fiap`. Mesmo tema
neutro do shadcn, sem cor.

## Rodar

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar. Para testar no celular, abra o endereço "Network" (mesma rede Wi-Fi).

## O fluxo

Uma pessoa por tarefa está com o celular:

1. **Treinador, depois do treino** (`/`): conversa de WhatsApp com o Ginga. Toca no microfone, grava, envia. O Ginga
   pergunta qual dos dois Theo, mostra o que entendeu por atleta ("Está certo" / "Corrigir") e guarda. O áudio é apagado
   depois de transcrito; a conversa diz isso. Também aceita mensagem escrita.
2. **Treinador, antes do treino**: lembrete no WhatsApp com quem está sem registro há mais de 3 semanas e o link da
   turma (`/turma`), uma página aberta no navegador, sem instalar nada. Ficha do atleta em `/atleta/:id`.
3. **Treinador, fim de semestre**: link das avaliações (`/turma/avaliacoes`) e a do Theo A. (`/avaliacao/theo-a`), no
   modelo do clube. Cada critério mostra de quais registros saiu; o texto pode ser editado; o conceito é o treinador
   quem dá (a IA não dá nota). No fim, o roteiro para conversar com a família e "Enviar para a coordenação".
4. **Coordenação** (`/coordenacao`): registros por turma e as avaliações do Sub-11. Libera para as famílias só as que
   o treinador fechou. Família que ainda não autorizou fica esperando a autorização.
5. **Família** (`/familia`): pedido de autorização (dados de menor) e, depois, a avaliação do semestre em linguagem de
   casa (`/devolutiva/theo-a`).

Só o Theo A. tem ficha e avaliação completas. Nos outros atletas o protótipo avisa isso.

## Tarefas do teste

São 5, uma por vez (`TASKS` em `src/app/data.ts`, com o critério de sucesso de cada uma no comentário). Cada tarefa
começa do mesmo estado para todo mundo (`startTask` em `src/app/store.ts`), mesmo se a anterior não deu certo.
**Recomeçar** zera tudo para o próximo participante. No **Quero só explorar**, o card deixa escolher o perfil
(treinador, coordenação, família).

**Auto mode** (para apresentar): **Shift+D** ou `?demo=1`. Depois do Começar, o **Play** faz a tarefa sozinho
(`src/shell/autoplay/scripts.ts`). Só no desktop.

Para forçar uma versão: `?modo=celular` ou `?modo=desktop`.

## Onde mexer

- Textos, atletas, registros, rascunho da avaliação e tarefas: `src/app/data.ts`.
- Estado e respostas do Ginga nas conversas: `src/app/store.ts`.
- Telas: `src/app/screens/` (Chats, Team, Review, Coordination, Family).
- Conversa de WhatsApp (bolhas, áudio, gravação): `src/app/components/chat.tsx`. Página aberta por link (barra com o
  endereço): `src/app/components/web.tsx`.
- Moldura, aparelhos, teclado e card de tarefas: `src/shell/`, `src/core/`, `src/app/system/`.

## Publicar (quando quiser)

Por enquanto não tem link público, e esta pasta não tem workflow de publicação. Quando for publicar no GitHub Pages,
copie `.github/workflows/deploy.yml` do `prototype-fiap` e troque `prototype-fiap` por `prototype-gingaia` nos
comentários. O `base` do Vite e o `basename` do router já estão em `/prototype-gingaia/`, então o endereço seria
`https://rpmacabu.github.io/prototype-gingaia/`. Precisa do repositório público (ou GitHub Pro) e de Settings > Pages >
Source: GitHub Actions. Uma versão do workflow que só roda à mão está em `deploy.yml` nos arquivos do projeto no Claude
(`prototype-gingaia/.github/workflows/`).

Para conferir antes, do jeito que vai ficar publicado: `npm run build` e `npm run preview`.
