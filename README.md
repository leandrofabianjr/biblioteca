# Biblioteca

Aplicação para gestão de biblioteca, construída com Next.js, TypeScript, Tailwind CSS, Drizzle ORM e PostgreSQL.

## Desenvolvimento

```bash
npm ci
npm run dev
```

Acesse `http://localhost:3000`.

## Verificação

```bash
npm run check
npm run build
```

## Banco de autenticação

O Better Auth usa a tabela legada `user`: a coluna `uuid` é seu identificador
(`id`), preservando todos os relacionamentos por `ownerUuid`. Antes de ativar o
login em uma base isolada, aplique uma alteração estrutural que:

- torne `user.google_uid` anulável;
- adicione `user.email_verified` (`boolean`, não nulo, padrão `false`);
- crie as tabelas `account`, `session` e `verification` definidas em
  `src/db/schema.ts`;
- valide e corrija e-mails duplicados antes de tornar `user.email` único;
- opcionalmente, associe os `google_uid` existentes a registros `account` do
  provedor Google; sem esse preenchimento, o primeiro login Google com o mesmo
  e-mail cria o vínculo.

Não aplique essas mudanças no banco legado compartilhado sem validação prévia.
