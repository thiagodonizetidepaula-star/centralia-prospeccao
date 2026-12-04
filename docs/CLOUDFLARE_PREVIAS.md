# Cloudflare Pages — implantação segura

Configurações > Hospedagem automática. Crie um token API com Pages: Edit limitado à conta, informe o Account ID e o token no formulário HTTPS, nunca no chat. O token é criptografado no servidor. O botão de teste cria um projeto técnico isolado, publica duas opções fictícias, confirma as URLs e apaga o próprio projeto, conferindo a ausência pela API. A publicação automática somente pode ser ativada se o teste passar. Nenhuma alteração de DNS, plano ou domínio.

Projetos anteriores não são migrados. Novos links: pp-nome-sufixo.pages.dev, com modelos /1/, /2/. O seletor registra eventos com token específico e origem verificada. A recusa no seletor ou no CRM pode retirar a prévia do ar, preservando o histórico. Projetos com identidade divergente, Git ou domínio personalizado, e propostas fechadas, não são removidos. Falhas ficam em Configurações para nova tentativa manual. Limites preventivos: 90 projetos, 200 tentativas/mês. Um projeto por proposta. Ativação reversível pelo controle de hospedagem, sem exclusão de projetos ativos.

Testes locais: npm install; npm test; node --check server.js. Teste real exige conexão com o Cloudflare. Nunca use dados de cliente no teste técnico.
