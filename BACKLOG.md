# Backlog da Biblioteca

Estados: A fazer, Em andamento, Bloqueadas, Concluídas.
A ordem das tarefas em cada estado indica a prioridade.

## A fazer

### BIB-013 — Criar seletor de relações com busca e chips

- Objetivo: substituir os `RelationFilter` da listagem de itens por um controle reutilizável para selecionar múltiplas relações com clareza em telas pequenas e grandes.
- Depende de: BIB-012.
- Aceite:
  - o componente compartilhado fica em `src/components/ui/` e recebe opções, valores selecionados, rótulos e callbacks por props, sem acoplamento a `item`;
  - cada instância oferece busca textual para filtrar localmente as opções disponíveis, mantendo a seleção atual intacta;
  - os valores escolhidos aparecem como chips em uma faixa com rolagem horizontal, sem quebrar ou ocultar controles em telas estreitas;
  - cada chip possui uma ação acessível para remover somente aquela opção;
  - o campo tem uma ação acessível para limpar todas as opções selecionadas;
  - `item-list-screen.tsx` usa o novo componente para localização, autor, gênero e editora, preservando os filtros na URL ao aplicar a busca.
- Verificação:
  - testar busca com e sem resultados, seleção e remoção individual, limpeza total e múltiplas opções em tela estreita;
  - confirmar que a navegação por teclado e os nomes acessíveis das ações funcionam;
  - executar `npm run check` e `npm run build`.

### BIB-003 — Cadastrar itens e relacionamentos

- Objetivo: permitir o cadastro de itens, autores, gêneros, editoras e localizações associados ao acervo do usuário.
- Depende de: BIB-001 e BIB-002.
- Aceite: o formulário valida descrição, ano e relações; permite múltiplos autores, gêneros e editoras; as relações são persistidas de forma atômica.
- Verificação: testar cadastros válidos, inválidos e com múltiplas relações em uma base isolada.

### BIB-004 — Criar cadastros relacionados durante o item

- Objetivo: evitar que o usuário abandone o cadastro de item ao encontrar um autor, gênero, editora ou localização inexistente.
- Depende de: BIB-003.
- Aceite: cada relação pode ser criada no contexto do formulário; o novo registro é selecionado automaticamente e os valores já preenchidos são preservados.
- Verificação: testar a criação de cada tipo de relação dentro do formulário de item.

### BIB-005 — Gerenciar autores, gêneros, editoras e localizações

- Objetivo: disponibilizar telas próprias para os cadastros relacionados.
- Depende de: BIB-001.
- Aceite: cada recurso possui lista, criação, edição e remoção compatíveis com as relações existentes e restritas ao proprietário.
- Verificação: validar leitura e mutação entre usuários distintos e confirmar as regras de exclusão com dados vinculados.

### BIB-006 — Criar detalhe e edição de item

- Objetivo: permitir consultar e atualizar todo o conjunto de dados de um item.
- Depende de: BIB-003 e BIB-005.
- Aceite: a tela exibe relações completas; a edição atualiza dados e vínculos sem afetar itens de outros usuários.
- Verificação: testar alterações de campos e relações, incluindo remoção e substituição de vínculos, em uma base isolada.

### BIB-007 — Criar dashboard inicial

- Objetivo: apresentar um resumo útil do acervo após o login.
- Depende de: BIB-002 e BIB-005.
- Aceite: o dashboard mostra totais de itens, autores, gêneros, editoras e localizações do usuário, além de atalhos úteis para o fluxo principal.
- Verificação: conferir os totais para usuários com acervos distintos e executar `npm run build`.

### BIB-008 — Consolidar autorização e integridade das mutações

- Objetivo: garantir que nenhuma consulta ou escrita atravesse os limites do acervo do usuário autenticado.
- Depende de: BIB-003 e BIB-005.
- Aceite: toda mutação valida `ownerUuid`, relações pertencem ao mesmo usuário e as regras do banco legado foram confirmadas antes de cada escrita.
- Verificação: executar cenários de acesso indevido e testes de concorrência relevantes em uma base isolada.

### BIB-009 — Substituir a tela provisória de perfil

- Objetivo: disponibilizar um perfil de usuário adequado ao produto.
- Depende de: nenhuma.
- Aceite: a tela permite consultar as informações relevantes do usuário e mantém a ação de sair acessível.
- Verificação: testar a rota com e sem sessão e executar `npm run check`.

## Em andamento

### BIB-002 — Listar os itens do usuário

- Objetivo: permitir que o usuário autenticado consulte seu acervo.
- Depende de: BIB-012.
- Aceite:
  - usa a listagem paginada e filtrada do sistema, com consulta e paginação no servidor;
  - mostra somente itens ativos cujo `ownerUuid` corresponde ao usuário autenticado, com descrição, ano, localização, autores, gêneros e editoras ativos do mesmo usuário;
  - permite busca por descrição, filtro de ano (inicial e final), localização, autor, gênero e editora, além de ordenação por descrição, ano e atualização;
  - suporta múltiplos filtros de relações quando a regra de interface exigir;
  - inclui estados vazio, carregamento e erro, preservando filtros e página na URL;
  - evita N+1 ao carregar as relações exibidas na página atual.
- Regra confirmada: registros com `deletedAt` preenchido não aparecem na lista nem nas opções de filtro; relações que não pertencem ao usuário autenticado também não são expostas.
- Verificação:
  - testar busca, cada filtro isolado e combinações de filtros com dados de usuários diferentes;
  - testar paginação, mudança de ordenação e retorno para a primeira página após alterar filtros;
  - confirmar consultas parametrizadas e executar `npm run check`.

## Bloqueadas

Nenhuma tarefa no momento.

## Concluídas

### BIB-012 — Criar listagem paginada e filtrada reutilizável

- Objetivo: estabelecer o padrão de listagens do sistema para recursos como itens, autores, gêneros, editoras e localizações.
- Aceite: contratos Zod e helpers de URL/paginação permitem validar a consulta, calcular `limit`/`offset`, limitar a página ao intervalo válido e devolver o recorte já consultado; os componentes genéricos compõem filtros, resultados vazios e paginação preservando os parâmetros da URL.
- Verificação: `npm run check`, `npm run build` e `git diff --check` executados com sucesso. A primeira consulta Drizzle que aplicar `limit` e `offset` será entregue na BIB-002.

### BIB-001 — Definir a base comum dos CRUDs

- Objetivo: estabelecer os contratos e componentes necessários para os fluxos de dados da Biblioteca.
- Aceite: DTOs Zod, padrões de listagem, formulário, busca, seleção de relações e estados de interface estão definidos para reutilização.
- Verificação: `npm run check`, `npm run build` e `git diff --check` executados com sucesso.

### BIB-010 — Preparar a fundação visual e a navegação autenticada

- Objetivo: disponibilizar uma base visual mínima para as próximas features.
- Aceite: tema claro e escuro centralizado, tela de login, área autenticada, menu de navegação, perfil provisório e logout estão disponíveis.
- Verificação: `npm run check` e `npm run build` executados com sucesso.

### BIB-011 — Integrar Better Auth com login Google

- Objetivo: autenticar usuários por Google preservando os identificadores legados da tabela `user`.
- Aceite: Better Auth usa `user.uuid` como identificador, expõe o handler de autenticação, cria sessões e permite vincular contas Google existentes pelo e-mail.
- Verificação: fluxo de login validado em desenvolvimento; `npm run check` e `npm run build` executados com sucesso.
