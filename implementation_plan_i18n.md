# Implementation Plan: Catálogo JSON de textos da aplicação

## Overview

Centralizar em JSON todo o conteúdo textual apresentado ao usuário, começando por `pt-BR`, mantendo regras, estados e constantes técnicas no código.

A extensão atual é Manifest V3, sem framework ou dependências de runtime, com interface injetada por `content/floating.js` e mensagens/estado de ciclo de vida em `background/service-worker.js`. A proposta cria um catálogo da aplicação em `data/pt-BR/ui.json`, carregado localmente pela extensão. Para campos do `manifest.json` que o Chrome localiza por seu mecanismo próprio, será usada a estrutura mínima `_locales/pt_BR/messages.json`, sem duplicar nela os textos gerais da interface.

Este plano é aditivo: não substitui nem reescreve `implementation_plan.md`. Não inclui implementação nesta etapa. A implementação futura deve remover strings visíveis hardcoded dos contextos da aplicação, preservando no código identificadores técnicos, lógica, CSS, chaves de mensagens internas e valores de configuração.

## Scope and Acceptance Criteria

- Todo texto apresentado ao usuário pela interface e pelo service worker deve vir de um catálogo JSON local, não de literais de conteúdo nos arquivos JavaScript.
- A estrutura principal é `data/<locale>/ui.json`; neste escopo somente `data/pt-BR/ui.json` será criado.
- Metadados do manifest suportados pelo mecanismo de internacionalização do Chrome ficam em `_locales/pt_BR/messages.json`, com `default_locale: "pt_BR"`.
- A interface deve continuar disponível offline, sem chamadas de rede e sem introduzir dependências.
- Textos dinâmicos devem usar substituições nomeadas e não concatenar partes de frases de forma que impeça tradução futura.
- Falha ou chave ausente no catálogo não deve causar erro não tratado nem impedir a extensão de carregar; adotar fallback local seguro e registrar o problema durante desenvolvimento/testes. O fallback não pode reintroduzir conteúdo funcional hardcoded espalhado pelos módulos.
- Regras técnicas (por exemplo, `UNLOCK_DELAY_MS`, estados de sessão, tipos `VIKTOR_*`, nomes de classes/seletores e limites numéricos) permanecem no código.
- A validação automatizada comprova JSON válido, chaves completas e recursos existentes; a inspeção final da interface deve ocorrer em Chrome real.

## Architecture Decisions

1. **Catálogo da aplicação:** um arquivo `data/pt-BR/ui.json`, organizado por áreas (`common`, `panel`, `notices`, `errors`, `accessibility`, `background`), com nomes de chave estáveis e sem duplicar as regras técnicas.
2. **Locale do Chrome:** `_locales/pt_BR/messages.json` contém somente strings do manifest, como nome, descrição e título padrão da action. O código usa a convenção solicitada `pt-BR` para o diretório de conteúdo da aplicação; `pt_BR` é usado apenas onde o Chrome exige.
3. **Carregamento no content script:** carregar o JSON empacotado por `fetch(chrome.runtime.getURL(...))` ou mecanismo equivalente compatível com MV3; iniciar/renderizar a UI somente após resolução do catálogo, mantendo o script idempotente e apresentando erro de forma controlada se o recurso não puder ser carregado.
4. **Carregamento no service worker:** usar `fetch(chrome.runtime.getURL(...))` para ler o catálogo quando necessário; evitar estado global mutável que dependa da vida útil do worker, podendo armazenar apenas uma Promise/cache em memória descartável, com nova leitura válida após reinicialização.
5. **Acesso ao recurso:** incluir `data/pt-BR/ui.json` em `web_accessible_resources` com correspondência restrita aos esquemas HTTP/HTTPS já atendidos pelos content scripts, após confirmar a política adequada do Chrome. Não publicar outros arquivos desnecessariamente.
6. **HTML e segurança:** preservar templates estruturais e SVG estático, mas preencher texto por `textContent`, atributos por `setAttribute` e valores de formulário de forma segura. Não interpolar valores do JSON em `innerHTML`.
7. **Mensagens com variáveis:** definir entradas com placeholders nomeados para duração, segundos e outros valores dinâmicos; validar substituições e manter formatação numérica conforme `pt-BR` quando relevante.
8. **Sem dependências novas:** usar APIs nativas do Chrome/JavaScript e os testes `node:test` já existentes.

## Types and Data Schema

O projeto não usa TypeScript; portanto, não serão adicionados interfaces/classes de tipagem. O formato JSON será especificado e validado por testes:

```json
{
  "common": {
    "close": "Fechar",
    "loading": "Carregando…"
  },
  "panel": {
    "title": "Viktor",
    "readyStatus": "Pronto para proteger seu foco.",
    "lockedStatus": "Protegendo sua atenção.",
    "timerLabel": "Cronômetro"
  },
  "notices": {
    "unlockWait": "Aguarde {seconds} segundos para confirmar."
  },
  "errors": {},
  "accessibility": {},
  "background": {}
}
```

O exemplo é ilustrativo, não uma lista completa. A estrutura final deve cobrir todas as mensagens de usuário encontradas no inventário antes da migração. Regras para valores de catálogo:

- valores são strings UTF-8;
- chaves são únicas, estáveis, em notação `camelCase` por domínio;
- placeholders usam `{nome}` e cada uso é validado;
- strings técnicas, nomes de estado, IDs DOM, comandos de runtime e URLs não pertencem ao catálogo;
- `_locales/pt_BR/messages.json` segue o schema de mensagens do Chrome (`message`, `description` opcional e `placeholders` quando necessário).

## Files

### Novos

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\data\pt-BR\ui.json` — catálogo completo da interface, mensagens, erros, acessibilidade e comunicações visíveis ao usuário.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\_locales\pt_BR\messages.json` — metadados que o Chrome exige localizar no manifest.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\ui-catalog.test.js` — valida JSON, schema, cobertura de chaves referenciadas, placeholders e ausência de chaves sem valor.

### Existentes a modificar

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\manifest.json` — adicionar `default_locale`, usar `__MSG_...__` nos campos localizáveis e declarar acesso restrito ao catálogo para as páginas de conteúdo suportadas.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.js` — introduzir leitura/uso do catálogo; substituir todos os textos de UI, status, avisos, erros, acessibilidade e textos do template; manter DOM seguro e lidar com carregamento antes da inicialização interativa.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\background\service-worker.js` — trocar mensagens de erro, título da action e notificações visíveis por entradas do catálogo; mensagens de protocolo internas permanecem literais técnicas.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\service-worker.test.js` — adaptar mocks de Chrome para recursos necessários ao carregamento do catálogo e assegurar que falhas de leitura não interrompam reconciliação/sessões.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\chrome-acceptance.md` — adicionar casos de idioma, texto acessível, catálogo ausente/inválido e inicialização de UI.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\README.md` — documentar estrutura de `data/<locale>/`, localização especial do manifest e procedimento futuro para adicionar idiomas.

### Fora de escopo

- Não migrar regras, identificadores internos, mensagens de protocolo ou constantes técnicas para JSON.
- Não criar catálogos `en-US` ou outros idiomas nesta entrega.
- Não adicionar dependências, downloads de idioma, configuração remota ou seleção de idioma na interface.
- Não alterar a identidade visual, o modelo de sessão ou o comportamento de proteção, exceto quando necessário para carregar textos sem regressões.
- Não substituir `implementation_plan.md`.

## Functions

Não há classes no projeto. Funções previstas para implementação futura:

- `loadUiCatalog()` — nova função (módulo compartilhado ou helper próximo à UI; decidir após confirmar restrições de importScripts e content script), carrega `data/pt-BR/ui.json`, valida a forma básica e retorna objeto imutável/cacheável.
- `getMessage(key, substitutions?)` — nova função utilitária; obtém chave por caminho, aplica placeholders nomeados e falha de forma controlada em chave ausente ou variável faltante.
- `initializeFloatingUi(catalog)` — nova função ou refatoração do bloco de inicialização em `content/floating.js`; constrói os elementos com textos do catálogo e só então registra listeners/renderiza estado inicial.
- `readUiCatalog()` — helper no service worker ou módulo compartilhado; lê o catálogo empacotado sem depender da persistência de estado global entre ciclos do worker.
- `setCatalogText(element, key, substitutions?)` (opcional) — só criar se reduzir repetição substancial; definir explicitamente uso com `textContent` e atributos acessíveis.

Funções existentes a adaptar:

- `showNotice(text)` em `content/floating.js`: passar chave e substituições, ou manter recepção de string somente quando a string vier do catálogo; evitar strings de conteúdo fornecidas pelos módulos chamadores.
- `render()`, `updateClock()`, `resetUnlockUi()`, `showUnlockWait()` e handlers de início/desbloqueio em `content/floating.js`: buscar rótulos e avisos no catálogo, incluindo todos os caminhos de sucesso/erro.
- `sendToTab()`, `reconcileSessions()` e os listeners de `runtime.onMessage`, `alarms.onAlarm`, `webNavigation.onCommitted` em `background/service-worker.js`: substituir somente cópias de texto visíveis; conservar os códigos/objetos de protocolo.

## Classes

Nenhuma classe nova ou existente está planejada. O catálogo será um objeto JSON simples e utilitários funcionais em JavaScript, de acordo com os padrões atuais.

## Dependencies

- Nenhum pacote novo.
- Nenhuma atualização de versão.
- Requer apenas APIs locais compatíveis com Manifest V3 e o runtime Chrome suportado pelo projeto.
- Confirmar durante implementação que a forma de acesso ao recurso JSON funciona em content scripts sob a política de recursos acessíveis do Chrome e no service worker MV3.

## Testing

### Automatizados

- Criar `tests/ui-catalog.test.js` com `node:test` para:
  - parsing válido e schema esperado do `data/pt-BR/ui.json`;
  - unicidade/cobertura de chaves usadas pelo código;
  - substituições completas e rejeição de placeholder inexistente;
  - validação do `_locales/pt_BR/messages.json` e chaves usadas pelo manifest;
  - verificação estática direcionada que impeça textos de interface literais novos nos arquivos abrangidos, sem sinalizar mensagens internas, logs técnicos, URLs, seletores ou constantes.
- Atualizar os mocks do service worker para simular leitura do catálogo e testar sucesso, falha/JSON inválido e recuperação sem bloquear o tratamento de sessão.
- Criar ou estender teste de inicialização da UI em VM/DOM mock somente se puder validar comportamento útil sem duplicar o browser; não alegar que substitui Chrome.
- Executar `node --test tests/*.test.js` e `node --check` nos JavaScripts modificados.
- Validar JSON parseável, `manifest.json`, referências do manifest e arquivos declarados como web-accessible; rodar `git diff --check`.

### Chrome real

- Instalar extensão unpacked em perfil de teste e confirmar que metadados do manifest aparecem em pt-BR.
- Abrir página HTTP e HTTPS suportada; conferir inicialização, todos os estados do painel, temporizador, solicitações/erros, mensagens de saída, rótulos acessíveis e ausência de textos vazios/chaves literais.
- Exercitar o service worker após encerramento/reinicialização para confirmar catálogo disponível após suspensão do worker.
- Simular indisponibilidade/erro do catálogo somente em ambiente de teste e verificar falha controlada, sem travar a extensão.
- Registrar versão do Chrome, sistema, data, console do worker e console da página.

## Risks and Mitigations

| Risco                                                           | Impacto                                                     | Mitigação                                                                                                                          |
| --------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| O catálogo não está pronto quando a UI é injetada               | Texto vazio ou UI parcialmente ativa                        | Inicialização assíncrona explícita, estado de carregamento controlado e teste de ordenação; não executar ações antes da resolução. |
| `web_accessible_resources` expõe o JSON a páginas               | Exposição do texto do produto, sem dados secretos esperados | Publicar apenas o arquivo necessário, limitado a HTTP/HTTPS; não incluir configuração ou dados privados no catálogo.               |
| Chaves ausentes ou placeholders divergentes                     | Mensagens quebradas em casos de erro                        | Testes de cobertura e validação de placeholders no CI/local.                                                                       |
| HTML atual mistura texto e markup via `innerHTML`               | Risco de injeção ou migração frágil                         | Manter markup estático e inserir conteúdo de JSON exclusivamente via `textContent`/atributos.                                      |
| Chrome exige `_locales/pt_BR` em vez de `pt-BR`                 | Manifest pode falhar ou locale não resolver                 | Manter exceção mínima documentada e teste de validação de manifest/locales.                                                        |
| Leitura de catálogo no service worker é repetida após suspensão | Latência ou falha de leitura                                | Arquivo é pequeno e empacotado; cache apenas otimiza dentro de um ciclo, com recuperação após restart e fallback controlado.       |
| Scanner de hardcoded acusa literais técnicos                    | Falsos positivos e manutenção difícil                       | Fazer análise estática restrita a elementos/text APIs e padrões conhecidos, com allowlist comentada pequena e justificada.         |

## Implementation Order

1. **Inventariar strings e definir catálogo:** enumerar cada texto atualmente renderizado por `content/floating.js` e mensagens visíveis emitidas por `background/service-worker.js`; classificar conteúdo versus constantes/protocolo; aprovar chaves e placeholders completos.
2. **Criar JSONs e validação estrutural:** adicionar `data/pt-BR/ui.json`, `_locales/pt_BR/messages.json` e testes de schema/placeholder antes de migrar consumidores.
3. **Implementar carregamento reutilizável:** testar a leitura em contexto content script e service worker; definir fallback e tratamento assíncrono; validar compatibilidade com manifest e recurso acessível.
4. **Migrar UI em uma fatia:** substituir conteúdo no template, rótulos, acessibilidade, avisos, cronômetro e erros; inserir dados usando APIs DOM seguras; validar testes focados e verificar que o estado funcional não muda.
5. **Migrar mensagens de background e manifest:** usar o catálogo para mensagens dinâmicas do worker e `_locales` para metadados Chrome; atualizar mocks e testar restart do worker.
6. **Adicionar proteção de regressão:** scanner/testes de cobertura de chaves, validação de referências no manifest e casos de catálogo inválido/ausente.
7. **Documentar convenção:** registrar estrutura e procedimento de adicionar `data/en-US/` no futuro, sem criar esse idioma agora.
8. **Verificação completa e Chrome:** executar a suíte, verificações de sintaxe/JSON/manifest/diff, inspeção do diff e roteiro manual pt-BR; só então marcar migração concluída.

## Checkpoints

- **Catálogo:** os JSONs parseiam e testes detectam chaves ou placeholders inválidos.
- **UI:** todos os textos visíveis/acessíveis do content script vêm do catálogo e a interface permanece funcional.
- **Background/manifest:** mensagens do worker e metadados Chrome estão localizados corretamente; testes de sessão continuam verdes.
- **Conclusão:** nenhum texto de conteúdo permanece hardcoded nos escopos definidos; suíte inteira passa; extensão é verificada em Chrome real.

## Open Questions

- Nenhuma questão bloqueante permanece. O usuário confirmou o escopo de catálogo para textos e mensagens, mantendo valores técnicos no código, e aceitou `_locales/pt_BR/messages.json` como exceção exigida pelo Chrome.
