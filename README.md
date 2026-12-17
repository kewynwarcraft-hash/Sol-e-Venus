# Sol & Vênus — O Fragmento de Luz

**Versão 1.4.7 · Retorno ao menu principal reiniciado com segurança**

Uma aventura narrativa em pixel art sobre presença, confiança, cuidado e autoconhecimento.

## Publicar no GitHub Pages

1. Crie ou abra o repositório `sol-e-venus` no GitHub.
2. Extraia este ZIP e envie todo o conteúdo extraído diretamente para a raiz do repositório; `index.html` deve ficar na raiz.
3. Faça o commit.
4. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/(root)` e salve.
5. Aguarde o endereço publicado pelo GitHub.

## Testar localmente

Na pasta extraída (onde está `index.html`), execute:

```bash
python -m http.server 8000
```

Abra `http://localhost:8000`.

## Controles

- **WASD / setas:** movimentar.
- **J / Espaço:** atacar ou executar ação indicada.
- **E:** interagir.
- **ESC:** no jogo, abre/fecha a pausa; na seleção de capítulos, retorna ao menu; no menu, fecha controles/créditos.
- **Backspace:** retorna da seleção de capítulos.
- **Capítulos:** clique/toque nos cartões ou use 1–6.
- **Pausa:** Continuar jogando ou Menu principal. A seleção de capítulos fica somente no menu principal.
- **Celular/tablet:** jogue na horizontal; o ícone de menu no canto superior direito abre a pausa.

## Personagens e animações

Sol, Vênus e Bob usam spritesheets em `assets/characters/`. Sol agora troca para quadros de costas ao caminhar para cima; nas duas primeiras fases, mantém o capuz, e depois da revelação usa os quadros traseiros com o capuz removido.

## Navegação entre cenas

Os botões de menu, seleção de capítulos e pausa usam uma rota única baseada no `SceneManager`: cenas ativas, pausadas ou adormecidas são encerradas antes de o destino ser iniciado pela fila de operações do Phaser. O painel de pausa é HTML sobre a própria fase pausada, evitando uma cena de pausa separada e evitando deixar a fase antiga suspensa por baixo do menu.

## Observações técnicas

- Projeto estático; não precisa de servidor próprio.
- Phaser 3.90 é carregado pelo jsDelivr CDN, portanto o jogo precisa de internet ao iniciar.
- O manifesto e ícones PWA estão incluídos; o jogo ainda não possui backend nem sincronização de progresso entre dispositivos.
- Não abra `index.html` diretamente pelo gerenciador de arquivos; use um servidor HTTP local ou GitHub Pages.


## Retorno ao menu (1.4.7)

Os comandos de retorno ao menu principal reiniciam a página no mesmo endereço. Isso limpa cenas Phaser que possam ter ficado pausadas após a navegação e faz o jogo iniciar novamente no menu. A seleção de capítulos continua abrindo capítulos diretamente.


## Versão 1.4.8 — correção de tentar novamente

A tela de derrota agora usa um botão HTML nativo para aceitar cliques e toques com mais confiabilidade. Ao selecionar **Tentar novamente**, a camada de derrota é fechada e a fase atual é reiniciada pelo Phaser. A tecla ESC não abre a pausa por cima da tela de derrota.


## Versão 1.4.9 — recuperação automática
Quando Sol perde toda a energia, não aparece mais uma opção de reiniciar a fase. A mensagem “O fragmento precisa recuperar o fôlego. Tente novamente, com calma.” aparece por alguns instantes; em seguida, Sol recupera a vida no mesmo local. Inimigos, objetivos e progresso permanecem. Nos confrontos das fases 4 e 5, as vidas também são restauradas sem teleportar Sol para o início; projéteis antigos são limpos e há um curto período de invulnerabilidade.


## Versão 1.5.0 — recuperação automática sem botão

- A expressão “Tente novamente” foi removida da mensagem para não parecer uma opção clicável.
- Ao chegar a zero de vida, Sol recupera automaticamente 3 pontos no mesmo lugar, sem reiniciar fase ou progresso.
- A mensagem é apenas visual e desaparece por temporizador nativo do navegador, sem depender do relógio ou de animações do Phaser.
- Nos confrontos de chefe, o aviso também não apresenta opção de retry.
