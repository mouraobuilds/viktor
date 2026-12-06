# Viktor — Focus Lock (protótipo 0.1.0)

Protótipo inicial de extensão Chrome Manifest V3.

Para conhecer a estrutura e os fluxos técnicos implementados, consulte [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). As convenções de contribuição estão em [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Idiomas e catálogos

Os textos da interface ficam em `data/<locale>/ui.json`. Atualmente há `data/pt-BR/` e `data/en-US/`; a preferência escolhida no painel é salva em `chrome.storage.local` e aplicada às páginas abertas no mesmo perfil. Sem preferência válida, usa-se o idioma da UI do Chrome quando há catálogo correspondente e, por fim, inglês (`en-US`). O seletor é alimentado por um registro explícito em `shared/ui-catalog.js`: ao adicionar idioma, crie o catálogo e registre o locale com seu nome nativo. Os testes comparam automaticamente o registro e os diretórios, além das chaves e placeholders (`{nome}`). Os textos do manifest usam o mecanismo próprio do Chrome em `_locales/pt_BR/messages.json` e `_locales/en_US/messages.json`; o padrão do manifest é inglês (`en_US`). Os nomes com sublinhado são exigidos pelo Chrome e não substituem a convenção `pt-BR`/`en-US` em `data/`.

Para adicionar um idioma, crie a pasta `data/<locale>/` com `ui.json` contendo o mesmo schema, adicione a pasta Chrome correspondente em `_locales/<locale_com_sublinhado>/messages.json` e execute `npm test`. Os testes descobrem os diretórios de locale automaticamente e comparam chaves e placeholders; não precisam ser alterados para cada nova língua.

## Instalação para testes

1. Gere os pacotes com `npm run build` (o comando recria `dist/`).
2. Abra `chrome://extensions` no Google Chrome.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta `dist/viktor-<versão>/` gerada pelo build (por exemplo, `dist/viktor-1.0.0/`).
6. Abra um site HTTP/HTTPS e clique no ícone do Viktor na barra de extensões.

O build recria `dist/` e nomeia os artefatos usando a versão de `manifest.json`: gera a versão unpacked em `dist/viktor-<versão>/` e a versão packed em `dist/viktor-<versão>.zip` (por exemplo, `dist/viktor-1.0.0/` e `dist/viktor-1.0.0.zip`). Ambos contêm apenas o manifest, scripts, estilos, ícones, catálogos e traduções necessários à extensão; não incluem fontes de teste, documentação, ferramentas de desenvolvimento ou dependências. Use a pasta versionada em **Carregar sem compactação**. Execute `npm test` para rodar a suíte Node.js, `npm run lint` para verificar o código JavaScript e `npm run clean` para remover os artefatos gerados.

## O que já está implementado

- Cabeça flutuante do Viktor com estado branco/vermelho.
- Painel compacto ao lado do personagem.
- Modo indefinido e cronômetro (1 a 720 minutos).
- Desbloqueio manual com espera de 10 segundos.
- Persistência básica em `chrome.storage.local`.
- Alarme de término e tentativa de recuperação de abas fechadas ou sessões órfãs após inicialização do worker/navegador, com preservação do identificador e prazo da sessão.
- Proteção de melhor esforço para navegações same-tab: links simples e formulários que saem do documento são interceptados, preservando âncoras, submissões same-document, downloads, protocolos externos, novas abas e cliques modificados do navegador.
- Monitoramento complementar de navegação de documento via `webNavigation`; não é um mecanismo de cancelamento universal.

## Validar sessões

Com Node.js 18 ou superior, execute `npm test`. A suíte automatizada cobre políticas de navegação, modelo de sessão, desbloqueio, recuperação e conteúdo das versões unpacked e packed com mocks das APIs Chrome. Ela não substitui validação no navegador: siga [`tests/chrome-acceptance.md`](tests/chrome-acceptance.md) para testar reloads, worker/navegador, timers, desbloqueio, proteção e recuperação em Chrome; use a pasta `dist/viktor-<versão>/` como diretório da extensão carregada.

## Limitações conhecidas deste protótipo

- A proteção é de melhor esforço, não inviolável. O Chrome não permite a extensões comuns impedir absolutamente o fechamento de abas, encerramento do navegador ou desativação da extensão.
- A recuperação de aba pode não funcionar em todas as condições; fechar a aba original é detectado depois do fechamento.
- Proteção contra navegação não é universal: SPA/history, redirects, ações disparadas diretamente por scripts/páginas, páginas especiais (`chrome://`), páginas da Chrome Web Store e protocolos externos podem escapar à interceptação. `webNavigation` observa commits e pode reverter navegação, mas não garante cancelamento antes da saída.
- O comportamento real em categorias de site e os cenários de navegação precisam ser exercitados em Chrome; mocks não reproduzem o ciclo de navegação do navegador.
- A injeção automática em HTTP/HTTPS usa host permissions amplas (`http://*/*`, `https://*/*`). Revisar permissões opcionais ou escopo mais restrito antes da distribuição.
- Esta versão ainda não está pronta para publicação até completar e registrar a validação em Chrome descrita no checklist.

## Próximos passos técnicos

1. Executar e registrar os cenários de navegação em [`tests/chrome-acceptance.md`](tests/chrome-acceptance.md), incluindo SPA/history, formulários, links modificados, downloads e redirecionamentos.
2. Completar a validação de categorias de site e revisão de permissões; registrar limitações e resultados antes de considerar distribuição.
