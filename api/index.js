const express = require('express');
const { sql } = require('@vercel/postgres');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Função para criar tabelas
async function createTables() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS produtos (
        id TEXT PRIMARY KEY,
        nome TEXT NOT NULL,
        preco DECIMAL(10,2) NOT NULL,
        quantidade INTEGER NOT NULL,
        descricao TEXT,
        data_atualizacao TIMESTAMP NOT NULL
      )
    `;
    
    await sql`
      CREATE TABLE IF NOT EXISTS retiradas (
        id TEXT PRIMARY KEY,
        produto_id TEXT NOT NULL,
        nome_produto TEXT NOT NULL,
        quantidade INTEGER NOT NULL,
        preco DECIMAL(10,2) NOT NULL,
        data_retirada TIMESTAMP NOT NULL
      )
    `;
    
    console.log('Tabelas criadas/verificadas');
  } catch (error) {
    console.error('Erro ao criar tabelas:', error);
  }
}

// Inicializar tabelas
createTables();

// ROTAS PRODUTOS

// Listar todos os produtos
app.get('/api/produtos', async (req, res) => {
  try {
    const { rows } = await sql`SELECT * FROM produtos ORDER BY data_atualizacao DESC`;
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obter produto por ID
app.get('/api/produtos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await sql`SELECT * FROM produtos WHERE id = ${id}`;
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Adicionar produto
app.post('/api/produtos', async (req, res) => {
  try {
    const { nome, preco, quantidade, descricao } = req.body;
    const id = Date.now().toString();
    const dataAtualizacao = new Date().toISOString();

    await sql`
      INSERT INTO produtos (id, nome, preco, quantidade, descricao, data_atualizacao) 
      VALUES (${id}, ${nome}, ${preco}, ${quantidade}, ${descricao}, ${dataAtualizacao})
    `;
    
    res.status(201).json({ id, nome, preco, quantidade, descricao, dataAtualizacao });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Atualizar produto
app.put('/api/produtos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, preco, quantidade, descricao } = req.body;
    const dataAtualizacao = new Date().toISOString();

    const { rowCount } = await sql`
      UPDATE produtos 
      SET nome = ${nome}, preco = ${preco}, quantidade = ${quantidade}, 
          descricao = ${descricao}, data_atualizacao = ${dataAtualizacao}
      WHERE id = ${id}
    `;
    
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    
    res.json({ message: 'Produto atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Deletar produto
app.delete('/api/produtos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rowCount } = await sql`DELETE FROM produtos WHERE id = ${id}`;
    
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    
    res.json({ message: 'Produto removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ROTAS RETIRADAS

// Listar todas as retiradas
app.get('/api/retiradas', async (req, res) => {
  try {
    const { rows } = await sql`SELECT * FROM retiradas ORDER BY data_retirada DESC`;
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registrar retirada
app.post('/api/retiradas', async (req, res) => {
  try {
    const { produtoId, nomeProduto, quantidade, preco } = req.body;
    const id = Date.now().toString();
    const dataRetirada = new Date().toISOString();

    await sql`
      INSERT INTO retiradas (id, produto_id, nome_produto, quantidade, preco, data_retirada) 
      VALUES (${id}, ${produtoId}, ${nomeProduto}, ${quantidade}, ${preco}, ${dataRetirada})
    `;
    
    res.status(201).json({ id, produtoId, nomeProduto, quantidade, preco, dataRetirada });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rota de teste
app.get('/', (req, res) => {
  res.json({ message: 'API Estoque funcionando!' });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

module.exports = app;