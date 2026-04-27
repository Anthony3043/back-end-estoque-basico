const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function createTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS produtos (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      preco DECIMAL(10,2) NOT NULL,
      quantidade INTEGER NOT NULL,
      descricao TEXT,
      data_atualizacao TIMESTAMP NOT NULL
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS retiradas (
      id TEXT PRIMARY KEY,
      produto_id TEXT NOT NULL,
      nome_produto TEXT NOT NULL,
      quantidade INTEGER NOT NULL,
      preco DECIMAL(10,2) NOT NULL,
      data_retirada TIMESTAMP NOT NULL
    )
  `);
  console.log('Tabelas criadas/verificadas');
}

createTables().catch(console.error);

// GET /api/produtos
app.get('/api/produtos', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM produtos ORDER BY data_atualizacao DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/produtos/:id
app.get('/api/produtos/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM produtos WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/produtos
app.post('/api/produtos', async (req, res) => {
  try {
    const { nome, preco, quantidade, descricao } = req.body;
    const id = Date.now().toString();
    const dataAtualizacao = new Date().toISOString();
    await pool.query(
      'INSERT INTO produtos (id, nome, preco, quantidade, descricao, data_atualizacao) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, nome, preco, quantidade, descricao, dataAtualizacao]
    );
    res.status(201).json({ id, nome, preco, quantidade, descricao, dataAtualizacao });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/produtos/:id
app.put('/api/produtos/:id', async (req, res) => {
  try {
    const { nome, preco, quantidade, descricao } = req.body;
    const dataAtualizacao = new Date().toISOString();
    const { rowCount } = await pool.query(
      'UPDATE produtos SET nome=$1, preco=$2, quantidade=$3, descricao=$4, data_atualizacao=$5 WHERE id=$6',
      [nome, preco, quantidade, descricao, dataAtualizacao, req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json({ message: 'Produto atualizado com sucesso' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/produtos/:id
app.delete('/api/produtos/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM produtos WHERE id=$1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json({ message: 'Produto removido com sucesso' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/retiradas
app.get('/api/retiradas', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM retiradas ORDER BY data_retirada DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/retiradas
app.post('/api/retiradas', async (req, res) => {
  const client = await pool.connect();
  try {
    const { produtoId, nomeProduto, quantidade, preco } = req.body;

    await client.query('BEGIN');

    const { rows } = await client.query('SELECT quantidade FROM produtos WHERE id=$1', [produtoId]);
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    if (rows[0].quantidade < quantidade) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Quantidade insuficiente no estoque' });
    }

    const id = Date.now().toString();
    const dataRetirada = new Date().toISOString();

    await client.query(
      'INSERT INTO retiradas (id, produto_id, nome_produto, quantidade, preco, data_retirada) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, produtoId, nomeProduto, quantidade, preco, dataRetirada]
    );
    await client.query(
      'UPDATE produtos SET quantidade = quantidade - $1, data_atualizacao = $2 WHERE id = $3',
      [quantidade, new Date().toISOString(), produtoId]
    );

    await client.query('COMMIT');
    res.status(201).json({ id, produtoId, nomeProduto, quantidade, preco, dataRetirada });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
