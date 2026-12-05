-- Marco do esquema existente, nao uma criacao do banco.
-- Usar somente apos conferir o banco de destino com o snapshot associado.
-- Nao inicializa bancos vazios e nao substitui a verificacao pre-implantacao.
DO $$
DECLARE
  tabela text;
BEGIN
  FOREACH tabela IN ARRAY ARRAY[
    'account', 'author', 'genre', 'item', 'item_authors', 'item_genres',
    'item_publishers', 'location', 'publisher', 'session', 'typeorm_metadata',
    'user', 'verification'
  ] LOOP
    IF to_regclass(format('public.%I', tabela)) IS NULL THEN
      RAISE EXCEPTION 'Baseline recusada: tabela public.% nao existe', tabela;
    END IF;
  END LOOP;
  IF to_regclass('public.library') IS NOT NULL OR to_regclass('public.place') IS NOT NULL THEN
    RAISE EXCEPTION 'Baseline recusada: estruturas novas ja existem sem historico conferido';
  END IF;
END $$;
--> statement-breakpoint
SELECT 1;
