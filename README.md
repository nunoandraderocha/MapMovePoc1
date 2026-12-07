# MapMovePoc1 — Game Mechanics Lab

Laboratório web de mecânicas de videojogos. Cada nível é um teste pequeno e independente; o primeiro explora movimento numa grelha, orientação e interação contextual.

## Level 01 — Movement & Interaction

- Mapa isométrico de 3 × 3 quadrículas.
- Movimento de uma quadrícula por comando, com limites da grelha.
- Candeeiro alternável quando o personagem está numa quadrícula adjacente.
- Teclado: `WASD` ou setas para mover; `E` ou `Espaço` para interagir.
- Touch: D-pad e botão **Interagir**.
- Phaser 4.2.1 carregado por CDN; JavaScript ES modules, HTML e CSS, sem build.

O personagem usa o spritesheet fornecido (oito orientações, 32 × 32 px). As regras de movimento e interação são independentes da arte.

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

Os testes usam o runner nativo `node:test` e cobrem movimento, limites, conversão para coordenadas isométricas e interação adjacente.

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
  levels/level-01.js
  scenes/lab-scene.js
  main.js
tests/
docs/
  TEST_STRATEGY.md
  VERDICTS.md
  test-results/level-01.md
```

Consultar [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) e [`docs/VERDICTS.md`](docs/VERDICTS.md) antes de alterar mecânicas já avaliadas.
