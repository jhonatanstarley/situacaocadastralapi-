# Dicionário de Dados (Data Dictionary) - Wapi

Este documento descreve a taxonomia e o formato dos campos retornados pela API Wapi.

## Nível Raiz (Root Object)

| Chave | Tipo | Descrição | Exemplo |
| :--- | :--- | :--- | :--- |
| `isSucess` | Boolean | Indica se a operação foi concluída sem exceções técnicas. | `true` |
| `cdStatus` | String | Status semântico da operação (`OK`, `ERRO`). | `OK` |
| `cdErro` | String | Código numérico catalogado do erro ou sucesso. | `000` |
| `dsErro` | String | Descrição legível do status ou erro. | `Sucesso` |
| `nmDoc` | String | Tipo de documento identificado (`cpf`, `cnpj`, `system`). | `cnpj` |
| `cdDoc` | String | O documento consultado (apenas números). | `08582627000100` |
| `cdtempoGastoMs` | Number | Tempo total da operação em milissegundos. | `15114` |
| `linDados` | Object | Bloco contendo os dados extraídos da fonte. | `{ ... }` |

## Bloco de Dados (`linDados`)

| Chave | Descrição | Sanitização |
| :--- | :--- | :--- |
| `cdCpf` | CPF extraído. | Apenas números |
| `cdCnpj` | CNPJ extraído. | Apenas números |
| `nmPessoa` | Nome completo (para CPF). | Texto original |
| `nmRazaoSocial` | Razão Social completa (para CNPJ). | Texto original |
| `dsSituacao` | Situação Cadastral (Ativa, Inapta, Baixada, etc). | Texto limpo |
| `nmCidade` | Cidade de origem da Matriz/Filial. | Texto original |
| `nmUfMatriz` | Sigla da UF da Matriz/Filial. | 2 letras (Maiúsculo) |
| `dtAbertura` | Data de abertura ou inscrição. | DD/MM/AAAA |

## Catálogo de Erros

| cdErro | dsErro | Descrição |
| :--- | :--- | :--- |
| **000** | Sucesso | Operação realizada com êxito. |
| **101** | Documento Inválido | Formato de documento não reconhecido (deve ter 11 ou 14 dígitos). |
| **102** | Falha na Extração | O site respondeu mas os dados não puderam ser mapeados. |
| **103** | Resultado Inexistente | O documento não consta na base da fonte consultada. |
| **999** | Erro Interno | Exceção não tratada no núcleo do sistema. |
