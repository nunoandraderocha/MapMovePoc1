import { gridToIsometric } from "../core/grid.js";
import { isBlocked } from "../mechanics/collision.js";
import { tryToggleAdjacent } from "../mechanics/interaction.js";
import { moveOnGrid } from "../mechanics/movement.js";
import { level01 } from "../levels/level-01.js";
import { level02 } from "../levels/level-02.js";

const VIEW = { width: 800, height: 530 };
const TILE = { width: 118, height: 62 };
const ORIGIN = { x: VIEW.width / 2, y: 112 };
const FACING_FRAME = { up: 3, right: 1, down: 7, left: 5 };

export class LabScene extends window.Phaser.Scene {
  constructor() {
    super("LabScene");
    this.keyboardBound = false;
    this.touchControlsBound = false;
    this.levelSelectionBound = false;
    this.keyboardHandler = (event) => {
      if (!this.scene.isActive()) return;

      const directions = {
        KeyW: "up",
        ArrowUp: "up",
        KeyD: "right",
        ArrowRight: "right",
        KeyS: "down",
        ArrowDown: "down",
        KeyA: "left",
        ArrowLeft: "left"
      };

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }

      const direction = directions[event.code];
      if (direction) {
        this.move(direction);
      } else if (event.code === "KeyE" || event.code === "Space") {
        this.interact();
      }
    };
  }

  init(data = {}) {
    this.level = data.levelId === level02.id ? level02 : level01;
    this.playerPosition = { ...this.level.playerStart };
    this.lampOn = false;
  }

  preload() {
    this.load.spritesheet(
      "penguin",
      "assets/characters/Aspeto_e_um_pinguim_simp-Idle.png",
      { frameWidth: 32, frameHeight: 32 }
    );
  }

  create() {
    this.drawBackdrop();
    this.drawBoard();
    if (this.level.lamp) this.createLamp();
    this.createPlayer();
    this.updateLevelUI();
    this.updateStatus();
    this.bindKeyboard();
    this.bindTouchControls();
    this.bindLevelSelection();
  }

  bindKeyboard() {
    if (this.keyboardBound) return;
    this.keyboardBound = true;
    window.addEventListener("keydown", this.keyboardHandler);
    this.events.once("destroy", () => {
      window.removeEventListener("keydown", this.keyboardHandler);
    });
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x405955, 0x405955, 0x293d3d, 0x293d3d, 1);
    graphics.fillRect(0, 0, VIEW.width, VIEW.height);

    graphics.fillStyle(0x243532, 0.22);
    graphics.fillEllipse(VIEW.width / 2, 346, 640, 92);

    graphics.fillStyle(0xd2c49a, 0.08);
    for (let index = 0; index < 34; index += 1) {
      const x = (index * 137 + 41) % VIEW.width;
      const y = (index * 83 + 23) % VIEW.height;
      graphics.fillRect(x, y, 2, 2);
    }
  }

  drawBoard() {
    for (let row = 0; row < this.level.height; row += 1) {
      for (let col = 0; col < this.level.width; col += 1) {
        const center = this.toScreen({ col, row });
        const tile = this.add.graphics();
        const shade = (row + col) % 2 === 0 ? 0x8caa83 : 0x80a078;

        tile.fillStyle(0x263933, 0.3);
        tile.fillPoints(this.diamond(center.x, center.y + 8, 1.04), true);
        tile.fillStyle(0x4d6e5e, 1);
        tile.fillPoints(this.diamond(center.x, center.y + 4), true);
        tile.fillStyle(shade, 1);
        tile.fillPoints(this.diamond(center.x, center.y), true);
        tile.lineStyle(2, 0xc3ca9c, 0.75);
        tile.strokePoints(this.diamond(center.x, center.y), true);

        tile.fillStyle(0xd3d0a6, 0.19);
        tile.fillPoints([
          { x: center.x, y: center.y - TILE.height / 2 + 9 },
          { x: center.x + TILE.width / 2 - 13, y: center.y },
          { x: center.x, y: center.y - 4 },
          { x: center.x - TILE.width / 2 + 13, y: center.y }
        ], true);

        if (isBlocked({ col, row }, this.level.obstacles || [])) {
          this.drawObstacle(center);
        }
      }
    }
  }

  drawObstacle(center) {
    const obstacle = this.add.graphics().setDepth(22);
    const x = center.x;
    const y = center.y - 7;

    obstacle.fillStyle(0x263933, 0.35);
    obstacle.fillEllipse(x, y + 26, 42, 13);
    obstacle.fillStyle(0x594638, 1);
    obstacle.fillPoints([
      { x: x - 19, y: y - 5 }, { x, y: y + 5 },
      { x, y: y + 26 }, { x: x - 19, y: y + 16 }
    ], true);
    obstacle.fillStyle(0x785a40, 1);
    obstacle.fillPoints([
      { x, y: y + 5 }, { x: x + 19, y: y - 5 },
      { x: x + 19, y: y + 16 }, { x, y: y + 26 }
    ], true);
    obstacle.fillStyle(0xa17a4f, 1);
    obstacle.fillPoints([
      { x: x - 19, y: y - 5 }, { x, y: y - 16 },
      { x: x + 19, y: y - 5 }, { x, y: y + 5 }
    ], true);
    obstacle.lineStyle(2, 0x3f3c32, 0.9);
    obstacle.strokePoints([
      { x: x - 19, y: y - 5 }, { x, y: y - 16 },
      { x: x + 19, y: y - 5 }, { x: x + 19, y: y + 16 },
      { x, y: y + 26 }, { x: x - 19, y: y + 16 }
    ], true);
    obstacle.lineStyle(2, 0xb28a5a, 0.9);
    obstacle.lineBetween(x - 10, y, x + 8, y + 9);
  }

  diamond(x, y, scale = 1) {
    return [
      { x, y: y - TILE.height / 2 * scale },
      { x: x + TILE.width / 2 * scale, y },
      { x, y: y + TILE.height / 2 * scale },
      { x: x - TILE.width / 2 * scale, y }
    ];
  }

  toScreen(position) {
    return gridToIsometric(position, ORIGIN, TILE.width, TILE.height);
  }

  createLamp() {
    const point = this.toScreen(this.level.lamp);
    this.lampGlow = this.add.graphics().setDepth(2);
    this.lampGlow.setPosition(point.x, point.y);
    this.drawLampGlow();

    this.lamp = this.add.graphics().setDepth(20);
    this.lamp.setPosition(point.x, point.y);
    this.drawLamp();
    this.updateStatus();
  }

  drawLampGlow() {
    this.lampGlow.clear();
    if (!this.lampOn) return;

    this.lampGlow.fillStyle(0xffc763, 0.1);
    this.lampGlow.fillCircle(0, -17, 82);
    this.lampGlow.fillStyle(0xffd77e, 0.16);
    this.lampGlow.fillCircle(0, -19, 57);
    this.lampGlow.fillStyle(0xffe6a3, 0.24);
    this.lampGlow.fillCircle(0, -21, 33);
  }

  drawLamp() {
    this.lamp.clear();
    this.lamp.fillStyle(0x26342e, 0.32);
    this.lamp.fillEllipse(2, 18, 30, 11);

    this.lamp.fillStyle(0x593f31, 1);
    this.lamp.fillRect(-3, -15, 6, 31);
    this.lamp.fillStyle(0x98724a, 1);
    this.lamp.fillRect(-2, -15, 2, 29);
    this.lamp.fillStyle(0x5d4535, 1);
    this.lamp.fillPoints([
      { x: -12, y: -16 }, { x: 12, y: -16 },
      { x: 9, y: -34 }, { x: -9, y: -34 }
    ], true);

    this.lamp.fillStyle(this.lampOn ? 0xffe29a : 0x59645b, 1);
    this.lamp.fillPoints([
      { x: -8, y: -20 }, { x: 8, y: -20 },
      { x: 6, y: -32 }, { x: -6, y: -32 }
    ], true);
    this.lamp.fillStyle(0x4d4034, 1);
    this.lamp.fillRect(-13, -36, 26, 4);
    this.lamp.fillRect(-9, -41, 18, 5);
    this.lamp.fillStyle(this.lampOn ? 0xffe3a1 : 0x798075, 1);
    this.lamp.fillRect(-2, -43, 4, 3);

    this.lamp.fillStyle(0xb29567, 1);
    this.lamp.fillPoints([
      { x: -8, y: 14 }, { x: 8, y: 14 },
      { x: 11, y: 19 }, { x: -11, y: 19 }
    ], true);
  }

  createPlayer() {
    this.game.canvas.tabIndex = 0;
    this.game.canvas.setAttribute("aria-label", "Mapa isométrico interativo");
    this.game.canvas.dataset.gridCol = String(this.playerPosition.col);
    this.game.canvas.dataset.gridRow = String(this.playerPosition.row);
    const point = this.toScreen(this.playerPosition);
    this.player = this.add.sprite(point.x, point.y - 8, "penguin", 0)
      .setDepth(30)
      .setDisplaySize(64, 64);
  }

  bindTouchControls() {
    if (this.touchControlsBound) return;
    this.touchControlsBound = true;

    document.querySelectorAll("[data-direction]").forEach((button) => {
      const handler = (event) => {
        event.preventDefault();
        this.move(button.dataset.direction);
      };
      button.addEventListener("pointerdown", handler);
    });

    const actionButton = document.querySelector("#action-button");
    const actionHandler = (event) => {
      event.preventDefault();
      this.interact();
    };
    actionButton.addEventListener("pointerdown", actionHandler);
  }

  bindLevelSelection() {
    if (this.levelSelectionBound) return;
    this.levelSelectionBound = true;

    document.querySelectorAll("[data-level]").forEach((button) => {
      const handler = () => {
        button.blur();
        this.game.canvas.focus();
        this.scene.restart({ levelId: button.dataset.level });
      };
      button.addEventListener("click", handler);
    });
  }

  updateLevelUI() {
    const isMovementLevel = this.level.id === level01.id;
    document.querySelector("#page-title").textContent = this.level.title;
    document.title = `MapMovePoc1 — ${this.level.title}`;
    document.querySelector("#level-intro").textContent = isMovementLevel
      ? "Explora a grelha e acende o candeeiro."
      : "Encontra caminho entre as caixas sem sair da grelha.";
    document.querySelector("#game-panel").setAttribute("aria-label", `Jogo ${this.level.title}`);
    document.querySelector("#level-name").textContent = isMovementLevel
      ? "MOVIMENTO · INTERAÇÃO"
      : "COLISÕES";
    document.querySelector("#action-button").hidden = !this.level.lamp;
    document.querySelector("#action-help").hidden = !this.level.lamp;

    document.querySelectorAll("[data-level]").forEach((button) => {
      const active = button.dataset.level === this.level.id;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  move(direction) {
    const destination = moveOnGrid(
      this.playerPosition,
      direction,
      this.level.width,
      this.level.height
    );
    if (!destination) {
      this.setStatus("O limite da grelha impede esse movimento.");
      return;
    }
    if (isBlocked(destination, this.level.obstacles || [])) {
      this.setStatus("Uma caixa bloqueia esse caminho.");
      return;
    }
    if (this.level.lamp
      && destination.col === this.level.lamp.col
      && destination.row === this.level.lamp.row) {
      this.setStatus("O candeeiro ocupa essa quadrícula; interage ao lado dele.");
      return;
    }

    this.playerPosition = destination;
    this.game.canvas.dataset.gridCol = String(destination.col);
    this.game.canvas.dataset.gridRow = String(destination.row);
    this.updateStatus();
    this.tweens.killTweensOf(this.player);
    this.player.setFrame(FACING_FRAME[direction]);
    const point = this.toScreen(destination);
    this.tweens.add({
      targets: this.player,
      x: point.x,
      y: point.y - 8,
      duration: 170,
      ease: "Sine.easeOut"
    });
  }

  interact() {
    if (!this.level.lamp) {
      this.setStatus("Este nível testa movimento e colisões.");
      return;
    }

    const result = tryToggleAdjacent(
      this.playerPosition,
      this.level.lamp,
      this.lampOn
    );
    if (!result.interacted) {
      this.setStatus("Aproxima-te do candeeiro para interagir.");
      return;
    }

    this.lampOn = result.isOn;
    this.drawLampGlow();
    this.drawLamp();
    this.updateStatus();
  }

  updateStatus() {
    if (!this.level.lamp) {
      const { col, row } = this.playerPosition;
      this.setStatus(`Posição ${col + 1}, ${row + 1} · caixas e limites bloqueiam.`);
      return;
    }

    const state = this.lampOn ? "aceso" : "apagado";
    this.setStatus(`Candeeiro ${state}. ${this.lampOn ? "A luz aquece o jardim." : "Aproxima-te e prime E para o acender."}`);
  }

  setStatus(message) {
    document.querySelector("#game-status").textContent = message;
  }
}
