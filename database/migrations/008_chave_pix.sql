-- Chave Pix opcional aprovada em 16/11/2026. Preserva todas as contas existentes.
WHENEVER SQLERROR EXIT FAILURE ROLLBACK;
DECLARE
    n NUMBER;
    s VARCHAR2(128) := SYS_CONTEXT('USERENV', 'CURRENT_SCHEMA');
BEGIN
    IF s <> 'RACHAI' THEN RAISE_APPLICATION_ERROR(-20002, 'Selecione o schema RACHAI.'); END IF;
    SELECT COUNT(*) INTO n FROM all_tab_columns WHERE owner=s AND table_name='USUARIOS' AND column_name='PIX_TIPO';
    IF n=0 THEN EXECUTE IMMEDIATE 'ALTER TABLE usuarios ADD pix_tipo VARCHAR2(10 CHAR)'; END IF;
    SELECT COUNT(*) INTO n FROM all_tab_columns WHERE owner=s AND table_name='USUARIOS' AND column_name='PIX_CHAVE';
    IF n=0 THEN EXECUTE IMMEDIATE 'ALTER TABLE usuarios ADD pix_chave VARCHAR2(254 CHAR)'; END IF;
    SELECT COUNT(*) INTO n FROM all_constraints WHERE owner=s AND constraint_name='CK_USUARIOS_PIX';
    IF n=0 THEN EXECUTE IMMEDIATE 'ALTER TABLE usuarios ADD CONSTRAINT ck_usuarios_pix CHECK (
        (pix_tipo IS NULL AND pix_chave IS NULL) OR
        (pix_tipo IS NOT NULL AND pix_chave IS NOT NULL AND pix_tipo IN (''CPF'',''CNPJ'',''EMAIL'',''TELEFONE'',''ALEATORIA'')))'; END IF;
END;
/
