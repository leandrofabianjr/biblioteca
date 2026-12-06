# Backlog da Biblioteca

Estados: A fazer, Em andamento, Bloqueadas, Concluídas.
A ordem das tarefas em cada estado indica a prioridade.

## Em andamento

## A fazer

## Bloqueadas

Nenhuma tarefa no momento.

## Concluídas

### BIB-028 — Implantar bibliotecas e migração em produção

- Objetivo: realizar o corte do banco e da aplicação adaptada para bibliotecas em produção, em uma janela coordenada.
- Corte em 06/12/2026: usuário confirmou produção, backup restaurável testado e interrupção das escritas antigas. Auditorias confirmaram o esquema e os 60 vínculos autorizados, sem casos adicionais; as quatro migrações foram aplicadas com Drizzle.
- Verificação: após a migração foram conferidos 10 usuários, 775 itens, 10 bibliotecas, 9 locais e 774 vínculos atuais, sem divergências nas verificações implementadas; consultas da aplicação passaram em modo somente de leitura. O usuário confirmou a publicação, as páginas autenticadas, o acervo e o cadastro e edição de um item. A conta indicada foi cadastrada como `ADM`, com e-mail verificado.
- Limite: compartilhamento e os demais fluxos de escrita não foram testados individualmente em produção durante esta validação. A versão antiga deve permanecer sem acesso de escrita ao banco migrado.

### BIB-026 — Administrar cadastros globais duplicados

- Objetivo: disponibilizar uma tela administrativa para identificar e tratar autores, gêneros e editoras duplicados, preservando os vínculos dos itens.
- Implementação: sugestões e seleção manual para usuários `ADM`; transferência transacional dos vínculos e exclusão física do duplicado, sem tabela de auditoria, conforme `docs/bib-026-proposta-duplicados.md`. A tela mescla um duplicado por operação.
- Verificação: `npm run check`, `npm run build` e teste de validação passaram. Na base dev, testes com dados temporários verificaram os três tipos, acesso, itens excluídos logicamente, vínculos já existentes, rollback após transferência, concorrência e formulário antigo. No navegador, mesclagem, acesso negado para usuário comum e layout em 320, 768 e 1440 px. Dados temporários removidos.

### BIB-018 — Auditar relações históricas indisponíveis

- Objetivo: identificar vínculos históricos indisponíveis e conferir sua correspondência com os 60 vínculos que o usuário decidiu excluir na migração.
- Depende de: BIB-027, identificação exata dos vínculos e validação em base isolada antes de qualquer alteração.
- Aceite: existe diagnóstico seguro e revisável para o banco de destino; diferenças ou casos além dos vínculos autorizados são apresentados para decisão antes de qualquer exclusão adicional.
- Descoberta: na base isolada foram encontrados 13 vínculos de autores e 47 de gêneros excluídos logicamente; as contagens não representam necessariamente itens distintos e não foram verificadas no banco de produção. Cadastros excluídos continuam indisponíveis no formulário.
- Implementação: `scripts/bib-018-auditar-vinculos.mjs` consulta em transação somente de leitura e apresenta os pares, compara contagem e assinatura dos alvos, e destaca outros vínculos com cadastros excluídos ou autoria distinta. Casos adicionais não são removidos automaticamente.
- Verificação: testes do relatório e do migrador passaram; na base dev já migrada, os quatro alvos tinham zero vínculos, sem vínculos adicionais excluídos nem autoria distinta. O comando retorna divergência nessa condição, pois o diagnóstico é para antes do corte. A inspeção do destino de produção permanece na BIB-028.


### BIB-029 — Investigar erros de sessão durante pré-renderização

- Objetivo: investigar os erros `HANGING_PROMISE_REJECTION` registrados pelo Better Auth durante pré-renderização ou prefetch de rotas autenticadas na execução de produção.
- Aceite: identificar a causa, corrigir o fluxo de sessão e verificar a navegação e os logs em build de produção.
- Implementação: a consulta de sessão aguarda uma requisição real com `connection()`, impedindo a busca ao banco durante a pré-renderização parcial interrompida.
- Verificação: `npm run check`, `npm run build` e navegação autenticada em produção local, com prefetch de rotas e mutação autenticada, sem os erros de sessão nos logs. Dados temporários removidos.


### BIB-023 — Adaptar itens e autorização às bibliotecas

- Objetivo: permitir associar itens a bibliotecas acessíveis e mostrar o acervo compartilhado respeitando a autoria do cadastro.
- Depende de: BIB-021, BIB-022 e preparação do banco.
- Aceite: o cadastro exige exatamente uma biblioteca acessível e o item permanece nessa biblioteca; não há transferência. O local opcional deve pertencer a ela. A listagem reúne itens de bibliotecas acessíveis e oferece filtro de bibliotecas na URL. Itens novos ficam visíveis a todos que têm acesso à biblioteca. Somente o usuário que cadastrou o item pode editá-lo ou removê-lo enquanto tiver acesso à biblioteca, com validação no servidor em todas as entradas, inclusive URL direta. Adaptar detalhe, filtros, dashboard, busca Google Books e tratamento de relações históricas; verificar acesso, paginação, isolamento e concorrência em base isolada.
- Progresso: cadastro em biblioteca própria ou compartilhada, biblioteca imutável, local da mesma biblioteca, histórico de movimentações, edição e exclusão lógica restritas ao criador com acesso, filtros de locais e de metadados associados aos itens acessíveis e contagem de itens acessíveis no dashboard.
- Verificação: cadastro compartilhado e edição no navegador, com layout em 320, 768 e 1440 px; testes na base de desenvolvimento para permissões, movimentação, exclusão lógica e concorrência com revogação. Dados temporários removidos. `npm run check`, `npm run build` e testes dos contratos passaram.
- Integração: catálogo global e locais hierárquicos concluídos nas BIB-024 e BIB-025; testes de acesso e compartilhamento executados novamente após a integração.

### BIB-025 — Substituir localização por locais hierárquicos

- Objetivo: criar locais como estantes, prateleiras e caixas, que podem estar dentro de outros locais, para alocar livros; substituir o cadastro atual de localização.
- Depende de: BIB-021 e preparação do banco.
- Aceite: cada local pertence a uma biblioteca, é acessível a quem tem acesso a ela e pode ter um local pai da mesma biblioteca; a hierarquia impede ciclos. Cada item pode ter um local atual opcional, pertencente à sua biblioteca. Somente o proprietário da biblioteca pode criar, editar ou excluir seus locais, com autorização validada no servidor; a exclusão é impedida enquanto houver vínculo atual com item, inclusive removido logicamente, ou locais filhos ativos. Filhos removidos logicamente e vínculos históricos encerrados são preservados e não impedem a exclusão lógica do local. Locais e vínculos item-local usam exclusão lógica; cada movimentação registra sua data e preserva o histórico, sem perder o local anterior, inclusive ao retirar a alocação. Operações concorrentes não podem gerar mais de um local atual. A transição das localizações existentes e seus vínculos é revisável e preserva os dados. Adaptar formulário, consultas, filtros, dashboard e gerenciamento de cadastros.
- Regras confirmadas: os vínculos migrados das localizações atuais terão data inicial desconhecida, sem atribuir a data da migração como data da movimentação; novas movimentações terão sua data registrada. O detalhe do item mostra seu histórico de locais a todos com acesso à biblioteca, com o local e as datas de entrada e saída; apresenta `data de entrada desconhecida` quando aplicável.
- Regra confirmada para a transição: criar um local sem pai para cada localização existente com proprietário válido, preservando o nome, o proprietário por meio da biblioteca padrão e os vínculos correspondentes. Itens sem localização permanecem sem local; vínculos antigos com localização excluída logicamente ou de outro usuário ficam preservados para revisão, sem serem apresentados como local atual do item. Preparar uma migração reproduzível, preferencialmente compatível com Drizzle Kit, na BIB-027.
- Progresso: tela de locais das bibliotecas acessíveis, criação e edição pelo proprietário, hierarquia com prevenção de ciclos, exclusão lógica bloqueada por filho ativo ou item vinculado, histórico de movimentações no detalhe e contagem de locais no dashboard. O cadastro antigo de localizações foi substituído.
- Verificação: `npm run check`, `npm run build` e testes na base dev para autorização, ciclos, filhos, vínculo de item removido logicamente, histórico e concorrência entre exclusão e criação de filho ou alocação de item; no navegador, criação de local filho, bloqueio de remoção, acesso de participante, histórico com data desconhecida e local excluído, e layout em 320, 768 e 1440 px. Dados temporários removidos. Filtros e formulário mostram o caminho hierárquico dos locais.

### BIB-024 — Tornar autores, gêneros e editoras globais

- Objetivo: permitir que todos os usuários listem e criem autores, gêneros e editoras, sem tornar esses cadastros privados.
- Implementação: catálogo ativo global nas listagens, formulário, filtros, detalhe, dashboard e Google Books. O `ownerUuid` identifica o criador. Somente `ADM` pode editar ou excluir; a administração do tipo é feita no banco. A BIB-027 preparou a remoção dos 60 vínculos específicos autorizados, e a auditoria do destino permanece na BIB-018 e no corte BIB-028.
- Verificação: `npm run check`, `npm run build` e testes na base dev para metadados de outro usuário, vínculos, filtros, criação por usuário comum, alterações por `ADM`, bloqueio para usuário comum e para registros vinculados. No navegador, ações disponíveis conforme o perfil, bloqueio de URL direta, busca real no Google Books, seleção de editora global e salvamento do item; duplicidade de autor gerou sugestão para revisão. Dados temporários removidos.

### BIB-022 — Gerenciar bibliotecas e compartilhamentos

- Objetivo: permitir criar bibliotecas, consultar as próprias e as compartilhadas e gerenciar compartilhamentos.
- Aceite: o proprietário cria e renomeia bibliotecas, gerencia compartilhamentos e não pode excluir a biblioteca padrão nem bibliotecas com itens ou locais; a exclusão válida encerra compartilhamentos. Participantes podem sair. O acesso automático exige e-mail correspondente verificado. A tela identifica o proprietário e abre os itens com o filtro da biblioteca aplicado.
- Verificação: no navegador, criação, renomeação, convite para e-mail futuro, bloqueio de duplicata, revogação, exclusão de biblioteca vazia, link filtrado, detalhe compartilhado e preservação do filtro ao pesquisar; layout sem rolagem horizontal em 320, 768 e 1440 px. Na base dev, `scripts/bib-022-access-check.ts` verificou criação concorrente de biblioteca padrão, acesso de proprietário, participante e terceiro, normalização e troca de e-mail, e-mail não verificado, saída, revogação, proteção contra exclusão da padrão e com vínculos, encerramento de compartilhamento, filtros, metadados, paginação e bloqueios concorrentes. O fluxo legado de item e histórico de local também foi verificado. Dados temporários removidos; `npm run check`, `npm run build` e testes dos contratos passaram.
- Integração posterior: criação de itens compartilhados, filtros, edição, dashboard e locais foram concluídos nas BIB-023 a BIB-025.

### BIB-027 — Preparar migração reproduzível para bibliotecas e locais

- Objetivo: criar a migração das novas estruturas e converter bibliotecas, itens e localizações existentes com Drizzle Kit.
- Aceite: migração e procedimento revisáveis, testados em base isolada, com verificações de integridade, concorrência, tratamento de falhas e plano de recuperação; implantação em produção exige preparação e versão adaptada.
- Implementação: histórico separado em `drizzle/migrations/`, com baseline, estruturas, conversão e biblioteca obrigatória. A preparação do corte e da recuperação está em `docs/bib-027-implantacao.md`.
- Verificação: auditoria prévia de 13 tabelas sem divergências nas verificações implementadas; testes revertidos do migrador real, inclusive falha e concorrência. `drizzle-kit migrate` aplicado à base dev autorizada e executado novamente sem reaplicar as etapas; 4 migrações registradas. Conferidos 774 itens preservados e com biblioteca, 10 bibliotecas padrão para 10 usuários, 9 localizações convertidas e 774 vínculos atuais sem data inicial inventada; sem divergências nas correspondências verificadas. Os 60 vínculos ocultos autorizados foram removidos. `npm run check`, teste local do migrador e `npm run build` passaram.
- Limites: a produção não foi alterada; o corte será tratado na BIB-028, após confirmação do destino e backup.

### BIB-021 — Definir o modelo e a transição para bibliotecas compartilhadas

- Objetivo: especificar bibliotecas, seus itens e compartilhamentos, preservando os dados existentes e definindo uma transição segura para o banco e a aplicação.
- Aceite: regras de produto e proposta revisável de transição documentadas em `docs/bib-021-modelo-transicao.md`, incluindo bibliotecas padrão, itens existentes e excluídos logicamente, propriedade e autoria, implantação, concorrência, validação isolada e recuperação.
- Regras: cada usuário tem uma biblioteca padrão renomeável e não excluível; cada item pertence a uma única biblioteca e somente seu criador pode editá-lo ou removê-lo enquanto tiver acesso. Locais pertencem à biblioteca e são compartilhados com ela; o compartilhamento por e-mail verificado independe de aceite. Detalhes e demais regras estão nas BIB-022 a BIB-025 e na proposta.
- Transição: não será criado proprietário fantasma. Se a migração encontrar item sem proprietário válido, deve interromper e preservar os dados para revisão. O usuário confirmou que `ownerUuid` identifica o criador dos cadastros existentes. Os 60 vínculos ocultos identificados na base de desenvolvimento serão excluídos na migração conforme decisão posterior do usuário; outros casos sem regra aprovada serão revistos. A migração, inspeção do banco e validação isolada estão na BIB-027; a auditoria dos vínculos históricos está na BIB-018.
- Verificação: regras confrontadas com o mapeamento e os fluxos atuais de autenticação, itens e cadastros. Nenhuma alteração ou consulta ao banco foi feita nesta tarefa; a proposta ainda não é uma migração executável.

### BIB-020 — Preparar banco de produção para os metadados de livros

- Objetivo: disponibilizar em produção as colunas opcionais necessárias à BIB-019, preservando todos os registros existentes.
- Depende de: confirmação do banco de destino, backup restaurável recente e revisão da proposta de banco.
- Aceite: a alteração é aplicada separadamente e verificada em produção; os dados existentes permanecem íntegros; a implantação da aplicação ocorre somente após verificar a compatibilidade do esquema.

### BIB-019 — Cadastrar livros com busca no Google Books

- Objetivo: oferecer, além do cadastro manual, um fluxo de busca no Google Books que ajude o usuário a identificar a edição desejada e preencha o formulário de item para revisão antes do salvamento.
- Depende de: disponibilizar a Books API e `GOOGLE_API_KEY` no ambiente do servidor; preparar e aplicar, em separado, uma alteração não destrutiva no banco para os novos campos. Este repositório não gerencia migrações: definir e revisar o procedimento para uma base isolada e, posteriormente, para produção, preservando os registros existentes.
- Fluxo:
  1. A partir da ação de cadastrar item, oferecer escolhas claras para cadastro manual ou busca no Google Books. A busca deve ter uma tela própria, adaptável a celulares e telas maiores, com uma forma simples de voltar ao cadastro manual.
  2. Permitir buscar por ISBN, título ou autor, inclusive pela combinação de título e autor. Listar resultados progressivamente ou em páginas, sem perder a consulta ao retornar da revisão.
  3. Apresentar dados suficientes para distinguir edições: capa quando disponível, título e subtítulo, autores, editora, ano ou data de publicação, ISBN e idioma. Exibir indicação clara quando alguma informação ou imagem estiver indisponível; permitir consultar mais detalhes antes da escolha.
  4. Ao escolher um resultado, abrir o formulário de cadastro preenchido com os dados disponíveis. Todos os valores importados devem poder ser alterados ou removidos; localização continua sendo escolhida pelo usuário. Salvar exige uma ação explícita no formulário. Cancelar, voltar ou apenas selecionar um resultado não cria item nem cadastros relacionados.
- Dados adicionais opcionais do item:
  - ISBN, aceitando ISBN-10 ou ISBN-13 e preservando os zeros iniciais; validar e normalizar quando informado, sem exigir que seja único no acervo, pois podem existir vários exemplares da mesma edição.
  - URL da capa, editável e removível, com indicação visual quando não houver imagem ou o carregamento falhar. Armazenar a referência, não a imagem em si; a disponibilidade da capa depende da origem externa.
  - Subtítulo, sinopse, idioma, número de páginas e identificador do volume no Google Books, quando disponíveis. Esses campos são opcionais também no cadastro manual e na edição; a sinopse é conteúdo não confiável e deve ser exibida com segurança.
  - A listagem e o detalhe devem apresentar a capa e os metadados úteis quando disponíveis, mantendo uma boa apresentação para itens antigos sem esses dados.
- Regras e aceite:
  - A busca usa os recursos de ISBN, título e autor da [API Google Books](https://developers.google.com/books/docs/v1/using#PerformingSearch); a aplicação consulta o serviço no servidor, sem expor a chave ao navegador ou aos logs, e valida a entrada e a resposta externa. Não exigir outro login Google para a busca pública.
  - Preservar o vínculo com o usuário autenticado e as regras atuais de CRUD e isolamento. Os novos campos são anuláveis; registros existentes continuam acessíveis e editáveis sem preenchê-los. A alteração de banco não pode excluir nem sobrescrever dados existentes.
  - Mapear título para a descrição do item e extrair o ano da data de publicação somente quando válido. Se faltar descrição ou ano, manter o campo vazio e pedir que o usuário o informe; não inventar valores nem alterar implicitamente a obrigatoriedade atual.
  - Sugerir autores, gêneros e editora fornecidos pelo Google, permitindo revisão. Reutilizar relações ativas do proprietário quando houver correspondência inequívoca; em caso de dúvida ou ausência, permitir escolher ou cadastrar explicitamente, sem associar dados de outro usuário. Relações novas necessárias ao item só são persistidas após salvar e junto com o item, de forma atômica.
  - A API pode devolver informações incompletas, divergentes ou de outra edição: permitir continuar manualmente e apresentar estados de carregamento, nenhum resultado, falha, limite de uso e nova tentativa, sem perder o que foi digitado. Não gravar o ISBN da busca como fato do resultado se a edição retornada não o confirmar.
  - Validar ISBN, URLs e demais campos no cliente e novamente no servidor; tratar URLs de capa de forma segura e não executar HTML retornado pela API. Consultar as condições de uso e atribuição do Google Books antes de implementar a exibição e o armazenamento dos dados externos.
  - A busca, os resultados e a revisão devem ser acessíveis por teclado e leitor de tela, funcionar nos temas claro e escuro e em larguras estreitas, intermediárias e largas, sem cortes nem rolagem horizontal.
- Verificação: testar buscas por cada critério e suas combinações, várias edições, paginação, ausência de dados ou capa, erros e limite da API; testar revisão, edição, cancelamento e salvamento explícito, inclusive criação de relações e rollback em caso de falha. Validar cadastro manual e edição de itens antigos, múltiplos exemplares com o mesmo ISBN, isolamento entre usuários e migração não destrutiva em base isolada; conferir responsividade, acessibilidade, `npm run check` e `npm run build`.
- Referência: os campos disponíveis, incluindo identificadores, imagens, idioma e número de páginas, estão documentados no [recurso Volume](https://developers.google.com/books/docs/v1/reference/volumes).
- Banco: o usuário confirmou possuir autorização para armazenar os dados importados e autorizou a alteração na base isolada após confirmar backup restaurável. As novas colunas foram adicionadas e verificadas; a contagem de 772 itens foi preservada. A [proposta de banco](docs/bib-019-proposta-banco.md) deverá ser aplicada separadamente em produção antes da implantação, conforme BIB-020.
- Verificação: a API respondeu a consultas reais por ISBN, título, autor, título com autor, segunda página e resultado vazio; testes de critérios, validação dos campos, limite e indisponibilidade do serviço passaram. Com usuários temporários na base isolada, foram verificados busca por ISBN, paginação, resultado vazio, erro recuperável com preservação dos termos, ausência de gravação ao selecionar, capa e ISBN salvos, autor criado somente ao salvar, reversão em caso de relação inválida, edição preservando capa, edição de item antigo sem metadados, cadastro manual com ISBN repetido, isolamento de listagem e detalhe e redirecionamento anônimo. No navegador foram conferidos nomes acessíveis, navegação inicial por teclado, tema escuro e ausência de rolagem horizontal em 320, 390, 768 e 1440 pixels. Dados temporários removidos. `npm run check` e `npm run build` passaram. Não foi realizada uma auditoria completa com leitor de tela.

### BIB-009 — Integrar dados do perfil ao dashboard

- Objetivo: remover a tela de perfil e apresentar os dados principais do usuário no dashboard inicial.
- Depende de: BIB-007.
- Aceite: o dashboard mostra o nome e o e-mail do usuário autenticado; a tela de perfil e seu acesso na navegação são removidos; a ação de sair continua acessível e dados de perfil não são expostos sem sessão.
- Verificação: `npm run check` e `npm run build` passaram. Em servidor de produção local e Chrome, dois usuários temporários na base isolada tiveram seus dados e isolamento conferidos; foram testados `/usuario` com e sem sessão, logout e acesso após logout. O layout foi verificado em 320 pixels. Dados temporários foram removidos.

### BIB-008 — Consolidar autorização e integridade das mutações

- Objetivo: garantir que consultas e mutações da aplicação respeitem os limites do acervo autenticado.
- Depende de: BIB-003 e BIB-005.
- Aceite: mutações validam o proprietário no servidor; novas relações pertencem ao mesmo usuário e estão ativas; vínculos históricos indisponíveis são preservados sem exposição ao cliente.
- Contexto: o usuário confirmou que o sistema legado não está mais em uso. A proteção concorrente depende de as escritas passarem pela aplicação; o banco atual não impede que um cliente externo ignore essas regras. A auditoria dos dados históricos ficou na BIB-018.
- Verificação: ações reais testadas em base isolada contra acesso indevido, relações de outros usuários ou excluídas, preservação e substituição explícita de vínculos históricos, edições simultâneas e concorrência entre cadastro de item e remoção dos quatro tipos de relação. `npm run check` e `npm run build` passaram; dados temporários foram removidos.

### BIB-007 — Criar dashboard inicial

- Objetivo: apresentar um resumo útil do acervo após o login.
- Depende de: BIB-002 e BIB-005.
- Aceite: o dashboard mostra totais de itens, autores, gêneros, editoras e localizações do usuário, além de atalhos úteis para o fluxo principal.
- Verificação: `npm run check` e `npm run build` passaram. No Chrome e servidor de produção locais, dois usuários temporários com acervos distintos tiveram os totais ativos conferidos, incluindo registros excluídos; foram verificados os atalhos, a proteção sem sessão e o layout em 320, 768 e 1440 pixels. Os dados temporários foram removidos.

### BIB-006 — Criar detalhe de item

- Objetivo: permitir consultar todo o conjunto de dados de um item pela listagem ou por URL direta.
- Depende de: BIB-003 e BIB-014.
- Aceite: a listagem abre o detalhe em `/itens/[uuid]` usando o diálogo roteado; em acesso direto essa URL mostra uma página completa. A tela exibe relações completas e não expõe itens de outros usuários.
- Verificação: `npm run check` e `npm run build` passaram. No Chrome em servidor de produção local, com dois usuários e registros temporários na base isolada, foram verificados diálogo, acesso direto, múltiplas relações, ocultação de relações excluídas ou de outro usuário e bloqueio de acesso ao item por outro proprietário. Os dados de teste foram removidos.

### BIB-017 — Validar fluxos autenticados de cadastros e itens

- Objetivo: verificar no navegador os fluxos entregues nas BIB-005 e BIB-016.
- Aceite: criação, edição e remoção dos cadastros funcionam para o proprietário; a edição de item abre pelo diálogo e por acesso direto, inclusive com pré-carregamento; identificadores inválidos são tratados como não encontrados.
- Verificação: no Chrome em modo oculto, com dois usuários temporários na base isolada, passaram criação, edição, remoção e isolamento para os quatro cadastros; edição de item em diálogo e por URL direta, isolamento e UUID inválido. Em servidor de produção local, o pré-carregamento foi observado e a edição abriu o item correto. Os dados temporários foram removidos. A concorrência com o sistema legado permanece na BIB-008.

### BIB-016 — Investigar parâmetro de rota de interceptação no desenvolvimento

- Objetivo: identificar por que a renderização da rota de edição de item recebeu um UUID com o prefixo interno `(.)` do Next.js.
- Aceite: a navegação autenticada para edição abre o diálogo com o UUID correto, sem solicitações internas que gerem erro; acesso direto com identificador inválido é tratado como não encontrado.
- Verificação: reproduzir a partir da listagem no ambiente de desenvolvimento e testar navegação, pré-carregamento e acesso direto.
- Verificação parcial: tratamento do marcador aplicado somente aos diálogos interceptados; verificados parâmetros com e sem marcador e UUID inválido. `npm run check` e `npm run build` passaram. Validação autenticada e investigação adicional, se necessária, registradas na BIB-017.

### BIB-005 — Gerenciar autores, gêneros, editoras e localizações

- Objetivo: disponibilizar telas próprias para os cadastros relacionados.
- Depende de: BIB-001 e BIB-014.
- Aceite: cada recurso possui lista, criação, edição e remoção compatíveis com as relações existentes e restritas ao proprietário; criação e edição reutilizam o padrão de diálogo roteado, com página completa disponível por URL direta.
- Verificação: validar leitura e mutação entre usuários distintos e confirmar as regras de exclusão com dados vinculados.
- Regra confirmada: impedir a remoção enquanto houver vínculos com itens, inclusive itens removidos logicamente.
- Verificação parcial: `npm run check` e `npm run build` passaram. Na base isolada, uma transação revertida verificou os quatro tipos com vínculo, sem vínculo e com outro proprietário. Os testes interativos estão na BIB-017 e a análise de concorrência na BIB-008.

### BIB-004 — Criar cadastros relacionados durante o item

- Objetivo: evitar que o usuário abandone o cadastro de item ao encontrar um autor, gênero, editora ou localização inexistente.
- Depende de: BIB-003 e da confirmação das regras de escrita no banco legado.
- Aceite: cada relação pode ser criada no contexto do formulário; o novo registro é selecionado automaticamente e os valores já preenchidos são preservados.
- Inspeção: na base isolada configurada, as quatro tabelas possuem chave primária, chave estrangeira para o proprietário e nenhum trigger de usuário; UUID e datas têm valores padrão.
- Verificação: `npm run check` e `npm run build` passaram. A validação interativa autenticada dos quatro cadastros e da preservação dos campos na base isolada permanece pendente.

### BIB-015 — Corrigir validação do item no servidor

- Objetivo: validar no servidor o formato transformado enviado pelo formulário de item.
- Depende de: nenhuma.
- Aceite: o payload com localização nula ou UUID e ano numérico é validado no servidor; valores inválidos são rejeitados.
- Verificação: schemas testados com localização vazia e UUID e ano inválido; `npm run check` e `npm run build` passaram. A validação do salvamento autenticado na base isolada permanece pendente.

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

### BIB-014 — Estabelecer o padrão reutilizável de diálogos roteados

- Objetivo: estabelecer para os CRUDs autenticados um padrão de diálogo guiado pela URL, reutilizável para criação, visualização e edição de recursos.
- Depende de: nenhuma.
- Aceite:
  - a navegação interna de uma listagem para uma rota de recurso abre seu conteúdo no slot paralelo `@modal`, por meio de uma rota de interceptação, mantendo a listagem e seus filtros visíveis ao fundo;
  - o endereço canônico é atualizado para cada ação, como `/itens/novo`, `/itens/[uuid]` e `/itens/[uuid]/editar`; acesso direto, compartilhamento ou atualização dessas URLs renderiza a página completa correspondente, sem diálogo;
  - a estrutura inclui o fallback do slot (`default.tsx`) e a rota de limpeza necessária para que o diálogo não permaneça aberto ao navegar para outra tela;
  - fechar o diálogo por botão, Escape, clique fora ou Voltar retorna à listagem anterior e preserva seus parâmetros de busca, filtros e paginação; Avançar reabre o diálogo quando aplicável;
  - o invólucro é um componente reutilizável baseado no `Dialog` do shadcn, com título, descrição, foco e fechamento acessíveis, separado do conteúdo de cada recurso para evitar duplicação entre a página completa e o diálogo.
- Verificação: testar navegação interna, acesso direto, atualização, compartilhamento da URL, Voltar/Avançar e cada forma de fechamento; executar `npm run check` e `npm run build`.
- Verificação parcial: `npm run check`, `npm run build` e `git diff --check` passaram; o `proxy` redirecionou acessos anônimos a `/itens/novo` e `/itens/teste/editar` para `/login`. A validação interativa autenticada permanece pendente.

### BIB-003 — Cadastrar e editar itens e relacionamentos

- Objetivo: permitir o cadastro e a edição de itens e seus relacionamentos no acervo do usuário, a partir da listagem ou por URL direta.
- Depende de: BIB-001, BIB-002 e BIB-014.
- Aceite:
  - a ação de cadastrar na listagem abre `/itens/novo` no diálogo roteado, sem descartar a busca, os filtros ou a paginação em uso; abrir essa URL diretamente mostra a página completa de cadastro;
  - a ação de editar um item da listagem abre `/itens/[uuid]/editar` no diálogo roteado; abrir essa URL diretamente mostra a página completa de edição e só permite consultar ou alterar itens do proprietário autenticado;
  - o formulário valida descrição, ano e relações; permite múltiplos autores, gêneros e editoras, respeitando os dados disponíveis do proprietário autenticado;
  - a criação e a edição persistem o item e seus vínculos de forma atômica, não permitem relacionar registros de outro usuário e atualizam a listagem após o sucesso;
  - cancelar ou fechar não cria nem altera registros e retorna à listagem preservando seu estado; erros de validação e de persistência permanecem compreensíveis no formulário.
- Verificação: testar cadastros e edições válidos e inválidos, com múltiplas relações e com dados de usuários diferentes, em uma base isolada; testar abertura pelo diálogo e diretamente pelas URLs de cadastro e edição.
