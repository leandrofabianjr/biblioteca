-- Conversao de dados e remocao dos vinculos autorizados; revisar destino e backup.
-- O corte deve impedir gravacoes da versao antiga durante toda a conversao.

LOCK TABLE "user", item, location IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM item i LEFT JOIN "user" u ON u.uuid = i."ownerUuid"
    WHERE i."ownerUuid" IS NULL OR u.uuid IS NULL OR u."deletedAt" IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Item sem proprietario valido; revisar antes de migrar';
  END IF;
  IF EXISTS (
    SELECT 1 FROM location l LEFT JOIN "user" u ON u.uuid = l."ownerUuid"
    WHERE l."ownerUuid" IS NULL OR u.uuid IS NULL
  ) THEN
    RAISE EXCEPTION 'Localizacao sem proprietario valido; revisar antes de migrar';
  END IF;
END $$;

-- A biblioteca padrao tem marcador proprio; o nome pode ser alterado depois.
-- Incluir usuarios excluidos preserva a propriedade de locais historicos.
INSERT INTO library ("ownerUuid", name, "isDefault")
SELECT uuid, 'Biblioteca de ' || name, true FROM "user";

UPDATE item i
SET "libraryUuid" = l.uuid
FROM library l
WHERE l."ownerUuid" = i."ownerUuid" AND l."isDefault" AND l."deletedAt" IS NULL;

-- Reutilizar o UUID da localizacao simplifica a correspondencia e preserva
-- datas e exclusao logica; nenhuma hierarquia e inferida.
INSERT INTO place (uuid, "libraryUuid", description, "createdAt", "updatedAt", "deletedAt")
SELECT old.uuid, lib.uuid, old.description, old."createdAt", old."updatedAt", old."deletedAt"
FROM location old
JOIN library lib ON lib."ownerUuid" = old."ownerUuid" AND lib."isDefault" AND lib."deletedAt" IS NULL;

-- Somente relacoes validas e ativas tornam-se local atual. A data de entrada
-- antiga e desconhecida. O vinculo legado permanece em item.locationUuid para
-- revisao e rastreabilidade quando nao puder ser convertido.
INSERT INTO item_place ("itemUuid", "placeUuid", "libraryUuid", "startedAt")
SELECT i.uuid, p.uuid, i."libraryUuid", NULL
FROM item i
JOIN place p ON p.uuid = i."locationUuid" AND p."libraryUuid" = i."libraryUuid"
WHERE p."deletedAt" IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM item WHERE "libraryUuid" IS NULL) THEN
    RAISE EXCEPTION 'Item sem biblioteca depois da conversao';
  END IF;
  IF (SELECT count(*) FROM location) <> (SELECT count(*) FROM place) THEN
    RAISE EXCEPTION 'Quantidade de locais convertidos divergente';
  END IF;
  IF EXISTS (
    SELECT 1 FROM item i JOIN place p ON p.uuid = i."locationUuid"
    WHERE p."libraryUuid" = i."libraryUuid" AND p."deletedAt" IS NULL
      AND NOT EXISTS (SELECT 1 FROM item_place ip WHERE ip."itemUuid" = i.uuid AND ip."endedAt" IS NULL)
  ) THEN
    RAISE EXCEPTION 'Vinculo de local valido nao convertido';
  END IF;
END $$;

-- Nao definir NOT NULL nem remover item.locationUuid ate que a aplicacao e a
-- estrategia de implantacao garantam que nenhuma versao antiga escreve nela.


--> statement-breakpoint
-- Escopo: somente os vinculos identificados na base de desenvolvimento.
-- Antes de executar no destino, confirmar identificadores, pares item-cadastro,
-- contagens, backup restauravel e compatibilidade do esquema.

DO $$
DECLARE
  alvo record;
  quantidade bigint;
  assinatura text;
BEGIN
  -- O bloqueio impede que um vinculo seja alterado entre a verificacao e o
  -- DELETE. A transacao da migracao deve manter os bloqueios ate o commit.
  LOCK TABLE item_authors, item_genres, author, genre IN SHARE ROW EXCLUSIVE MODE;

  FOR alvo IN
    SELECT * FROM (VALUES
      ('author', '9465dde0-ad80-419d-a962-38b0af33e3be'::uuid, 13, '17f921aa0a0a4099d62ad7e685164c43'),
      ('genre', '788ee237-df7f-447d-bc7c-31d106c58766'::uuid, 43, '6f60e2ac8dff929190325f495c75ad67'),
      ('genre', 'f72ff024-2803-4f18-8248-b5ee0515f165'::uuid, 1, 'b493959b0d7b450bf6f842f30c9cb7a9'),
      ('genre', '57559232-3036-4e78-894b-60a8d33e76fa'::uuid, 3, 'cf82bc539caebee9068acd326e0b4c29')
    ) AS esperado(tipo, id, total, hash_itens)
  LOOP
    IF alvo.tipo = 'author' THEN
      IF NOT EXISTS (SELECT 1 FROM author WHERE uuid = alvo.id AND "deletedAt" IS NOT NULL) THEN
        RAISE EXCEPTION 'Cadastro de autor esperado nao encontrado ou nao excluido: %', alvo.id;
      END IF;
      SELECT count(*), md5(string_agg("itemUuid"::text, ',' ORDER BY "itemUuid"::text))
        INTO quantidade, assinatura FROM item_authors WHERE "authorUuid" = alvo.id;
    ELSE
      IF NOT EXISTS (SELECT 1 FROM genre WHERE uuid = alvo.id AND "deletedAt" IS NOT NULL) THEN
        RAISE EXCEPTION 'Cadastro de genero esperado nao encontrado ou nao excluido: %', alvo.id;
      END IF;
      SELECT count(*), md5(string_agg("itemUuid"::text, ',' ORDER BY "itemUuid"::text))
        INTO quantidade, assinatura FROM item_genres WHERE "genreUuid" = alvo.id;
    END IF;
    IF quantidade <> alvo.total THEN
      RAISE EXCEPTION 'Quantidade divergente para cadastro %: esperada %, encontrada %', alvo.id, alvo.total, quantidade;
    END IF;
    IF assinatura IS DISTINCT FROM alvo.hash_itens THEN
      RAISE EXCEPTION 'Vinculos divergentes para cadastro %', alvo.id;
    END IF;
  END LOOP;

  -- A assinatura e uma verificacao de divergencia, nao uma garantia
  -- criptografica. Validar este trecho e os pares em base isolada antes de
  -- integra-lo a migracao completa.
  DELETE FROM item_authors WHERE "authorUuid" = '9465dde0-ad80-419d-a962-38b0af33e3be'::uuid;
  DELETE FROM item_genres WHERE "genreUuid" IN (
    '788ee237-df7f-447d-bc7c-31d106c58766'::uuid,
    'f72ff024-2803-4f18-8248-b5ee0515f165'::uuid,
    '57559232-3036-4e78-894b-60a8d33e76fa'::uuid
  );
END $$;


