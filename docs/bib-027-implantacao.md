# BIB-027 — Procedimento de implantação em revisão

O histórico foi aplicado com `drizzle-kit migrate` à base dev, após autorização do usuário, e a repetição do comando terminou sem reaplicar as etapas. O migrador também foi exercitado em transação externa revertida, inclusive com simulação de falha e conferência de rollback. O corte de produção exige a versão da aplicação adaptada às bibliotecas, revisão do procedimento, confirmação do destino e backup restaurável.

Em 06/12/2026, após confirmação do destino, backup testado e interrupção das escritas, as quatro migrações foram aplicadas em produção. As contagens e verificações agregadas passaram. O usuário confirmou a publicação, o acesso às telas, a aparência esperada do acervo e o cadastro e edição de um item. Compartilhamento e os demais fluxos de escrita não foram testados individualmente em produção nessa validação. A versão antiga deve permanecer sem acesso de escrita.

## Antes do corte

1. Conferir a identificação da branch, o banco e a credencial sem registrar a URL ou segredos. Verificar backup restaurável recente e testar restauração em uma branch isolada.
2. Executar `node scripts/bib-027-auditar-base.mjs` com a conexão do destino já confirmada. A auditoria é somente de leitura e compara colunas, tipos, nulabilidade, defaults, chaves e índices declarados, além de alertar sobre triggers e tabelas novas ou histórico existentes. Ela não confere integralmente propriedades dos índices, constraints adicionais, extensões ou todas as diferenças possíveis: revisar esses pontos no banco. O teste automático da baseline também confere apenas algumas precondições. A baseline não serve para inicializar banco vazio.
3. Verificar ausência de histórico Drizzle incompatível, ausência das novas tabelas, itens e locais com proprietários válidos e correspondência exata dos vínculos autorizados a remover. Após confirmar o destino e usar credencial de leitura, executar `node scripts/bib-018-auditar-vinculos.mjs` e revisar os pares e divergências; o diagnóstico não altera dados. A migração interrompe em caso de divergência dos alvos conhecidos; outros casos devem ser revisados, nunca eliminados automaticamente.
4. Conferir e testar a aplicação adaptada, inclusive criação de biblioteca padrão para novos usuários, autorização, criação e edição de itens, locais, histórico, catálogo global, dashboard e compartilhamento por e-mail verificado.
5. Definir uma janela de corte e impedir todas as escritas de versões antigas, inclusive clientes externos. Manter a escrita bloqueada até a migração e a validação da versão adaptada terminarem. Os bloqueios transacionais da conversão não impedem escritas antigas depois do commit.

## Corte planejado

Com o destino e a janela confirmados, usar a configuração de migração separada e aplicar o histórico em ordem com Drizzle Kit. Em seguida, verificar histórico registrado, contagens e vínculos, ausência de item sem biblioteca, locais e histórico convertidos, remoção apenas dos vínculos autorizados e integridade dos demais dados. Validar os fluxos autenticados com a versão adaptada antes de liberar escritas.

Não registrar como executada uma baseline apenas porque o nome do banco coincide: bancos de branches diferentes podem ter o mesmo nome. Se a inspeção ou uma precondição divergir, interromper e investigar.

## Recuperação

Antes de permitir novas escritas, em caso de falha manter a aplicação indisponível para escrita e seguir o procedimento de restauração do backup ou da branch aprovado para o ambiente, conferindo novamente os dados. Depois de novas escritas, uma simples reversão para a aplicação antiga ou restauração do backup pode perder dados: preservar primeiro um snapshot do estado atual e planejar a reconciliação. Testar esses procedimentos em base isolada antes do corte definitivo.
