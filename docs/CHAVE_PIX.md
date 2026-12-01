# Chave Pix opcional

Aprovada em 16/11/2026 como melhoria após as Ondas 1–8, antes da publicação.

- Cadastro aceita `pix` opcional: `{ "tipo": "EMAIL", "chave": "pessoa@example.com" }`.
- `GET /api/auth/eu` retorna a chave somente da própria conta.
- `PUT /api/auth/eu/pix` aceita `{ "tipo": "...", "chave": "..." }`; ambos vazios removem a chave. Sessão e CSRF obrigatórios. Não aceita ID de outra conta.
- `GET /api/grupos/{id}/acertos/sugestoes` inclui `recebedorPix` em cada sugestão, após autorização de membro atual. Conta legada ou recebedor sem chave retorna null. Resumo e histórico não incluem a chave.
- Migração `008_chave_pix.sql`: colunas opcionais `USUARIOS.PIX_TIPO` e `USUARIOS.PIX_CHAVE`, com restrição de preenchimento conjunto. Pode ser repetida e preserva dados existentes.
- Tipos: CPF, CNPJ, EMAIL, TELEFONE, ALEATORIA. Formatação de CPF/CNPJ e telefone é normalizada; e-mail e UUID ficam em minúsculo. Telefone exige código internacional com +. Validação básica de formato, sem comprovação de registro no banco, dígitos verificadores ou titularidade.
- A interface Minha conta permite cadastrar/alterar/remover. Acertos mostram chave e Copiar chave Pix, com seleção manual se a área de transferência não estiver disponível. Confira o recebedor no aplicativo bancário.
- Copiar uma chave não registra pagamento. Nenhuma transferência, integração bancária, cobrança EMV/QR Code ou notificação foi implementada. F16/F19 continuam fora do escopo.

Referência de formato: https://www.bcb.gov.br/content/estabilidadefinanceira/pix/API-DICT.html

Validação em 16/11/2026: 91 testes backend aprovados, incluindo Oracle real, sem falhas ou testes ignorados; migração 008 aplicada duas vezes para conferir idempotência. Quinze testes frontend, lint, build e formatação aprovados. Navegador com API simulada: cadastro com Pix, Minha conta, edição/remoção, cópia real para a área de transferência e seleção manual quando bloqueada; desktop e celular sem transbordamento. API local recompilada, reiniciada e respondendo HTTP 200 em /api/auth/csrf. Dados anteriores preservados. Homologação do usuário pendente; nenhum commit/push ou publicação realizado neste ajuste.
