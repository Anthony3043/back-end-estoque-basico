# Backend Estoque Básico

## Pré-requisitos
- Node.js instalado
- MySQL instalado e rodando
- Banco de dados criado com nome `estoque_db`

## Configuração

1. **Configurar MySQL:**
   - Abra o arquivo `server.js`
   - Na linha 12, altere a senha do MySQL:
   ```javascript
   password: 'SUA_SENHA_AQUI'
   ```

2. **Criar banco de dados:**
   ```sql
   CREATE DATABASE estoque_db;
   ```

## Como executar

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Iniciar servidor:**
   ```bash
   npm start
   ```

O servidor rodará em `http://localhost:3000`

## Endpoints disponíveis

### Produtos
- `GET /api/produtos` - Listar todos os produtos
- `GET /api/produtos/:id` - Obter produto por ID
- `POST /api/produtos` - Adicionar produto
- `PUT /api/produtos/:id` - Atualizar produto
- `DELETE /api/produtos/:id` - Deletar produto

### Retiradas
- `GET /api/retiradas` - Listar todas as retiradas
- `POST /api/retiradas` - Registrar retirada

## Estrutura do banco

### Tabela produtos
- id (VARCHAR)
- nome (VARCHAR)
- preco (DECIMAL)
- quantidade (INT)
- descricao (TEXT)
- data_atualizacao (DATETIME)

### Tabela retiradas
- id (VARCHAR)
- produto_id (VARCHAR)
- nome_produto (VARCHAR)
- quantidade (INT)
- preco (DECIMAL)
- data_retirada (DATETIME)