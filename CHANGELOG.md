# Histórico de versões

## 1.4.7 — Retorno ao menu principal estabilizado
- Todos os comandos de retorno ao menu (seletor de capítulos, pausa e telas de encerramento) reiniciam a página no mesmo endereço para limpar cenas Phaser suspensas e evitar canvas preto.
- A seleção de capítulos continua usando a navegação entre cenas e não foi alterada.
- Atualizados os identificadores de cache para CSS e JavaScript.


## 1.4.6 — Navegação final simplificada
- O menu de pausa agora oferece somente “Continuar jogando” e “Menu principal”.
- O atalho 2 na pausa também retorna ao menu principal; ESC continua retomando a fase.
- Navegação refeita pelo SceneManager: encerra cenas ativas, pausadas ou adormecidas antes de iniciar o destino, evitando transições a partir de uma fase pausada.
- O seletor de capítulos mantém o botão “Voltar ao menu”, agora usando o mesmo controlador centralizado.

## 1.4.5 — Navegação coordenada e caminhada de costas
- Centralizado o controle de transições em uma única função com bloqueio de rota liberado pelo evento `START` da cena de destino.
- Reforçadas as rotas a partir de cena pausada, seleção de capítulos, menu e transições entre capítulos; todas usam `ScenePlugin.start()`.
- Incluída caminhada de costas de Sol com o capuz removido após a revelação da terceira fase; nas fases 1 e 2, o sprite traseiro mantém o capuz.
- As transições do prólogo para a primeira fase e entre as fases 1, 2 e 3 também passam pelo mesmo controlador.

## 1.4.3 — Pausa corrigida e polimento da Floresta dos Sussurros
- Ao sair da pausa para capítulos ou menu, a fase pausada agora inicia o destino depois que a camada PauseScene é encerrada.
- Adicionadas sombras de contato e pequenos ajustes de linha de base para apoiar Sol, Vênus e Bob no chão sem remover a sensação de fragmentos luminosos.
- Vênus identifica a madeira caída com uma fala; o objeto recebe brilho pulsante e indicação “E · AFASTAR”.
- A pilha de folhas é destacada; ao preparar o abrigo, uma cobertura contínua protege o restante da trilha e reduz a chuva sob ela.
- O presente agora abre uma cartinha ilustrada com docinhos e uma mensagem de apoio.

## 1.4.1 — Navegação estável e Bob em pixel art
- Centralizada a navegação no SceneManager; retorno ao menu, seleção de capítulos e ações da pausa agora encerram as cenas antigas antes de abrir o destino.
- Corrigido o caminho de retorno do seletor e os atalhos de pausa para evitar transições concorrentes.
- Integrado o atlas 4×2 de Bob com animações de alerta, caminhada, corrida, sentado, latido, mordida, carinho e sono.
- Bob passa a aparecer com seus sprites próprios no menu, no resgate, na batalha final e no encerramento.

## Versões anteriores

## 1.3.0 — Navegação corrigida e acabamento de interface
- Corrigido o clique fantasma ao abrir a tela de capítulos: a seleção agora usa áreas interativas nativas do Phaser, sem listener DOM `click` que capturava o mesmo clique após a troca de cena.
- Os seis cartões de capítulo e o botão de retorno têm hit areas dedicadas, maiores e compatíveis com mouse, trackpad e toque.
- Adicionada proteção curta contra cliques herdados durante a transição de cenas.
- ESC retorna da seleção de capítulos ao menu, fecha janelas de informação e abre/fecha a pausa durante o jogo.
- O painel de pausa agora tem botões nativos clicáveis para continuar, selecionar capítulo e voltar ao menu.
- O botão permanente de texto `MENU` foi removido do gameplay em computadores; em dispositivos touch há apenas um pequeno ícone no canto superior direito.
- Ajustada a tipografia externa e mantido o layout responsivo.

## 1.2.3 — Navegação reforçada
- Versão anterior; os listeners globais de clique foram substituídos nesta edição para corrigir a transição entre cenas.

## 1.2 — Edição visual e multiplataforma
- Cenários em pixel art dedicados e ambientação mais acolhedora.
- Interface com painéis em madeira/latão e textos maiores.
- Estrutura responsiva para desktop e celulares em paisagem.
- Manifesto e ícones para instalação na tela inicial.

## 1.4.0
- Navegação de capítulos e pausa refeita com botões HTML nativos para evitar travamento de hit-testing no Phaser.
- ESC, atalhos 1–6 e botões de voltar/seleção passam por rotas explícitas.
- Cenário de menu mais detalhado, sprites definitivos de Sol e Vênus integrados ao gameplay e Bob redesenhado.
- Trilha instrumental lo-fi/piano original sintetizada para este jogo, com botão e atalho M.


## 1.4.2 — Correção de rotas de cena
- Corrigida a identificação da cena de origem usando `sys.settings.key`.
- Corrigida a transição a partir de `PauseScene`: a fase suspensa é parada antes de iniciar capítulos/menu.
- Removida a trava global por temporizador e adotada trava por cena, liberada no evento `SHUTDOWN`.
- Cartões de capítulos passam a navegar pelo `scene key` explícito.


## 1.4.8 — 17/12/2026
- Corrigido o botão **Tentar novamente** da tela de derrota.
- A ação agora usa botão HTML nativo, compatível com mouse, trackpad e toque.
- O reinício fecha a camada de derrota e reinicia a cena atual.
- ESC não abre o menu de pausa enquanto a tela de derrota estiver aberta.


## 1.4.9 — recuperação sem reiniciar a fase
- Removido o botão/tela de **Tentar novamente**.
- Quando a energia acaba na primeira fase, Sol recupera três pontos de vida automaticamente, no mesmo local.
- A mensagem narrativa permanece: “O fragmento precisa recuperar o fôlego. Tente novamente, com calma.”
- A recuperação mantém inimigos, objetivos, lembranças e progresso da fase; projéteis antigos são descartados e Sol recebe alguns segundos de invulnerabilidade.
- Nas fases de combate do espaço e do núcleo, Sol também recupera as vidas no mesmo ponto, sem ser teleportado para o início.


## 1.5.0 — recuperação automática confiável
- Removida a expressão “Tente novamente” da mensagem para evitar que pareça um botão.
- Recuperação de vida automática no mesmo local, sem reiniciar fase nem progresso.
- Temporizador de recuperação migrado para `window.setTimeout`, independente do Phaser Clock.
- Recuperação cancelada e limpa de forma segura se a cena for encerrada durante a mensagem.
- Avisos nos chefes atualizados para não sugerir uma ação de retry.
