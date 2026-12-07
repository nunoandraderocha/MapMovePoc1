import { gameEvents } from "../core/event-bus.js";
import { gridToIsometric } from "../core/grid.js";
import { isBlocked } from "../mechanics/collision.js";
import { tryToggleAdjacent } from "../mechanics/interaction.js";
import { moveOnGrid } from "../mechanics/movement.js";
import { tryMoveMovableObject } from "../mechanics/object-manipulation.js";
import { isOnCell, shouldDoorBeOpen } from "../mechanics/triggers.js";
import { level01 } from "../levels/level-01.js";
import { level02 } from "../levels/level-02.js";
import { level03 } from "../levels/level-03.js";
import { level04 } from "../levels/level-04.js";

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

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }

      const direction = this.keyboardDirections[event.code];
      if (direction) {
        this.move(direction);
      } else if (event.code === "KeyE" || event.code === "Space") {
        this.interact();
      }
    };
    this.keyboardDirections = {
      KeyW: "up",
      ArrowUp: "up",
      KeyD: "right",
      ArrowRight: "right",
      KeyS: "down",
      ArrowDown: "down",
      KeyA: "left",
      ArrowLeft: "left"
    };
  }

  init(data = {}) {
    this.level = data.levelId === level02.id
      ? level02
      : data.levelId === level03.id
        ? level03
        : data.levelId === level04.id
          ? level04
          : level01;
    this.playerPosition = { ...this.level.playerStart };
    this.objectPosition = this.level.movableObject
      ? { ...this.level.movableObject }
      : null;
    this.objectHeld = false;
    this.lampOn = false;
    this.switchOn = false;
    this.plateActive = false;
    this.doorOpen = false;
    this.eventLog = [];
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
    if (this.level.pressurePlate) this.createTriggerObjects();
    if (this.level.movableObject) this.createMovableObject();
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
    this.drawCrate(obstacle, center);
  }

  drawCrate(graphic, center, held = false) {
    graphic.clear();
    const x = center.x;
    const y = center.y - 7;

    graphic.fillStyle(0x263933, 0.35);
    graphic.fillEllipse(x, y + 26, 42, 13);
    graphic.fillStyle(held ? 0x59402f : 0x594638, 1);
    graphic.fillPoints([
      { x: x - 19, y: y - 5 }, { x, y: y + 5 },
      { x, y: y + 26 }, { x: x - 19, y: y + 16 }
    ], true);
    graphic.fillStyle(held ? 0x91663d : 0x785a40, 1);
    graphic.fillPoints([
      { x, y: y + 5 }, { x: x + 19, y: y - 5 },
      { x: x + 19, y: y + 16 }, { x, y: y + 26 }
    ], true);
    graphic.fillStyle(held ? 0xc49b5b : 0xa17a4f, 1);
    graphic.fillPoints([
      { x: x - 19, y: y - 5 }, { x, y: y - 16 },
      { x: x + 19, y: y - 5 }, { x, y: y + 5 }
    ], true);
    graphic.lineStyle(2, held ? 0xffdb8a : 0x3f3c32, 0.9);
    graphic.strokePoints([
      { x: x - 19, y: y - 5 }, { x, y: y - 16 },
      { x: x + 19, y: y - 5 }, { x: x + 19, y: y + 16 },
      { x, y: y + 26 }, { x: x - 19, y: y + 16 }
    ], true);
    graphic.lineStyle(2, 0xb28a5a, 0.9);
    graphic.lineBetween(x - 10, y, x + 8, y + 9);
  }

  createMovableObject() {
    this.movableObjectGraphic = this.add.graphics().setDepth(22);
    this.drawMovableObject();
  }

  drawMovableObject() {
    this.drawCrate(
      this.movableObjectGraphic,
      this.toScreen(this.objectPosition),
      this.objectHeld
    );
  }

  createTriggerObjects() {
    this.pressurePlateGraphic = this.add.graphics().setDepth(18);
    this.switchGraphic = this.add.graphics().setDepth(21);
    this.doorGraphic = this.add.graphics().setDepth(24);
    this.refreshTriggerStates();
  }

  drawPressurePlate() {
    const center = this.toScreen(this.level.pressurePlate);
    this.pressurePlateGraphic.clear();
    this.pressurePlateGraphic.fillStyle(this.plateActive ? 0x5d4931 : 0x39463d, 1);
    this.pressurePlateGraphic.fillPoints(this.diamond(center.x, center.y + 2, 0.48), true);
    this.pressurePlateGraphic.fillStyle(this.plateActive ? 0xe7b766 : 0x697766, 1);
    this.pressurePlateGraphic.fillPoints(this.diamond(center.x, center.y - 1, 0.35), true);
    this.pressurePlateGraphic.lineStyle(2, this.plateActive ? 0xffe0a0 : 0x9ca48b, 0.9);
    this.pressurePlateGraphic.strokePoints(this.diamond(center.x, center.y - 1, 0.35), true);
  }

  drawSwitch() {
    const center = this.toScreen(this.level.switch);
    this.switchGraphic.clear();
    this.switchGraphic.fillStyle(0x263933, 0.35);
    this.switchGraphic.fillEllipse(center.x, center.y + 14, 28, 10);
    this.switchGraphic.fillStyle(0x76513a, 1);
    this.switchGraphic.fillRect(center.x - 12, center.y + 6, 24, 8);
    this.switchGraphic.fillStyle(0xb1885a, 1);
    this.switchGraphic.fillRect(center.x - 2, center.y - 13, 4, 21);
    this.switchGraphic.lineStyle(4, this.switchOn ? 0x8dbd83 : 0xc28b58, 1);
    this.switchGraphic.lineBetween(
      center.x,
      center.y - 11,
      center.x + (this.switchOn ? 9 : -8),
      center.y - (this.switchOn ? 25 : 21)
    );
    this.switchGraphic.fillStyle(this.switchOn ? 0xc8e89c : 0xffd18a, 1);
    this.switchGraphic.fillCircle(
      center.x + (this.switchOn ? 9 : -8),
      center.y - (this.switchOn ? 25 : 21),
      5
    );
  }

  drawDoor() {
    const center = this.toScreen(this.level.door);
    this.doorGraphic.clear();
    this.doorGraphic.fillStyle(0x263933, 0.35);
    this.doorGraphic.fillEllipse(center.x, center.y + 17, 47, 13);
    this.doorGraphic.fillStyle(0x563e32, 1);
    this.doorGraphic.fillRect(center.x - 20, center.y - 29, 7, 48);
    this.doorGraphic.fillRect(center.x + 13, center.y - 29, 7, 48);
    this.doorGraphic.fillRect(center.x - 20, center.y - 32, 40, 7);

    if (this.doorOpen) {
      this.doorGraphic.fillStyle(0x9bc384, 0.9);
      this.doorGraphic.fillPoints(this.diamond(center.x, center.y + 2, 0.3), true);
      return;
    }

    this.doorGraphic.fillStyle(0x79553b, 1);
    this.doorGraphic.fillRect(center.x - 12, center.y - 25, 24, 42);
    this.doorGraphic.lineStyle(2, 0xb48a5c, 1);
    this.doorGraphic.strokeRect(center.x - 12, center.y - 25, 24, 42);
    this.doorGraphic.fillStyle(0xe4ba73, 1);
    this.doorGraphic.fillCircle(center.x + 7, center.y - 3, 2);
  }

  recordMechanicEvent(eventName, label, detail) {
    gameEvents.emit(eventName, { levelId: this.level.id, ...detail });
    this.eventLog.unshift(label);
    this.eventLog = this.eventLog.slice(0, 2);
  }

  refreshTriggerStates() {
    const plateActive = isOnCell(this.playerPosition, this.level.pressurePlate);
    const doorOpen = shouldDoorBeOpen(
      this.playerPosition,
      this.level.pressurePlate,
      this.switchOn,
      this.level.door
    );

    if (plateActive !== this.plateActive) {
      this.plateActive = plateActive;
      this.recordMechanicEvent(
        plateActive ? "pressure-plate:activated" : "pressure-plate:released",
        plateActive ? "placa ativada" : "placa libertada",
        { position: this.level.pressurePlate }
      );
    }
    if (doorOpen !== this.doorOpen) {
      this.doorOpen = doorOpen;
      this.recordMechanicEvent(
        doorOpen ? "door:opened" : "door:closed",
        doorOpen ? "porta abriu" : "porta fechou",
        { position: this.level.door }
      );
    }

    this.drawPressurePlate();
    this.drawSwitch();
    this.drawDoor();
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
    const isCollisionLevel = this.level.id === level02.id;
    const isTriggerLevel = this.level.id === level03.id;
    const hasAction = Boolean(this.level.lamp || this.level.switch || this.level.movableObject);
    document.querySelector("#page-title").textContent = this.level.title;
    document.title = `MapMovePoc1 — ${this.level.title}`;
    document.querySelector("#level-intro").textContent = isMovementLevel
      ? "Explora a grelha e acende o candeeiro."
      : isCollisionLevel
        ? "Encontra caminho entre as caixas sem sair da grelha."
        : isTriggerLevel
          ? "Pisa na placa ou alterna o interruptor junto à porta."
          : "Empurra a caixa ou agarra-a para a puxar.";
    document.querySelector("#game-panel").setAttribute("aria-label", `Jogo ${this.level.title}`);
    document.querySelector("#level-name").textContent = isMovementLevel
      ? "MOVIMENTO · INTERAÇÃO"
      : isCollisionLevel
        ? "COLISÕES"
        : isTriggerLevel
          ? "TRIGGERS · SWITCHES"
          : "OBJECT MANIPULATION";
    document.querySelector("#action-button").hidden = !hasAction;
    document.querySelector("#action-help").hidden = !hasAction;

    document.querySelectorAll("[data-level]").forEach((button) => {
      const active = button.dataset.level === this.level.id;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  move(direction) {
    if (this.level.movableObject) {
      this.moveManipulableObject(direction);
      return;
    }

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
    if (this.level.door
      && isOnCell(destination, this.level.door)
      && !this.doorOpen) {
      this.setStatus("Porta fechada. Ativa a placa ou o interruptor.");
      return;
    }
    if (this.level.switch && isOnCell(destination, this.level.switch)) {
      this.setStatus("O interruptor ocupa essa quadrícula; interage ao lado dele.");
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
    if (this.level.pressurePlate) this.refreshTriggerStates();
    this.updateStatus();
    this.animatePlayer(direction, destination);
  }

  moveManipulableObject(direction) {
    const result = tryMoveMovableObject({
      playerPosition: this.playerPosition,
      objectPosition: this.objectPosition,
      direction,
      width: this.level.width,
      height: this.level.height,
      obstacles: this.level.obstacles || [],
      objectHeld: this.objectHeld
    });

    if (result.blockedBy) {
      const messages = {
        "player-boundary": "O limite da grelha impede esse movimento.",
        "player-obstacle": "Uma caixa bloqueia esse caminho.",
        "object-boundary": "A caixa não pode sair dos limites da grelha.",
        "object-obstacle": "A caixa não pode atravessar um obstáculo."
      };
      this.setStatus(messages[result.blockedBy]);
      return;
    }

    this.playerPosition = result.playerPosition;
    this.objectPosition = result.objectPosition;
    this.game.canvas.dataset.gridCol = String(this.playerPosition.col);
    this.game.canvas.dataset.gridRow = String(this.playerPosition.row);
    if (result.objectMoved) {
      this.recordMechanicEvent(
        "object:moved",
        "caixa movida",
        { position: this.objectPosition }
      );
      this.drawMovableObject();
    }
    this.updateStatus();
    this.animatePlayer(direction, this.playerPosition);
  }

  animatePlayer(direction, destination) {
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
    if (this.level.movableObject) {
      const result = tryToggleAdjacent(
        this.playerPosition,
        this.objectPosition,
        this.objectHeld
      );
      if (!result.interacted) {
        this.setStatus("Aproxima-te da caixa para a agarrar.");
        return;
      }

      this.objectHeld = result.isOn;
      this.recordMechanicEvent(
        this.objectHeld ? "object:grabbed" : "object:released",
        this.objectHeld ? "caixa agarrada" : "caixa largada",
        { position: this.objectPosition }
      );
      this.drawMovableObject();
      this.updateStatus();
      return;
    }

    if (this.level.switch) {
      const result = tryToggleAdjacent(
        this.playerPosition,
        this.level.switch,
        this.switchOn
      );
      if (!result.interacted) {
        this.setStatus("Aproxima-te do interruptor para o usar.");
        return;
      }

      this.switchOn = result.isOn;
      this.recordMechanicEvent(
        "switch:toggled",
        this.switchOn ? "interruptor ligado" : "interruptor desligado",
        { position: this.level.switch, isOn: this.switchOn }
      );
      this.refreshTriggerStates();
      this.updateStatus();
      return;
    }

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
    if (this.level.movableObject) {
      const { col, row } = this.objectPosition;
      const events = this.eventLog.length > 0
        ? ` · Evento: ${this.eventLog[0]}`
        : "";
      this.setStatus(
        `Caixa ${col + 1}, ${row + 1} · ${this.objectHeld ? "AGARRADA" : "SOLTA"}${events}`
      );
      return;
    }

    if (this.level.pressurePlate) {
      const events = this.eventLog.length > 0
        ? ` · Eventos: ${this.eventLog.join(", ")}`
        : "";
      this.setStatus(
        `Placa ${this.plateActive ? "ATIVA" : "LIVRE"} · Interruptor ${this.switchOn ? "ON" : "OFF"} · Porta ${this.doorOpen ? "ABERTA" : "FECHADA"}${events}`
      );
      return;
    }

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
