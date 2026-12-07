import { gridToIsometric } from "../core/grid.js";
import { tryToggleAdjacent } from "../mechanics/interaction.js";
import { moveOnGrid } from "../mechanics/movement.js";
import { isLampCell, level01 } from "../levels/level-01.js";

const VIEW = { width: 800, height: 530 };
const TILE = { width: 118, height: 62 };
const ORIGIN = { x: VIEW.width / 2, y: 112 };
const FACING_FRAME = { up: 3, right: 1, down: 7, left: 5 };

export class LabScene extends window.Phaser.Scene {
  constructor() {
    super("LabScene");
    this.playerPosition = { ...level01.playerStart };
    this.lampOn = false;
    this.isMoving = false;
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
    this.createLamp();
    this.createPlayer();
    this.bindKeyboard();
    this.bindTouchControls();
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x405955, 0x405955, 0x293d3d, 0x293d3d, 1);
    graphics.fillRect(0, 0, VIEW.width, VIEW.height);

    graphics.fillStyle(0x243532, 0.22);
    graphics.fillEllipse(VIEW.width / 2, 346, 510, 82);

    graphics.fillStyle(0xd2c49a, 0.08);
    for (let index = 0; index < 34; index += 1) {
      const x = (index * 137 + 41) % VIEW.width;
      const y = (index * 83 + 23) % VIEW.height;
      graphics.fillRect(x, y, 2, 2);
    }
  }

  drawBoard() {
    for (let row = 0; row < level01.height; row += 1) {
      for (let col = 0; col < level01.width; col += 1) {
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
      }
    }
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
    const point = this.toScreen(level01.lamp);
    this.lampGlow = this.add.graphics().setDepth(2);
    this.lampGlow.setPosition(point.x, point.y);
    this.drawLampGlow();

    this.lamp = this.add.graphics().setDepth(20);
    this.lamp.setPosition(point.x, point.y);
    this.drawLamp();
    this.updateLampStatus();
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
    const point = this.toScreen(this.playerPosition);
    this.player = this.add.sprite(point.x, point.y - 8, "penguin", 0)
      .setDepth(30)
      .setDisplaySize(64, 64);
  }

  bindKeyboard() {
    const keyboard = this.input.keyboard;
    keyboard.on("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
    });

    keyboard.on("keydown-W", () => this.move("up"));
    keyboard.on("keydown-UP", () => this.move("up"));
    keyboard.on("keydown-D", () => this.move("right"));
    keyboard.on("keydown-RIGHT", () => this.move("right"));
    keyboard.on("keydown-S", () => this.move("down"));
    keyboard.on("keydown-DOWN", () => this.move("down"));
    keyboard.on("keydown-A", () => this.move("left"));
    keyboard.on("keydown-LEFT", () => this.move("left"));
    keyboard.on("keydown-E", () => this.interact());
    keyboard.on("keydown-SPACE", () => this.interact());
  }

  bindTouchControls() {
    document.querySelectorAll("[data-direction]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.move(button.dataset.direction);
      });
    });

    document.querySelector("#action-button").addEventListener("pointerdown", (event) => {
      event.preventDefault();
      this.interact();
    });
  }

  move(direction) {
    if (this.isMoving) return;

    const destination = moveOnGrid(
      this.playerPosition,
      direction,
      level01.width,
      level01.height
    );
    if (!destination) {
      this.setStatus("O limite da grelha impede esse movimento.");
      return;
    }
    if (isLampCell(destination)) {
      this.setStatus("O candeeiro ocupa essa quadrícula; interage ao lado dele.");
      return;
    }

    this.playerPosition = destination;
    this.isMoving = true;
    this.player.setFrame(FACING_FRAME[direction]);
    const point = this.toScreen(destination);
    this.tweens.add({
      targets: this.player,
      x: point.x,
      y: point.y - 8,
      duration: 170,
      ease: "Sine.easeOut",
      onComplete: () => {
        this.isMoving = false;
        this.updateLampStatus();
      }
    });
  }

  interact() {
    const result = tryToggleAdjacent(
      this.playerPosition,
      level01.lamp,
      this.lampOn
    );
    if (!result.interacted) {
      this.setStatus("Aproxima-te do candeeiro para interagir.");
      return;
    }

    this.lampOn = result.isOn;
    this.drawLampGlow();
    this.drawLamp();
    this.updateLampStatus();
  }

  updateLampStatus() {
    const state = this.lampOn ? "aceso" : "apagado";
    this.setStatus(`Candeeiro ${state}. ${this.lampOn ? "A luz aquece o jardim." : "Aproxima-te e prime E para o acender."}`);
  }

  setStatus(message) {
    document.querySelector("#game-status").textContent = message;
  }
}
