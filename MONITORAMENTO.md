# CavFoxy Ink — Integração no monitoramento da VPS

Guia para plugar o app no monitoramento que já roda na VPS (SRE agent via Telegram). Duas partes: **alertas de acesso negado** (nativo do app, só configurar) e **healthcheck/observabilidade** (adicionar no que já existe).

---

## 1. Alerta de tentativa de acesso negada (Telegram)

O app já envia o alerta sozinho — quando uma conta Google fora da whitelist tenta logar, ele grava no CSV (`data/tentativas-negadas.csv`) **e** dispara mensagem no Telegram. Não precisa de watcher, cron ou script externo.

### Configurar

No `.env` do app (mesmo diretório do `docker-compose.yml`):

```env
TELEGRAM_BOT_TOKEN=123456:ABC-seu-token   # pode usar o mesmo bot do SRE agent
TELEGRAM_CHAT_ID=-100xxxxxxxxxx           # chat/grupo que já recebe os alertas
```

Se você quiser os alertas no mesmo grupo do SRE agent, use o mesmo `chat_id` que ele já usa. Para descobrir o chat_id de um chat novo:

```bash
# mande uma mensagem qualquer no chat com o bot, depois:
curl -s "https://api.telegram.org/bot$TOKEN/getUpdates" | python3 -m json.tool | grep -A2 '"chat"'
```

Depois de editar o `.env`:

```bash
cd ~/apps/cavfoxyink
docker compose up -d   # recria o container com as novas vars
```

### Testar

```bash
# 1. Teste direto do bot (confirma token e chat_id):
curl -s -X POST "https://api.telegram.org/bot$TOKEN/sendMessage" \
  -d chat_id="$CHAT_ID" -d text="teste cavfoxy"

# 2. Teste real: tente logar no app com uma conta Google fora da whitelist.
#    Deve chegar: "🚫 CavFoxy Ink — acesso negado" com email e horário.
```

Formato da mensagem que chega:

```
🚫 CavFoxy Ink — acesso negado
📧 fulano@gmail.com
👤 Fulano da Silva
🕐 20/08/2026 14:32:07
```

> **Nota:** alerta e CSV só capturam quem completou o login no Google e foi barrado
> pela whitelist. Bloqueios na tela de consentimento do Google (app OAuth em modo
> "Testing") acontecem antes e não chegam ao app.

---

## 2. Healthcheck no SRE agent

Adicionar o app na lista de serviços monitorados. Endpoint recomendado:

```
https://cavfoxy.pozzitech.ia.br/entrar
```

- `/entrar` responde **200 sem autenticação** (é a tela de login) — ideal pra healthcheck.
- A raiz `/` responde **307** (redirect pro login) quando não autenticado; se o seu check segue redirects, também funciona, mas `/entrar` é mais direto.

Se o SRE agent monitora containers, o nome é `cavfoxyink`:

```bash
docker inspect -f '{{.State.Status}}' cavfoxyink   # esperado: running
```

Check local (dentro da VPS, sem passar pelo Nginx):

```bash
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3011/entrar   # esperado: 200
```

---

## 3. Logs do app

```bash
docker logs -f cavfoxyink            # tempo real
docker logs --since 1h cavfoxyink    # última hora
```

Erros de envio do Telegram aparecem como `Falha ao enviar alerta Telegram:` (o login continua funcionando mesmo se o Telegram falhar — o alerta nunca bloqueia o fluxo).

---

## 4. Backup (já incluso no projeto)

`backup-db.sh` faz backup consistente do SQLite (WAL-safe) e mantém 30 dias. O CSV de tentativas fica no mesmo volume `data/`. Cron:

```
0 3 * * * /root/apps/cavfoxyink/backup-db.sh
```

Para incluir o CSV no backup junto com o banco, adicione ao final do script:

```bash
cp "$DIR/data/tentativas-negadas.csv" "$BACKUP_DIR/tentativas-$STAMP.csv" 2>/dev/null || true
```

---

## Resumo do que adicionar no que já existe

| Onde | O quê |
|---|---|
| `.env` do app | `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` (mesmo bot/chat do SRE) |
| SRE agent | Healthcheck `https://cavfoxy.pozzitech.ia.br/entrar` → 200 |
| SRE agent (opcional) | Status do container `cavfoxyink` |
| Crontab | `backup-db.sh` às 3h |
