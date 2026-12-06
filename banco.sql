-- =====================================================================
-- Sistema Beneficente - banco de dados PostgreSQL
--
-- COMO IMPORTAR:
--   1) Crie o banco (uma vez só), no pgAdmin ou no terminal:
--        CREATE DATABASE sistema_beneficente;
--   2) Abra/conecte no banco "sistema_beneficente" e execute este arquivo:
--        psql -U postgres -d sistema_beneficente -f banco.sql
--      (no pgAdmin: botão direito no banco > Query Tool > abrir este
--       arquivo > executar com F5)
-- =====================================================================

DROP TABLE IF EXISTS clientes;

CREATE TABLE clientes (
    id        SERIAL PRIMARY KEY,
    nome      VARCHAR(150) NOT NULL,
    cpf       VARCHAR(14),
    telefone  VARCHAR(20),
    renda     NUMERIC(12,2) CHECK (renda IS NULL OR renda >= 0)
);

-- Dados de exemplo (os mesmos do preview). Apague se não quiser.
INSERT INTO clientes (nome, cpf, telefone, renda) VALUES
    ('João Santos',   '111.000.999-88', '(11) 97777-1111', 600.00),
    ('Maria Oliveira','222.111.000-99', '(11) 98888-2222', 750.00),
    ('Carlos Silva',  '333.222.111-00', '(11) 99999-3333', 900.00);
