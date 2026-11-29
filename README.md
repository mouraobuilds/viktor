# Viktor — Focus Lock (protótipo 0.1.0)

Protótipo inicial de extensão Chrome Manifest V3.

## Instalação para testes
1. Extraia o ZIP.
2. Abra `chrome://extensions` no Google Chrome.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta `viktor_extension` extraída.
6. Abra um site HTTP/HTTPS e clique no ícone do Viktor na barra de extensões.

## O que já está implementado
- Cabeça flutuante do Viktor com estado branco/vermelho.
- Painel compacto ao lado do personagem.
- Modo indefinido e cronômetro (1 a 720 minutos).
- Desbloqueio manual com espera de 10 segundos.
- Persistência básica em `chrome.storage.local`.
- Alarme de término e tentativa de recuperação de abas fechadas.
- Bloqueio inicial de links same-tab, formulários externos e atalhos Alt+seta.
- Monitoramento complementar de navegação de documento.

## Validar o modelo de sessões

Com Node.js instalado, execute `node tests/session-model.test.js`. Os testes cobrem identidade estável de sessão, migração de registros legados indexados por aba, criação de timer e cálculo do atraso de desbloqueio. O ciclo completo da extensão ainda deve ser validado no Chrome, incluindo reinício do service worker e reinício do navegador.

## Limitações conhecidas deste protótipo
- A proteção é de melhor esforço, não inviolável. O Chrome não permite a extensões comuns impedir absolutamente o fechamento de abas, encerramento do navegador ou desativação da extensão.
- A recuperação de aba pode não funcionar em todas as condições; fechar a aba original é detectado depois do fechamento.
- Navegações SPA, redirecionamentos, páginas especiais (`chrome://`), páginas protegidas da Chrome Web Store, downloads e protocolos externos ainda exigem tratamento e testes específicos.
- Os testes automatizados do modelo não substituem testes de integração no Chrome; esta versão ainda é um scaffold funcional para validação, não uma versão pronta para publicação.
- O protótipo usa permissões amplas de host para testar em sites HTTP/HTTPS. Antes de publicar, revisar permissões e solicitar acesso de host de forma mais restrita quando possível.

## Próximos passos técnicos
1. Corrigir e testar o ciclo de vida do desbloqueio e do cronômetro em múltiplas abas.
2. Criar um gerenciador de sessões robusto com identidade independente do `tabId`.
3. Projetar e testar regras de navegação com `declarativeNetRequest` sem bloquear recursos legítimos.
4. Adicionar opções e acessibilidade ao painel.
5. Testar em uma matriz de sites e fluxos reais antes de qualquer distribuição.
