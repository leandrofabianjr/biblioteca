# AGENTS.md

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Contexto e stack

Biblioteca é uma reescrita do zero de uma aplicação em produção. O banco legado é o único componente reaproveitado. Preserve a compatibilidade dos dados enquanto os dois sistemas compartilharem o banco.

- Next.js com App Router, TypeScript em modo `strict` e Tailwind CSS.
- Vercel para hospedagem.
- PostgreSQL no Neon, com `@neondatabase/serverless` e Drizzle ORM.
- Drizzle Kit para introspecção e Zod para validação de entradas externas.
- npm para gerenciar dependências e executar scripts. Versione o `package-lock.json`.

## Comandos

Execute os comandos na raiz do repositório.

| Comando             | Uso                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `npm ci`            | Instalar as dependências de um checkout com `package-lock.json` atualizado.              |
| `npm run dev`       | Iniciar a aplicação em desenvolvimento.                                                  |
| `npm run lint`      | Verificar o código com ESLint.                                                           |
| `npm run lint:fix`  | Aplicar correções automáticas do ESLint quando fizerem parte da tarefa.                  |
| `npm run typecheck` | Gerar os tipos de rota do Next.js e executar o TypeScript.                               |
| `npm run check`     | Executar lint e typecheck.                                                               |
| `npm run build`     | Gerar e verificar o build de produção.                                                   |
| `npm run start`     | Executar a aplicação após o build de produção.                                           |
| `npm run db:pull`   | Introspectar o PostgreSQL indicado por `DATABASE_URL` e gerar o mapeamento em `src/db/`. |

## Estrutura

| Caminho               | Finalidade                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/app/`            | Páginas, layouts, Route Handlers e Server Actions.                                                            |
| `src/db/index.ts`     | Inicialização do cliente Drizzle no servidor.                                                                 |
| `src/db/schema.ts`    | Mapeamento do schema legado usado pela aplicação.                                                             |
| `src/db/relations.ts` | Relações do Drizzle, quando mantidas em arquivo separado.                                                     |
| `drizzle.config.ts`   | Configuração do Drizzle Kit. Usa `DATABASE_URL`, aponta para `src/db/schema.ts` e grava a saída em `src/db/`. |
| `src/components/ui/`  | Componentes reutilizáveis de interface, incluindo controles de formulário e padrões visuais compartilhados.   |
| `src/dto/`            | Contratos de entrada e saída entre cliente e servidor, com schemas Zod compartilhados quando aplicável.       |

## Banco legado

- O PostgreSQL é a fonte de verdade. Preserve os nomes físicos, tipos, nulabilidade, valores padrão e restrições existentes. Só ajuste o mapeamento quando houver uma estrutura correspondente verificada no banco.
- A aplicação e o Drizzle Kit leem `DATABASE_URL`. Antes de rodar `npm run db:pull`, confirme o banco de destino e use uma credencial com acesso de leitura. Disponibilize a variável no ambiente do comando e mantenha a credencial fora do Git e dos logs.
- `npm run db:pull` gera arquivos diretamente em `src/db/`. Antes de executar o comando, verifique se há alterações locais nessa pasta que possam ser sobrescritas. Depois, revise o diff e os arquivos novos com `git status --short -- src/db/` antes de incorporar o mapeamento.
- Este repositório não gerencia migrações. Não execute `drizzle-kit push`, `drizzle-kit migrate`, `drizzle-kit generate`, alterações de schema ou `TRUNCATE` no banco legado. Se uma funcionalidade exigir uma mudança estrutural, registre a dependência.
- Antes de implementar escritas, verifique as restrições, triggers e cascatas relevantes e confirme a compatibilidade com os registros do sistema atual. Valide escritas e scripts com uma base ou branch isolada.
- Se o significado de campos, status ou relações implícitas afetar a implementação, confirme a regra antes de assumir um comportamento.

## Conexão e consultas

- Inclua `import "server-only";` em `src/db/index.ts`. Mantenha o cliente, o driver e os módulos de acesso ao banco fora dos Client Components.
- Prefira `drizzle-orm/neon-http` para operações não interativas. Use `drizzle-orm/neon-serverless` com WebSocket quando a operação exigir uma transação interativa ou estado de sessão.
- Configure schema e relações conforme a versão instalada do Drizzle. Use o query builder ou a API relacional conforme a consulta. Evite N+1 e preserve a parametrização ao usar SQL.
- Derive tipos de registros com `$inferSelect` e `$inferInsert` quando necessário. Mantenha tipos de aplicação e helpers fora do mapeamento gerado.

## Next.js

- Faça leituras no servidor. Use Server Actions ou Route Handlers como pontos de entrada para mutações. Valide entradas com Zod e confira permissões no servidor quando a operação exigir autorização.
- Defina o cache conforme a necessidade de atualização dos dados e a configuração da versão instalada do Next.js. Considere escritas feitas pelo sistema legado ao definir a política de atualização.
- Após uma escrita bem-sucedida, invalide os caminhos ou as tags afetados quando houver cache associado.

## Componentes de UI

- Use o shadcn/ui como padrão obrigatório e prioritário para componentes de interface. Antes de criar ou alterar um controle, consulte a documentação oficial em `https://ui.shadcn.com/docs/components` e identifique o componente ou a composição oficial que melhor atende ao requisito.
- Adicione componentes do shadcn pelo CLI (`npx shadcn add <componente>`) e reutilize os existentes em `src/components/ui/`. Não recrie manualmente um componente que o shadcn já ofereça, incluindo suas composições recomendadas.
- Prefira compor os primitives e subcomponentes oficiais do shadcn a criar wrappers próprios. Crie componentes em `src/components/ui/` somente quando o shadcn não cobrir a necessidade ou quando houver uma composição reutilizável específica da Biblioteca; esses componentes devem encapsular e preservar as convenções do shadcn.
- Ao adaptar um componente instalado, preserve sua API, acessibilidade, variantes e aliases semânticos sempre que possível. Não substitua estilos ou interações oficiais por implementações próprias sem uma necessidade funcional comprovada.
- Mantenha o estilo dos componentes e suas variantes em `src/components/ui/`. Nas features, componha esses componentes e use Tailwind diretamente apenas quando necessário para o layout ou espaçamento específico da tela.
- Use props para configurar variantes, tamanhos e estados que fazem parte da interface do componente. Mantenha consultas, permissões e regras de negócio na feature ou nos módulos do servidor.
- Quando um padrão visual se repetir, incorpore-o a um componente reutilizável para manter o comportamento e a aparência consistentes.
- Os arquivos de rota em `src/app/` não devem conter HTML nem classes de estilo para montar telas. Crie ou componha um componente reutilizável de UI em `src/components/ui/` ou um componente de feature em `src/components/`.
- Use o espaço para priorizar conteúdo e ações. Mantenha o mínimo de informação decorativa possível; não use sombras, traçados, bordas ou cores sem função clara. Em cards e agrupamentos, prefira a diferença entre os tons semânticos de `background` e `surface` a bordas.

## Formulários e DTOs

- Organize `src/dto/` por funcionalidade. Defina os DTOs de entrada e saída conforme os dados que cada operação recebe e retorna, respeitando os tipos, a nulabilidade e as restrições do schema atual do Drizzle.
- Implemente os formulários com React Hook Form (`react-hook-form`). Configure `useForm` com `zodResolver`, de `@hookform/resolvers/zod`, usando o schema Zod do DTO de entrada da operação. Use os componentes reutilizáveis de `src/components/ui/` para os campos e as mensagens de erro.
- Derive os tipos do formulário a partir do schema Zod. Quando o schema transformar valores, use `z.input<typeof schema>` para os valores dos campos e `z.output<typeof schema>` para o payload validado.
- Valide novamente a entrada no servidor antes de executar a operação. Reutilize o schema do DTO quando o payload tiver o mesmo formato de entrada. Se o formulário transformar os valores antes de enviá-los, valide o formato recebido com um schema Zod correspondente. Verifique permissões e regras que dependam do banco no servidor.
- Modele os DTOs de saída com os campos que o cliente consome. Faça o mapeamento dos registros do Drizzle no servidor e omita campos internos ou sensíveis.
- Mantenha os DTOs e schemas compartilhados livres de dependências exclusivas do servidor, incluindo o cliente do banco.

## Ícones, responsividade e tema

### Ícones

- Use `lucide-react` para os ícones da interface. Importe apenas os ícones utilizados e mantenha tamanhos e espessuras consistentes nos componentes compartilhados.
- Dê um nome acessível aos controles que exibem apenas um ícone. Oculte de leitores de tela os ícones que apenas acompanham um rótulo visível.

### Layout mobile-first

- Desenvolva as telas e os componentes a partir da menor largura suportada. Amplie o layout progressivamente conforme o espaço disponível.
- Aproveite o espaço para dar prioridade ao conteúdo e às ações da tela. Em larguras maiores, ajuste colunas, alinhamento e densidade conforme a necessidade da funcionalidade.
- Verifique o layout em telas estreitas, intermediárias e largas. Evite conteúdo cortado, ações inacessíveis e rolagem horizontal da página.
- Mantenha a interface enxuta. Use texto, ícones, bordas, traçados e cores quando ajudarem a entender o conteúdo, operar um controle ou reconhecer um estado. Evite sombras e elementos puramente decorativos. Preserve contraste, foco visível e feedback de erro.

### Paletas e aliases de cor

- Defina uma paleta para o tema claro e outra para o tema escuro em um único arquivo global de tema. Os dois temas devem expor os mesmos aliases semânticos, com os valores definidos por tema.
- Use aliases como `background`, `surface`, `foreground`, `muted`, `border`, `primary`, `secondary`, `success`, `warning`, `danger` e `focus`. Defina aliases de primeiro plano para superfícies de destaque quando precisar garantir o contraste do conteúdo.
- Integre os aliases ao Tailwind para usar classes como `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground` e `text-danger`. Use os mesmos aliases em ambos os temas. A troca de tema altera os valores no arquivo central.
- É estritamente proibido definir ou referenciar cores diretamente fora do arquivo central de tema, inclusive em componentes de UI e features. Isso inclui cores literais em CSS, estilos inline e SVG, valores arbitrários do Tailwind como `bg-[#123456]` e classes de paleta como `text-red-500`. Use sempre um alias semântico; se faltar um, defina-o em `src/app/globals.css` para os dois temas antes de usá-lo.

## Autenticação

- Use Better Auth com Google como único provedor de login. Mantenha desabilitados o login por senha e os demais provedores.
- Use `BETTER_AUTH_URL` e `BETTER_AUTH_SECRET` para configurar o Better Auth e `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` para o OAuth do Google. Use `GOOGLE_API_KEY` somente em integrações com APIs do Google que precisem dela. Mantenha os segredos no servidor e fora do Git e dos logs.
- Use `src/proxy.ts` para verificar a autenticação e redirecionar o acesso a rotas protegidas. Preserve o acesso à tela de login e ao callback do Google. Valide a sessão e as permissões no servidor antes de retornar dados protegidos ou executar mutações.

## Backlog

- Use `BACKLOG.md` para acompanhar as tarefas da Biblioteca. Preserve o ID de cada tarefa ao alterar seu estado.
- Ao receber um ID, leia o objetivo, as dependências e os critérios de aceite. Atualize a tarefa para `Em andamento` ao iniciar.
- Ao finalizar, registre as verificações executadas e marque como `Concluídas` se os critérios de aceite forem atendidos. Quando uma dependência impedir a conclusão, marque como `Bloqueadas` e descreva o que falta.
- Registre descobertas fora do escopo como tarefas separadas quando forem necessárias para continuar o projeto.

## Verificação

- Rode `npm run check` após mudanças em código. Rode `npm run build` quando a alteração puder afetar a compilação, a configuração ou a renderização de produção.
- Confira o diff da introspecção quando o mapeamento mudar. Valide os fluxos afetados com a base de desenvolvimento.
- Para operações que dependam de atomicidade ou tratamento de concorrência, verifique esses cenários na base isolada.
- Informe na entrega quais verificações passaram e quais ficaram pendentes.
