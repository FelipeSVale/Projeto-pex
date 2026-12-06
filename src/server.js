const path = require('path');
// Lê o .env da pasta do projeto, não importa de onde você rodou o comando
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// Limpa o link do banco: tira aspas/espaços e o trecho channel_binding (dá erro em algumas versões)
let url = (process.env.DATABASE_URL || '').trim().replace(/^["']|["']$/g, '');
url = url.replace(/[&?]channel_binding=[^&]*/g, '').replace(/\?$/, '');
if (url.includes('COLE_AQUI')) url = '';


const pool = url
  ? new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } })
  : new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT) || 5432,
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || 'sistema_beneficente',
    });

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Converte o NUMERIC do Postgres (vem como texto) em número
const formatar = (r) => ({ ...r, renda: r.renda === null ? null : Number(r.renda) });

// Limpa e valida os dados recebidos
function lerCorpo(body) {
  const nome = String(body.nome || '').trim();
  const cpf = String(body.cpf || '').trim() || null;
  const telefone = String(body.telefone || '').trim() || null;
  let renda = null;
  if (body.renda !== undefined && body.renda !== null && body.renda !== '') {
    renda = Number(String(body.renda).replace(',', '.'));
    if (Number.isNaN(renda) || renda < 0) return { erro: 'Renda inválida.' };
  }
  if (!nome) return { erro: 'O nome é obrigatório.' };
  return { nome, cpf, telefone, renda };
}

app.get('/clientes', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM clientes ORDER BY id DESC');
    res.json(rows.map(formatar));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao buscar beneficiários.' });
  }
});

app.post('/clientes', async (req, res) => {
  const d = lerCorpo(req.body);
  if (d.erro) return res.status(400).json({ erro: d.erro });
  try {
    const { rows } = await pool.query(
      'INSERT INTO clientes (nome, cpf, telefone, renda) VALUES ($1,$2,$3,$4) RETURNING *',
      [d.nome, d.cpf, d.telefone, d.renda]
    );
    res.status(201).json(formatar(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao cadastrar.' });
  }
});

app.put('/clientes/:id', async (req, res) => {
  const d = lerCorpo(req.body);
  if (d.erro) return res.status(400).json({ erro: d.erro });
  try {
    const { rows } = await pool.query(
      'UPDATE clientes SET nome=$1, cpf=$2, telefone=$3, renda=$4 WHERE id=$5 RETURNING *',
      [d.nome, d.cpf, d.telefone, d.renda, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Beneficiário não encontrado.' });
    res.json(formatar(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao atualizar.' });
  }
});

app.delete('/clientes/:id', async (req, res) => {
  try {
    const r = await pool.query('DELETE FROM clientes WHERE id=$1', [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ erro: 'Beneficiário não encontrado.' });
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao excluir.' });
  }
});

// Cria a tabela sozinho caso você ainda não tenha importado o banco.sql
async function iniciar() {
  if (!url && !process.env.PGPASSWORD) {
    console.error('\nFALTA CONFIGURAR O BANCO: abra o arquivo ".env" (na pasta do projeto),');
    console.error('apague o texto COLE_AQUI... e cole o link do Neon (começa com postgresql://). Salve e rode de novo.\n');
    process.exit(1);
  }
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS clientes (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(150) NOT NULL,
        cpf VARCHAR(14),
        telefone VARCHAR(20),
        renda NUMERIC(12,2) CHECK (renda IS NULL OR renda >= 0)
      )`);
    app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
  } catch (e) {
    console.error('Não foi possível conectar ao PostgreSQL. Confira o arquivo .env e se o banco existe.');
    console.error(e.message);
    process.exit(1);
  }
}
iniciar();
