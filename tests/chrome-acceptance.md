# Roteiro de aceitação Chrome — sessão (M3)

Este roteiro valida comportamento real do Chrome que os testes Node com mocks não reproduzem. Registre data, versão do Chrome, sistema operacional e resultado de cada caso antes de considerar o milestone 3 concluído.

## Preparação

1. Execute `node --test tests/*.test.js` e confirme que todos os testes passam.
2. Abra `chrome://extensions`, ative **Modo do desenvolvedor** e use **Carregar sem compactação** para selecionar a raiz desta extensão.
3. Abra uma página HTTPS comum (por exemplo, um artigo público). Fixe Viktor na barra para facilitar o acesso.
4. Em `chrome://extensions`, abra os detalhes da extensão e deixe disponível o link **Inspecionar visualizações: service worker**.
5. Para testar estado persistido, use DevTools do service worker: `Application` → `Storage` → `Extension Storage` (ou inspecione `chrome.storage.local` pelo console do worker). Não edite os dados durante o caso, a menos que o passo peça explicitamente.

## Casos M3

| ID | Procedimento | Resultado esperado | Resultado observado |
| --- | --- | --- | --- |
| M3-01 | Clique no ícone do Viktor; abra o painel e inicie modo indefinido. Feche e reabra o painel. | Ícone/painel continuam em estado bloqueado e o painel não termina nem pausa a sessão. | **Aprovado (relato do usuário)** |
| M3-02 | Inicie uma sessão timer de 1 minuto e inspecione `viktorSessions`. | Há um único registro indexado por `sessionId`, `mode: timer`, `tabId` correto e `endsAt` absoluto; existe alarme correspondente. | **Aprovado (relato do usuário)** |
| M3-03 | Inicie modo indefinido numa segunda aba e alterne entre ambas. | Existem duas sessões independentes; a troca de abas não altera `endsAt` nem desbloqueia nenhuma. | **Aprovado (relato do usuário)** |
| M3-04 | Com uma sessão ativa, solicite desbloqueio, tente confirmar imediatamente e feche o painel. Reabra e solicite novamente. | Confirmação antes de dez segundos é rejeitada; fechar painel cancela o pedido persistido; nova solicitação inicia uma espera nova. | **Aprovado (relato do usuário)** |
| M3-05 | Solicite desbloqueio, feche/reabra o painel após alguns segundos e confirme o estado armazenado. | A interface mostra apenas o tempo restante calculado do timestamp do worker; não reinicia indevidamente a espera. | **Aprovado (relato do usuário)** |
| M3-06 | Solicite desbloqueio e, antes do término, em `chrome://extensions`, use **Parar** no service worker. Reabra o painel e espere o prazo restante. | O worker volta a iniciar, recupera `unlockRequestedAt` do storage e a confirmação não fica disponível antes do prazo original. | **Aprovado (relato do usuário)** |
| M3-07 | Inicie uma sessão timer. Pare e reative o service worker antes de `endsAt`. | A sessão continua ativa com o mesmo `sessionId` e horário final; o alarme é reconstruído se necessário. | **Aprovado (relato do usuário)** |
| M3-08 | Aguarde o timer terminar com a aba ativa e ociosa; repita parando o worker até depois de `endsAt` e então provoque um evento/abra o painel. | A expiração finaliza a sessão usando `endsAt`, mesmo se o alarme atrasar ou o worker reiniciar. | **Aprovado (relato do usuário)** |
| M3-09 | Recarregue a página enquanto há uma sessão ativa e depois enquanto há unlock pendente. | A UI é reconstruída da sessão persistida; o timer e a espera não voltam ao início. | **Aprovado (relato do usuário)** |
| M3-10 | Teste URL `chrome://extensions` e uma página HTTP/HTTPS comum. | Página comum permite usar a extensão; a página restrita não causa erro não tratado nem mensagem enganosa de proteção. | **Aprovado (relato do usuário)** |

## Registro da execução reportada

- Testes automatizados: 13 aprovados, 0 falhos (saída Node fornecida pelo usuário).
- Casos manuais: M3-01 a M3-10 reportados como aprovados.
- Evidência registrada a partir do relato do usuário; não foram fornecidos data, versão do Chrome, sistema operacional, capturas de tela ou logs do navegador.

## Evidência e limites

- Anote console errors do service worker e da página em cada caso.
- Marque casos não executados como **Não executado**, nunca como aprovados.
- Estes testes não provam proteção universal contra navegação/fechamento nem completam o milestone 5 de recuperação idempotente.
- Alarmes podem atrasar. O critério é o estado derivado dos timestamps persistidos, não precisão de disparo no segundo exato.
