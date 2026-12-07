# MapMovePoc1 — Game Mechanics Lab

Laboratório web de mecânicas de videojogos. Cada nível é um teste pequeno e independente, selecionável no próprio jogo.

## Level 01 — Movement & Interaction

- Mapa isométrico de 3 × 3 quadrículas.
- Movimento de uma quadrícula por comando, com limites da grelha.
- Candeeiro alternável quando o personagem está numa quadrícula adjacente.
- Teclado: `WASD` ou setas para mover; `E` ou `Espaço` para interagir.
- Touch: D-pad e botão **Interagir**.
- Phaser 4.2.1 carregado por CDN; JavaScript ES modules, HTML e CSS, sem build.

O personagem usa o spritesheet fornecido (oito orientações, 32 × 32 px). As regras de movimento e interação são independentes da arte.

## Level 02 — Collisions

- Mapa isométrico de 5 × 5 quadrículas.
- Caixas ocupam quadrículas sólidas e bloqueiam o movimento.
- Limites da grelha também bloqueiam o personagem.
- O HUD mostra a posição atual para facilitar a verificação da mecânica.
- Teclado e D-pad mantêm os mesmos controlos do primeiro nível.
- A barra do jogo permite alternar entre níveis sem recarregar a página.

## Level 03 — Triggers & Switches

- Mapa isométrico de 5 × 5 quadrículas com uma placa de pressão, um interruptor e uma porta.
- A placa abre a porta apenas enquanto o personagem estiver sobre ela; o interruptor abre-a enquanto estiver ligado.
- A porta fica aberta enquanto o personagem ocupa a sua quadrícula e bloqueia a passagem quando fechada.
- Interação com o interruptor apenas a partir de uma quadrícula adjacente.
- A mecânica publica eventos de ativação/libertação da placa, alternância do interruptor e abertura/fecho da porta.

## Level 04 — Object Manipulation

- Mapa isométrico de 5 × 5 quadrículas com uma caixa móvel.
- Empurra a caixa ao caminhar contra ela; os limites da grelha impedem que seja empurrada para fora.
- Para puxar, fica adjacente e prime `E` ou **Interagir** para agarrar. Ao mover-te, a caixa acompanha-te; prime novamente para a largar.
- O estado agarrado e a posição atual da caixa são visíveis no HUD.

## Level 05 — Puzzle Logic

- Recolhe a chave na grelha inferior para destrancar a porta que atravessa a parede central.
- A chave é consumida ao abrir a porta, que permanece aberta.
- Alcança a saída na parte superior para concluir o puzzle; a saída fica selada até a porta ser aberta.
- O HUD e o EventBus indicam recolha da chave, abertura da porta e conclusão.

## Level 06 — Desafio Final

- Mapa isométrico ampliado de 7 × 7 quadrículas.
- Liga três lâmpadas adjacentes para abrir a primeira porta.
- Empurra ou agarra a caixa para libertar o caminho até à primeira chave.
- Atravessa a primeira porta e recolhe a segunda chave.
- A segunda porta exige as duas chaves e conduz à saída.
- O HUD indica lâmpadas acesas, portas, chaves e eventos.

## Level 07 — Cozinha Interativa

- Mapa isométrico de 7 × 7 quadrículas com frigorífico, fogão e comilão.
- Recolhe um bife cru junto ao frigorífico.
- Coloca o bife no fogão e aguarda 10 segundos.
- O fogão mostra um contador durante a preparação e a janela de recolha.
- Recolhe o bife cozinhado antes de 15 segundos; depois disso ele queima.
- Entrega o bife cozinhado junto ao comilão.
- O HUD mostra inventário, estado do fogão, entrega e eventos.

## Assets guardados

- `assets/characters/`: spritesheet PNG, metadados JSON e o ZIP original.
- `assets/audio/`: `tiny_sad_lonly_theme.ogg`, `desertbounce-trimmed.wav`, `DRAMA DRAMA DRAMA.ogg`, `leap.mid` e `Great Boss.ogg`.

Os ficheiros de áudio ficam guardados para níveis futuros e ainda não são carregados pelo Level 01.

## Executar localmente

Abre `index.html` num browser com ligação à internet para carregar Phaser da CDN. Se o browser bloquear ES modules em `file://`, inicia um servidor estático na raiz do repositório, por exemplo:

```sh
npx serve .
```

Não é necessário instalar dependências do projeto nem compilar.

## Testes

Com Node.js 20 ou superior:

```sh
npm test
```

Os testes usam o runner nativo `node:test` e cobrem movimento, limites, conversão isométrica, interação adjacente, colisões, eventos, triggers/portas, empurrar/puxar e regras de chaves/portas/saída.

## Publicar no GitHub Pages

1. Envia estes ficheiros para o branch `main`.
2. Em **Settings → Pages**, escolhe **Deploy from a branch**, branch `main` e pasta `/ (root)`.
3. Abre o URL publicado pelo GitHub Pages.

O projeto não requer workflow de build. A primeira visita requer acesso à CDN do Phaser.

## Estrutura

```text
index.html
styles.css
src/
  core/grid.js
  mechanics/movement.js
  mechanics/interaction.js
  mechanics/collision.js
  mechanics/triggers.js
  mechanics/object-manipulation.js
  mechanics/puzzle-logic.js
  levels/level-01.js
  levels/level-02.js
  levels/level-03.js
  levels/level-04.js
  levels/level-05.js
  levels/level-06.js
  core/event-bus.js
  scenes/lab-scene.js
  main.js
tests/
docs/
  TEST_STRATEGY.md
  VERDICTS.md
  test-results/level-01.md
  test-results/level-02.md
  test-results/level-03.md
  test-results/level-04.md
  test-results/level-05.md
```

Consultar [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) e [`docs/VERDICTS.md`](docs/VERDICTS.md) antes de alterar mecânicas já avaliadas.
