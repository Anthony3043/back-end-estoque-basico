const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Configuração do banco SQLite
const dbPath = path.join(__dirname, 'estoque.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar ao SQLite:', err);
    return;
  }
  console.log('Conectado ao SQLite!');
  createTables();
});

// Função para criar tabelas
function createTables() {
  const createProdutosTable = `
    CREATE TABLE IF NOT EXISTS produtos (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      preco REAL NOT NULL,
      quantidade INTEGER NOT NULL,
      descricao TEXT,
      data_atualizacao DATETIME NOT NULL
    )
  `;

  const createRetiradasTable = `
    CREATE TABLE IF NOT EXISTS retiradas (
      id TEXT PRIMARY KEY,
      produto_id TEXT NOT NULL,
      nome_produto TEXT NOT NULL,
      quantidade INTEGER NOT NULL,
      preco REAL NOT NULL,
      data_retirada DATETIME NOT NULL
    )
  `;

  db.run(createProdutosTable, (err) => {
    if (err) console.error('Erro ao criar tabela produtos:', err);
    else console.log('Tabela produtos criada/verificada');
  });

  db.run(createRetiradasTable, (err) => {
    if (err) console.error('Erro ao criar tabela retiradas:', err);
    else console.log('Tabela retiradas criada/verificada');
  });
}

// ROTAS PRODUTOS

// Listar todos os produtos
app.get('/api/produtos', (req, res) => {
  db.all('SELECT * FROM produtos ORDER BY data_atualizacao DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Obter produto por ID
app.get('/api/produtos/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM produtos WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }
    res.json(row);
  });
});

// Adicionar produto
app.post('/api/produtos', (req, res) => {
  const { nome, preco, quantidade, descricao } = req.body;
  const id = Date.now().toString();
  const dataAtualizacao = new Date().toISOString();

  const query = 'INSERT INTO produtos (id, nome, preco, quantidade, descricao, data_atualizacao) VALUES (?, ?, ?, ?, ?, ?)';
  
  db.run(query, [id, nome, preco, quantidade, descricao, dataAtualizacao], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.status(201).json({ id, nome, preco, quantidade, descricao, dataAtualizacao });
  });
});

// Atualizar produto
app.put('/api/produtos/:id', (req, res) => {
  const { id } = req.params;
  const { nome, preco, quantidade, descricao } = req.body;
  const dataAtualizacao = new Date().toISOString();

  const query = 'UPDATE produtos SET nome = ?, preco = ?, quantidade = ?, descricao = ?, data_atualizacao = ? WHERE id = ?';
  
  db.run(query, [nome, preco, quantidade, descricao, dataAtualizacao, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }
    res.json({ message: 'Produto atualizado com sucesso' });
  });
});

// Deletar produto
app.delete('/api/produtos/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM produtos WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }
    res.json({ message: 'Produto removido com sucesso' });
  });
});

// ROTAS RETIRADAS

// Listar todas as retiradas
app.get('/api/retiradas', (req, res) => {
  db.all('SELECT * FROM retiradas ORDER BY data_retirada DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Registrar retirada
app.post('/api/retiradas', (req, res) => {
  const { produtoId, nomeProduto, quantidade, preco } = req.body;
  const id = Date.now().toString();
  const dataRetirada = new Date().toISOString();

  db.get('SELECT quantidade FROM produtos WHERE id = ?', [produtoId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Produto não encontrado' });
    if (row.quantidade < quantidade) return res.status(400).json({ error: 'Quantidade insuficiente no estoque' });

    const insertQuery = 'INSERT INTO retiradas (id, produto_id, nome_produto, quantidade, preco, data_retirada) VALUES (?, ?, ?, ?, ?, ?)';
    db.run(insertQuery, [id, produtoId, nomeProduto, quantidade, preco, dataRetirada], function(err) {
      if (err) return res.status(500).json({ error: err.message });

      const updateQuery = 'UPDATE produtos SET quantidade = quantidade - ?, data_atualizacao = ? WHERE id = ?';
      db.run(updateQuery, [quantidade, new Date().toISOString(), produtoId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id, produtoId, nomeProduto, quantidade, preco, dataRetirada });
      });
    });
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});