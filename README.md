# Portal Prospect PRO · Central IA

Servidor Node (sem build) que entrega:

- **Painel** de prospecção em `/` (login por senha).
- **Busca no Google Places (API New)** com a chave no servidor (`GOOGLE_PLACES_API_KEY`).
- **Auditoria** de sites pelo PageSpeed Insights.
- **Prévias por subdomínio**: `nome-da-empresa.PREVIEW_DOMAIN` (ou `/p/nome-da-empresa/`).
- Contagem de visualizações e do modelo escolhido pelo cliente.

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `GOOGLE_PLACES_API_KEY` | Chave do Google Places (a mesma do app antigo) |
| `APP_PASSWORD` | Senha do painel |
| `APP_SECRET` | Segredo para assinar o login |
| `PREVIEW_DOMAIN` | Ex.: `portalcentralia.com` (prévias em `*.portalcentralia.com`) |
| `DATABASE_URL` | Postgres. Sem ele, os dados ficam em arquivo temporário |

Iniciar: `npm install && npm start`.
