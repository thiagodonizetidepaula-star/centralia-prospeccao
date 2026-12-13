# Prospecta Leilões: servidor de imóveis Caixa

Baixa sozinho a lista oficial de imóveis da Caixa, mostra só os que aceitam financiamento (ou todos) e puxa as fotos e as formas de pagamento da página de cada imóvel.

## Publicar no Render (plano gratuito)

1. Crie um repositório no GitHub (ex.: `prospecta-leiloes`) e envie estes arquivos.
2. No Render, escolha **New > Blueprint** e selecione o repositório. O `render.yaml` já cria o serviço no plano **free**.
3. Para varrer outros estados, mude a variável `UFS` (ex.: `SP,RJ,MG`).

## Variáveis

| Variável | Padrão | Para que serve |
|---|---|---|
| `UFS` | `SP` | Estados que serão baixados da Caixa |
| `REFRESH_HOURS` | `12` | De quantas em quantas horas a lista é atualizada |

## Rodar no computador

```
node server.js
```

Depois abra http://localhost:3000. Precisa de Node 18 ou mais novo, sem instalar mais nada.

## O que ele faz

- `/api/imoveis`: filtra por cidade, financiamento, desconto, preço, tipo, quartos, modalidade e texto.
- `/api/detalhe/:id`: fotos, formas de pagamento (financiamento e FGTS) e descrição da página do imóvel na Caixa.
- `/img?u=`: repassa as fotos da Caixa (aceita só endereços de fotos da Caixa).
- `/api/exportar.csv`: exporta a busca atual para planilha.

O servidor consulta o site da Caixa devagar, no máximo 2 pedidos ao mesmo tempo, para não ser bloqueado.
