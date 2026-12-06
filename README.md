# Biblioteca

Aplicação web para organizar um acervo pessoal, administrar bibliotecas compartilhadas e consultar itens por autores, gêneros, editoras e locais.

## Stack

- Next.js 16 com App Router e TypeScript strict
- React 19 e Tailwind CSS
- shadcn/ui e lucide-react para a interface
- PostgreSQL no Neon, acessado com `@neondatabase/serverless`
- Drizzle ORM e Drizzle Kit
- Better Auth com login exclusivo pelo Google
- Rollbar para monitoramento de erros em produção
- Zod e React Hook Form para validação de entradas

## Funcionalidades

- Cadastro, edição e remoção de itens do acervo
- Bibliotecas pessoais e bibliotecas compartilhadas por e-mail
- Organização por locais, incluindo hierarquia de estantes, prateleiras e caixas
- Cadastros de autores, gêneros e editoras
- Busca de livros pela integração com Google Books
- Identificação e mesclagem de cadastros duplicados para administradores
- Tema claro e escuro

## Requisitos

- Node.js compatível com a versão usada pelo projeto
- npm
- PostgreSQL acessível pela aplicação
- Credenciais OAuth de um aplicativo Google

## Configuração local

1. Instale as dependências:

   ```bash
   npm ci
   ```

2. Crie um arquivo `.env` na raiz do projeto. Nunca versione esse arquivo:

   ```dotenv
   DATABASE_URL=postgresql://...

   BETTER_AUTH_URL=http://localhost:3000
   BETTER_AUTH_SECRET=uma-chave-secreta

   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   # Opcional: necessário apenas para recursos que usam diretamente a API do Google.
   GOOGLE_API_KEY=...

   # Tokens do projeto Rollbar.
   NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN=...
   ROLLBAR_SERVER_TOKEN=...
   ```

   No Google Cloud, cadastre `http://localhost:3000/api/auth/callback/google` como URI de redirecionamento autorizado.

3. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

4. Acesse [http://localhost:3000](http://localhost:3000) e entre com uma conta Google.

Os tokens devem ser criados em **Project → Settings → Project Access Tokens** no Rollbar. Use um token com escopo `post_client_item` em `NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN` e um token separado com escopo `post_server_item` em `ROLLBAR_SERVER_TOKEN`. O token do servidor nunca deve usar o prefixo `NEXT_PUBLIC_`.

## Comandos

| Comando | Finalidade |
| --- | --- |
| `npm ci` | Instala as dependências a partir do `package-lock.json`. |
| `npm run dev` | Inicia o ambiente de desenvolvimento. |
| `npm run lint` | Executa o ESLint. |
| `npm run lint:fix` | Aplica correções automáticas do ESLint. |
| `npm run typecheck` | Gera os tipos de rota do Next.js e executa o TypeScript. |
| `npm run check` | Executa lint e typecheck. |
| `npm run build` | Gera e valida o build de produção. |
| `npm run start` | Inicia a aplicação após o build. |
| `npm run db:pull` | Introspecta o PostgreSQL e atualiza o mapeamento em `src/db/`. |

## Banco de dados

O PostgreSQL atual é a fonte de verdade da aplicação. O projeto mantém o mapeamento do schema em [src/db/schema.ts](src/db/schema.ts) e usa [drizzle.config.ts](drizzle.config.ts) para a introspecção.

Antes de executar `npm run db:pull`:

- confirme que `DATABASE_URL` aponta para o banco correto;
- use uma credencial com acesso somente de leitura quando possível;
- verifique alterações locais em `src/db/`, pois a introspecção pode sobrescrever arquivos;
- revise o diff gerado antes de incorporá-lo.

Este repositório não gerencia alterações estruturais automaticamente. Não execute `drizzle-kit push`, `drizzle-kit migrate` ou outras mudanças no schema sem revisar o impacto e o procedimento para o ambiente de destino.

## Estrutura principal

```text
src/
├── app/             páginas, layouts e route handlers do App Router
├── components/      componentes de tela e componentes reutilizáveis
├── db/              cliente Drizzle, schema e relações
├── dto/             contratos e schemas Zod compartilhados
├── lib/             consultas, autenticação e regras de negócio
└── proxy.ts         proteção das rotas autenticadas
```

As páginas autenticadas ficam em `src/app/(authenticated)/`. As operações de escrita são implementadas por Server Actions e revalidam as rotas afetadas após a conclusão.

## Verificação antes de entregar

Execute na raiz do projeto:

```bash
npm run check
npm run build
git diff --check
```

Para alterações que envolvam o banco, valide também as consultas e escritas em uma base isolada antes de usar dados de produção.

## Documentação do projeto

- [BACKLOG.md](BACKLOG.md): tarefas, dependências, critérios de aceite e verificações.
