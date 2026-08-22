# CavFoxy Ink

App de uso pessoal para precificar projetos de tatuagem. Fork do Costurinhas by Keila — mesma espinha de cálculo (custos fixos → valor-hora, materiais normalizados, margem, taxa por forma de pagamento), adaptada pro estúdio: sessões, multiplicadores de experiência/estilo/região, provisão de retoque e foto do projeto.

## Como funciona o cálculo

```
hora efetiva     = (salário ÷ horas do mês) × experiência (1,0 / 1,8 / 2,5)
mão de obra/sessão = (preparo+finalização)/60 × hora + execução/60 × hora × estilo × região
materiais/sessão = Σ ml×R$/ml + Σ unidades + kit de biossegurança
custo do projeto = (materiais + mão de obra + custos fixos rateados) × sessões
                 + horas de arte × hora efetiva
                 + provisão de retoque %
preço fechado    = custo × (1 + margem%) × (1 − desconto pacote%) ÷ (1 − taxa pagamento)
preço por sessão = custo rateado × (1 + margem%) ÷ (1 − taxa), sem desconto
```

## Setup

Igual ao Costurinhas (mesmo NextAuth + whitelist + Telegram). Resumo:

1. Google Cloud Console → credencial OAuth Web → callbacks (só necessário se for testar o login real):
   - `http://localhost:3011/api/auth/callback/google`
   - `https://cavfoxy.pozzitech.ia.br/api/auth/callback/google`
2. `cp .env.example .env` e preencher (ALLOWED_EMAILS: seu e-mail + o da tatuadora).
3. Local: `npm install && npm run dev` (porta 3011; login fica desativado automaticamente fora de produção)
4. VPS: `docker compose up -d --build` (porta 3011), Nginx `nginx-cavfoxy.conf`, certbot.

## Fotos

Upload local em `data/uploads/` (JPG/PNG/WebP, máx 8MB), servido por rota autenticada `/api/fotos/[arquivo]`. Entra no volume do Docker e no diretório de backup — nenhum storage externo.

## Diferenças de modelagem vs. Costurinhas

- Materiais: categorias `ml` (tintas), `unidade` (cartuchos, luvas) e `kit` (custo fixo de biossegurança por sessão).
- Projeto multi-sessão: materiais e tempos são POR SESSÃO; arte é única do projeto.
- Multiplicadores de estilo e região incidem só na execução (preparo/finalização são padrão).
- Retoque: % de provisão no perfil, embutido em todo orçamento.
- Preço duplo: sessão avulsa vs. projeto fechado com desconto de pacote.
- Formas de pagamento com taxas por parcelamento (Pix 0% → 12x 14%).
