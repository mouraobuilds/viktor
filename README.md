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

## Validar sessões

Com Node.js 18 ou superior, execute `node --test tests/*.test.js`. A suíte automatizada cobre o modelo de sessão, as regras de confirmação do desbloqueio e o service worker usando mocks das APIs Chrome. Ela não substitui validação no navegador: siga [`tests/chrome-acceptance.md`](tests/chrome-acceptance.md) para testar reloads, reinício do worker, timers, desbloqueio e os novos casos de arraste e acessibilidade no Chrome. Os casos manuais ainda devem ser executados e registrados antes de considerar os milestones concluídos.

## Limitações conhecidas deste protótipo
- A proteção é de melhor esforço, não inviolável. O Chrome não permite a extensões comuns impedir absolutamente o fechamento de abas, encerramento do navegador ou desativação da extensão.
- A recuperação de aba pode não funcionar em todas as condições; fechar a aba original é detectado depois do fechamento.
- Navegações SPA, redirecionamentos, páginas especiais (`chrome://`), páginas protegidas da Chrome Web Store, downloads e protocolos externos ainda exigem tratamento e testes específicos.
- Os testes automatizados usam mocks e não comprovam o ciclo de vida real do Chrome; executar e registrar o roteiro manual antes de considerar o milestone 3 concluído. Esta versão ainda não está pronta para publicação.
- O protótipo usa permissões amplas de host para testar em sites HTTP/HTTPS. Antes de publicar, revisar permissões e solicitar acesso de host de forma mais restrita quando possível.

## Próximos passos técnicos
1. Executar e registrar todos os casos M3 em [`tests/chrome-acceptance.md`](tests/chrome-acceptance.md), especialmente worker interrompido, timer expirado e unlock pendente.
2. Concluir testes de integração do ciclo de sessão e corrigir defeitos encontrados no Chrome real.
3. Em ciclo separado, completar arraste e acessibilidade visual (milestone 2), e validar recuperação idempotente (milestone 5).
4. Só então avaliar compatibilidade de navegação e permissões antes de qualquer distribuição.
