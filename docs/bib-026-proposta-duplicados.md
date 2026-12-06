# BIB-026 — Tratamento de cadastros duplicados

O usuário aprovou uma solução simples: substituir os vínculos pelo cadastro escolhido e excluir fisicamente os duplicados, sem tabela de auditoria.

- Somente `ADM` pode acessar a tela e executar a operação; o servidor valida a permissão.
- Autores, gêneros e editoras são tratados separadamente. Nomes iguais após normalização de caixa e espaços são sugestões; o administrador pode pesquisar e selecionar outros nomes do mesmo tipo. Nenhuma mesclagem ocorre automaticamente.
- O administrador escolhe o cadastro ativo que permanece e um duplicado ativo por operação. A tela informa o que será excluído e pede confirmação.
- Os vínculos de todos os itens, inclusive itens removidos logicamente, passam ao cadastro mantido. Quando um item já tiver os dois vínculos, permanece somente um.
- Os registros incorporados são excluídos fisicamente, conforme decisão do usuário. Seus nomes, criadores e datas deixam de existir; a autoria do cadastro mantido permanece inalterada. Não há auditoria nem reversão automática.
- A transferência, a remoção dos vínculos antigos e a exclusão física acontecem na mesma transação. O servidor bloqueia os registros envolvidos, revalida os dados e rejeita operações inválidas. Nenhum cadastro de outra categoria pode ser incorporado.
- Cadastros excluídos logicamente ficam fora da seleção inicial. A recuperação de vínculos históricos já removidos não faz parte desta tarefa.
- Testar em base isolada a autorização, os vínculos compartilhados, itens excluídos logicamente, rollback, dados concorrentes e formulários abertos antes da mesclagem. Não é necessária uma nova tabela ou migração para a auditoria.
