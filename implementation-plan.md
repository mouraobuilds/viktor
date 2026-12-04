# Plano de implementação: configurações e idioma do Viktor

## Estado

Planejamento aprovado para implementação. Este arquivo é distinto de `implementation_plan.md` (com underscore), que já existe e não deve ser substituído. A preferência escolhida é persistência em `chrome.storage.local`, neste perfil do Chrome, compartilhada pelas páginas da extensão.

## Contexto verificado

- A extensão usa Manifest V3, não tem framework nem dependências de runtime e injeta a interface em `content/floating.js`.
- `manifest.json` já declara a permissão `storage`; os catálogos de interface estão em `data/en-US/ui.json` e `data/pt-BR/ui.json`, disponibilizados por `web_accessible_resources` com o padrão `data/*/ui.json`.
- `shared/ui-catalog.js` atualmente seleciona o idioma da UI do Chrome e usa `en-US` como fallback. `tests/ui-catalog.test.js` já descobre pastas de catálogos durante os testes Node, mas isso não significa que a extensão possa enumerar essas pastas em runtime.
- Não foi encontrado um padrão ADR estabelecido no projeto. Este documento registra a decisão dentro do próprio plano, sem criar uma estrutura ADR concorrente.

## Decisão arquitetural: registro explícito de locales

**Escolha:** manter um registro explícito e pequeno de locales disponíveis no código compartilhado, com identificador de locale e nome de exibição nativo. O seletor deriva suas opções desse registro, nunca de opções duplicadas no HTML. Os diretórios `data/<locale>/ui.json` continuam sendo os catálogos; testes verificam que o registro e os recursos empacotados correspondem.

**Razão:** os content scripts podem buscar um caminho de recurso conhecido via `chrome.runtime.getURL()` e `fetch()`, mas as APIs consultadas não fornecem uma enumeração genérica dos arquivos empacotados da extensão. O padrão `data/*/ui.json` de `web_accessible_resources` permite que o recurso correspondente seja acessível, não constitui uma API para listar todos os matches. Portanto, tentar descobrir pastas dinamicamente em runtime seria uma suposição não sustentada pelas interfaces do Chrome e exigiria outra fonte de dados ou um mecanismo de build que o projeto não possui.

Um registro explícito ainda satisfaz extensibilidade: adicionar idioma exige adicionar catálogo e entrada no registro, sem reescrever a UI; os testes automatizados descobrem os diretórios e detectam entradas ausentes/extras ou catálogos inválidos. O nome nativo fica no registro para que cada opção tenha rótulo compreensível mesmo quando a interface está em outro idioma.

**Alternativa descartada:** enumerar `data/` em runtime. Essa capacidade não é exposta pelo padrão de acesso a recursos usado pelo projeto; glob em `web_accessible_resources` é uma regra de exposição, não listagem.

## Decisões de comportamento

1. A engrenagem fica no canto superior direito do cabeçalho do painel. Abre/fecha uma área de configurações acessível; nessa primeira entrega, a configuração é apenas o idioma.
2. A preferência é uma chave versionável e dedicada em `chrome.storage.local`. Como `manifest.json` já declara `storage`, não é necessária nova permissão.
3. Ordem de resolução: preferência salva válida e disponível; se ausente/inválida, idioma da UI do Chrome se houver catálogo correspondente; por fim `en-US`. Um valor salvo que deixou de ser suportado não deve impedir a inicialização.
4. A seleção atualiza o catálogo e todos os textos visíveis/acessíveis do painel sem recarregar a página nem alterar sessão, temporizador, posição ou estado de abertura.
5. Usar `chrome.storage.onChanged` para atualizar instâncias já abertas em outras páginas do perfil, filtrando a área `local` e a chave da preferência. A atualização não deve escrever novamente no storage e criar ciclos.
6. `chrome.storage.local` não sincroniza entre dispositivos; essa é a escolha explícita do usuário. A API `storage` está disponível a content scripts e dispara `onChanged`; a permissão já existe.
7. Definir `default_locale: "en_US"` e conferir o catálogo correspondente `_locales/en_US/messages.json`. Isso afeta metadados Chrome, não substitui a resolução de locale dos catálogos da UI.

## Arquivos previstos

- `manifest.json`: definir `default_locale` como `en_US`.
- `shared/ui-catalog.js`: registro explícito de locales, validação, resolução da preferência/fallback e suporte para carregar catálogo selecionado.
- `content/floating.js`: controle da engrenagem, área de configurações, seletor, aplicação de novo catálogo e listener de alterações de storage; preservar estado funcional da sessão.
- `content/floating.css`: posição do controle, estilo da área de configurações e foco/estados acessíveis, sem comprometer o painel responsivo.
- `data/en-US/ui.json` e `data/pt-BR/ui.json`: chaves equivalentes para configurações e idioma, traduzidas e com placeholders idênticos.
- `tests/ui-catalog.test.js`: validar default locale, registro contra diretórios e recursos, paridade de chaves/placeholders e comportamento de resolução.
- `tests/chrome-acceptance.md`: documentar verificação visual e funcional em Chrome real.
- `README.md`: atualizar a descrição da seleção manual e persistência local, mantendo instruções para acrescentar idiomas.

## Sequência proposta de commits

Cada etapa é um commit independente, pequeno e testável; só criar commits mediante solicitação explícita durante execução.

1. `test(i18n): define English as the default Chrome locale` — atualizar a expectativa de teste para `en_US` e verificar a mensagem Chrome associada.
2. `feat(i18n): set English as the manifest default locale` — mudar `default_locale`; verificar que `_locales/en_US/messages.json` contém os campos referenciados.
3. `test(i18n): verify the explicit UI locale registry` — adicionar testes do contrato do registro (idiomas, nomes, diretórios, JSON e integridade de catálogo).
4. `feat(i18n): register available UI locales` — implementar o registro compartilhado e a validação dos locales suportados, sem enumeração de arquivos em runtime.
5. `test(i18n): cover local preference resolution and fallbacks` — testar preferência válida, ausência, valor inválido/obsoleto, locale Chrome não suportado e fallback final.
6. `feat(i18n): resolve catalog from stored locale preference` — implementar resolução/carregamento com `chrome.storage.local`, preservando inicialização controlada em falhas.
7. `feat(ui): add accessible settings control` — inserir botão de engrenagem e área de configurações no cabeçalho, com nomes acessíveis traduzidos.
8. `feat(ui): add locale selector from shared registry` — renderizar opções do registro explícito e adicionar strings de suporte nos dois catálogos.
9. `feat(i18n): apply selected locale across open pages` — persistir seleção, atualizar instância imediatamente e reagir a `storage.onChanged` nas demais páginas sem recarregar ou afetar sessão.
10. `test(i18n): cover language settings and catalog parity` — completar regressões de troca, sincronização local entre contextos e paridade de catálogos; executar suíte completa.
11. `docs(i18n): document locale settings acceptance` — atualizar README e roteiro Chrome acceptance com comportamento, fallback, persistência local e procedimento para adicionar locale.

Se a estrutura encontrada durante implementação tornar duas etapas inseparáveis, combinar apenas commits que continuem revisáveis e preservem cobertura antes/depois da mudança; registrar a sequência final no resumo.

## Validação e critérios de aceite

### Automatizada

- Executar `node --test tests/*.test.js` após cada etapa de teste/implementação e ao final.
- Rodar `node --check` nos arquivos JavaScript modificados.
- Verificar JSON válido, locale padrão com mensagens Chrome correspondentes, registro contra diretórios `data/`, catálogo existente para cada entrada, igualdade de chaves e placeholders.
- Testar preferência salva, seleção dinâmica, fallback, valores obsoletos e alteração de storage, com mocks compatíveis com os testes Node existentes.
- Confirmar por inspeção do diff que nenhuma alteração preexistente no working tree foi removida ou incluída inadvertidamente.

### Manual em Chrome

- Abrir painel, verificar engrenagem no topo direito, foco de teclado, rótulos acessíveis e abertura/fechamento da área.
- Trocar inglês/português e confirmar atualização imediata de todos os textos, incluindo status/avisos/atributos acessíveis aplicáveis.
- Confirmar persistência após reload e entre duas páginas abertas no mesmo perfil; mudança na segunda página não requer reload.
- Com sessão ativa, alternar idioma e confirmar que sessão, cronômetro, posição, visibilidade e estado do painel permanecem intactos.
- Testar preferência inválida/locale removido e confirmar inicialização por fallback, sem UI travada.
- Registrar resultados em `tests/chrome-acceptance.md`; testes Node não substituem validação de interação real.

## Limites e riscos

- Esta entrega não introduz sincronização de preferências entre dispositivos; `storage.local` é intencional.
- A localização do manifest depende do mecanismo próprio do Chrome e de `_locales`; a escolha manual afeta o catálogo UI, não altera metadados Chrome dinamicamente.
- Conteúdo dos catálogos continuará acessível conforme a regra já existente `data/*/ui.json`; adicionar um locale ao registro não deve ampliar permissões de host.
- Falhas ao ler/escrever a preferência devem ter tratamento explícito: se leitura falhar, abrir com fallback; se gravação falhar, informar erro localizado ou manter a preferência apenas na instância atual sem afirmar que foi salva.
