# situacaocadastralapi 🚀

**Wapi** é uma API de alto desempenho desenvolvida em **Fastify** e **Puppeteer** para consulta automatizada de situação cadastral de CPF e CNPJ diretamente da fonte.

Desenvolvida com foco em automação (N8N, Zapier, Make) e integração com bancos de dados, a Wapi entrega dados sanitizados e estruturados seguindo rigorosos padrões de Dicionário de Dados.

## 🛠️ Principais Funcionalidades

- **Endpoint Unificado**: Uma única rota (`/`) para Health Check e Consultas.
- **Parsing Inteligente**: Extrai Nome/Razão Social, Cidade, UF e Situação Cadastral mesmo em layouts complexos.
- **Catálogo de Erros**: Códigos de erro padronizados (`cdErro`) para fácil tratamento em lógica de backend.
- **Sanitização Automática**: Entrega CPF e CNPJ apenas com números, prontos para persistência.
- **Resiliência**: Gerenciamento automático do ciclo de vida do Puppeteer (Graceful Shutdown).

## 🚀 Como Iniciar

### Pré-requisitos
- Node.js v18+
- Chromium/Chrome (instalado automaticamente pelo Puppeteer)

### Instalação
```bash
npm install
```

### Executar o Servidor
```bash
npm start
```
O servidor estará disponível em `http://localhost:3000`.

## 📡 Endpoints

### 1. Health Check & Consulta (POST `/`)
A rota raiz é polivalente.

**Requisição (Consulta):**
```json
{
  "doc": "000.000.000-00"
}
```

**Resposta de Sucesso:**
```json
{
  "isSucess": true,
  "cdStatus": "OK",
  "cdErro": "000",
  "dsErro": "Sucesso",
  "nmDoc": "cnpj",
  "cdDoc": "00000000000000",
  "cdtempoGastoMs": 1450,
  "linDados": {
    "cdCnpj": "00000000000000",
    "nmRazaoSocial": "EMPRESA EXEMPLO LTDA",
    "dsSituacao": "Ativa",
    "nmCidade": "VILA VELHA",
    "nmUfMatriz": "ES"
  }
}
```

## 📚 Documentação Adicional
- [Dicionário de Dados](./DICTIONARY.md): Detalhamento dos campos e taxonomia.
- [Catálogo de Erros](./DICTIONARY.md#catálogo-de-erros): Códigos de status da API.

## 📜 Licença
Distribuído sob a licença MIT. Veja `LICENSE` para mais informações.

---
By | Jhonatan Starley
