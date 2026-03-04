# Changelog - Wapi

Todas as mudanças notáveis no projeto Wapi serão documentadas neste arquivo.

## [1.3.0] - 2026-03-04
### Adicionado
- Catálogo de Erros (`cdErro`, `dsErro`, `cdStatus`).
- Sanitização automática de documentos (apenas números).
### Corrigido
- Erro 500 no redirecionamento do Fastify 5 (substituído por alias direto).
- Parsing de CNPJ com Matriz e Situação na mesma linha.

## [1.2.0] - 2026-03-04
### Adicionado
- Unificação de rotas (Health Check e Consulta na raiz `/`).
### Alterado
- Taxonomia das chaves JSON para o padrão Dicionário de Dados (`nmDoc`, `cdDoc`, `linDados`).

## [1.1.0] - 2026-03-04
### Adicionado
- Extração inteligente de Cidade e UF para CNPJ.
- Bloqueio seletivo de recursos (Melhoria de performance).

## [1.0.0] - 2026-03-03
### Adicionado
- Versão inicial do servidor Fastify + Puppeteer.
- Suporte a consultas de CPF e CNPJ.

---
By | Jhonatan Starley
