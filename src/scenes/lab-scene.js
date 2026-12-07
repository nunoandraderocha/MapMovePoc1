import { gameEvents } from "../core/event-bus.js";
import { gridToIsometric } from "../core/grid.js";
import { isBlocked } from "../mechanics/collision.js";
import { tryToggleAdjacent } from "../mechanics/interaction.js";
import { moveOnGrid } from "../mechanics/movement.js";
import { tryMoveMovableObject } from "../mechanics/object-manipulation.js";
import {
  areAllLampsOn,
  canUnlockFinalDoor,
  isPuzzleComplete,
  tryCollectKey,
  tryUnlockDoor
} from "../mechanics/puzzle-logic.js";
import { isOnCell, shouldDoorBeOpen } from "../mechanics/triggers.js";
import { areAdjacent } from "../mechanics/interaction.js";
import {
  deliverCookedSteak,
  getBurnSecondsRemaining,
  getCookingPhase,
  getCookingSecondsRemaining,
  pickUpCookedSteak,
  placeOnStove,
  takeRawSteak
} from "../mechanics/cooking.js";
import { level01 } from "../levels/level-01.js";
import { level02 } from "../levels/level-02.js";
import { level03 } from "../levels/level-03.js";
import { level04 } from "../levels/level-04.js";
import { level05 } from "../levels/level-05.js";
import { level06 } from "../levels/level-06.js";
import { level07 } from "../levels/level-07.js";

const VIEW = { width: 800, height: 530 };
const TILE = { width: 118, height: 62 };
const ORIGIN = { x: VIEW.width / 2, y: 112 };
const FACING_FRAME = { up: 3, right: 1, down: 7, left: 5 };
const LEVEL_BY_ID = new Map(
  [level01, level02, level03, level04, level05, level06, level07].map((level) => [level.id, level])
);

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
    this.level = LEVEL_BY_ID.get(data.levelId) || level01;
    this.playerPosition = { ...this.level.playerStart };
    this.objectPosition = this.level.movableObject
      ? { ...this.level.movableObject }
      : null;
    this.objectHeld = false;
    this.lampOn = false;
    this.switchOn = false;
    this.plateActive = false;
    this.doorOpen = false;
    this.hasKey = false;
    this.doorUnlocked = false;
    this.puzzleComplete = false;
    this.challengeLampStates = this.level.lamps
      ? this.level.lamps.map(() => false)
      : [];
    this.hasKey1 = false;
    this.hasKey2 = false;
    this.door1Unlocked = false;
    this.door2Unlocked = false;
    this.inventory = null;
    this.stoveState = "idle";
    this.cookingStartedAt = null;
    this.delivered = false;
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
    if (this.level.lamps) this.createChallengeObjects();
    if (this.level.fridge) this.createCookingObjects();
    if (this.level.pressurePlate) this.createTriggerObjects();
    if (this.level.movableObject) this.createMovableObject();
    if (this.level.key) this.createPuzzleObjects();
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

  createPuzzleObjects() {
    this.keyGraphic = this.add.graphics().setDepth(25);
    this.puzzleDoorGraphic = this.add.graphics().setDepth(24);
    this.exitGraphic = this.add.graphics().setDepth(12);
    this.drawPuzzleKey();
    this.drawPuzzleDoor();
    this.drawPuzzleExit();
  }

  drawPuzzleKey() {
    this.keyGraphic.clear();
    if (this.hasKey) return;

    const center = this.toScreen(this.level.key);
    const x = center.x;
    const y = center.y - 16;
    this.keyGraphic.lineStyle(4, 0x493a2d, 1);
    this.keyGraphic.lineBetween(x - 9, y, x + 12, y);
    this.keyGraphic.lineBetween(x + 7, y, x + 7, y + 7);
    this.keyGraphic.lineBetween(x + 12, y, x + 12, y + 5);
    this.keyGraphic.fillStyle(0xf0c66f, 1);
    this.keyGraphic.fillCircle(x - 11, y, 7);
    this.keyGraphic.fillStyle(0x405955, 1);
    this.keyGraphic.fillCircle(x - 11, y, 3);
    this.keyGraphic.lineStyle(4, 0xf0c66f, 1);
    this.keyGraphic.lineBetween(x - 5, y, x + 12, y);
    this.keyGraphic.lineBetween(x + 7, y, x + 7, y + 7);
    this.keyGraphic.lineBetween(x + 12, y, x + 12, y + 5);
  }

  drawPuzzleDoor() {
    const center = this.toScreen(this.level.door);
    const x = center.x;
    const y = center.y;
    this.puzzleDoorGraphic.clear();
    this.puzzleDoorGraphic.fillStyle(0x263933, 0.35);
    this.puzzleDoorGraphic.fillEllipse(x, y + 17, 47, 13);
    this.puzzleDoorGraphic.fillStyle(0x563e32, 1);
    this.puzzleDoorGraphic.fillRect(x - 20, y - 29, 7, 48);
    this.puzzleDoorGraphic.fillRect(x + 13, y - 29, 7, 48);
    this.puzzleDoorGraphic.fillRect(x - 20, y - 32, 40, 7);

    if (this.doorUnlocked) {
      this.puzzleDoorGraphic.fillStyle(0x9bc384, 0.9);
      this.puzzleDoorGraphic.fillPoints(this.diamond(x, y + 2, 0.3), true);
      this.puzzleDoorGraphic.fillStyle(0x79553b, 1);
      this.puzzleDoorGraphic.fillRect(x + 5, y - 24, 9, 40);
      this.puzzleDoorGraphic.lineStyle(2, 0xb48a5c, 1);
      this.puzzleDoorGraphic.strokeRect(x + 5, y - 24, 9, 40);
      return;
    }

    this.puzzleDoorGraphic.fillStyle(0x79553b, 1);
    this.puzzleDoorGraphic.fillRect(x - 12, y - 25, 24, 42);
    this.puzzleDoorGraphic.lineStyle(2, 0xb48a5c, 1);
    this.puzzleDoorGraphic.strokeRect(x - 12, y - 25, 24, 42);
    this.puzzleDoorGraphic.fillStyle(0xe4ba73, 1);
    this.puzzleDoorGraphic.fillRect(x - 5, y - 10, 10, 9);
    this.puzzleDoorGraphic.fillCircle(x, y - 10, 5);
    this.puzzleDoorGraphic.fillStyle(0x79553b, 1);
    this.puzzleDoorGraphic.fillCircle(x, y - 10, 2);
  }

  drawPuzzleExit() {
    const center = this.toScreen(this.level.exit);
    this.exitGraphic.clear();
    this.exitGraphic.fillStyle(this.doorUnlocked ? 0x9bc384 : 0x6a7160, 0.8);
    this.exitGraphic.fillPoints(this.diamond(center.x, center.y - 1, 0.42), true);
    this.exitGraphic.lineStyle(2, this.puzzleComplete ? 0xffe6a3 : 0xd5d4a0, 0.95);
    this.exitGraphic.strokePoints(this.diamond(center.x, center.y - 1, 0.42), true);
    this.exitGraphic.fillStyle(this.puzzleComplete ? 0xffe6a3 : 0x334a40, 1);
    this.exitGraphic.fillRect(center.x - 7, center.y - 19, 14, 21);
    this.exitGraphic.lineStyle(2, 0xe9d9a1, 1);
    this.exitGraphic.strokeRect(center.x - 7, center.y - 19, 14, 21);
  }

  createChallengeObjects() {
    this.challengeLampGraphics = this.level.lamps.map(() =>
      this.add.graphics().setDepth(20)
    );
    this.challengeKeyGraphic = this.add.graphics().setDepth(25);
    this.challengeDoor1Graphic = this.add.graphics().setDepth(24);
    this.challengeDoor2Graphic = this.add.graphics().setDepth(24);
    this.challengeExitGraphic = this.add.graphics().setDepth(12);
    this.drawChallengeObjects();
  }

  drawChallengeLamp(index) {
    const graphic = this.challengeLampGraphics[index];
    const center = this.toScreen(this.level.lamps[index]);
    const on = this.challengeLampStates[index];
    graphic.clear();
    graphic.fillStyle(0x263933, 0.35);
    graphic.fillEllipse(center.x, center.y + 18, 31, 11);
    graphic.fillStyle(0x593f31, 1);
    graphic.fillRect(center.x - 3, center.y - 9, 6, 27);
    graphic.fillStyle(on ? 0xffe29a : 0x59645b, 1);
    graphic.fillPoints([
      { x: center.x - 8, y: center.y - 13 },
      { x: center.x + 8, y: center.y - 13 },
      { x: center.x + 6, y: center.y - 31 },
      { x: center.x - 6, y: center.y - 31 }
    ], true);
    graphic.fillStyle(on ? 0xffd77e : 0x798075, 1);
    graphic.fillCircle(center.x, center.y - 25, on ? 17 : 12);
  }

  drawChallengeKey(keyPosition, collected) {
    const center = this.toScreen(keyPosition);
    if (!collected) {
      this.challengeKeyGraphic.lineStyle(4, 0x493a2d, 1);
      this.challengeKeyGraphic.lineBetween(center.x - 9, center.y - 16, center.x + 12, center.y - 16);
      this.challengeKeyGraphic.lineBetween(center.x + 7, center.y - 16, center.x + 7, center.y - 9);
      this.challengeKeyGraphic.fillStyle(0xf0c66f, 1);
      this.challengeKeyGraphic.fillCircle(center.x - 11, center.y - 16, 7);
    }
  }

  drawChallengeDoor(graphic, position, unlocked) {
    const center = this.toScreen(position);
    graphic.clear();
    graphic.fillStyle(0x263933, 0.35);
    graphic.fillEllipse(center.x, center.y + 17, 47, 13);
    graphic.fillStyle(0x563e32, 1);
    graphic.fillRect(center.x - 20, center.y - 29, 7, 48);
    graphic.fillRect(center.x + 13, center.y - 29, 7, 48);
    graphic.fillRect(center.x - 20, center.y - 32, 40, 7);
    if (unlocked) {
      graphic.fillStyle(0x9bc384, 0.9);
      graphic.fillPoints(this.diamond(center.x, center.y + 2, 0.3), true);
      return;
    }
    graphic.fillStyle(0x79553b, 1);
    graphic.fillRect(center.x - 12, center.y - 25, 24, 42);
    graphic.lineStyle(2, 0xb48a5c, 1);
    graphic.strokeRect(center.x - 12, center.y - 25, 24, 42);
    graphic.fillStyle(0xe4ba73, 1);
    graphic.fillCircle(center.x + 7, center.y - 3, 2);
  }

  drawChallengeObjects() {
    this.challengeLampStates.forEach((_, index) => this.drawChallengeLamp(index));
    this.challengeKeyGraphic.clear();
    this.drawChallengeKey(this.level.key1, this.hasKey1);
    this.drawChallengeKey(this.level.key2, this.hasKey2);
    this.drawChallengeDoor(this.challengeDoor1Graphic, this.level.door1, this.door1Unlocked);
    this.drawChallengeDoor(this.challengeDoor2Graphic, this.level.door2, this.door2Unlocked);
    this.challengeExitGraphic.clear();
    const exit = this.toScreen(this.level.exit);
    this.challengeExitGraphic.fillStyle(this.puzzleComplete ? 0xffe6a3 : 0x6a7160, 0.8);
    this.challengeExitGraphic.fillPoints(this.diamond(exit.x, exit.y - 1, 0.42), true);
  }

  createCookingObjects() {
    this.fridgeGraphic = this.add.graphics().setDepth(24);
    this.stoveGraphic = this.add.graphics().setDepth(24);
    this.eaterGraphic = this.add.graphics().setDepth(24);
    this.inventoryGraphic = this.add.graphics().setDepth(35);
    this.stoveTimerText = this.add.text(0, 0, "", {
      fontFamily: "Trebuchet MS",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#fff0d4",
      backgroundColor: "#26342e",
      padding: { x: 6, y: 3 }
    }).setOrigin(0.5).setDepth(36);
    this.drawCookingObjects();

    this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        if (this.level.fridge && this.cookingStartedAt !== null) {
          const previousState = this.stoveState;
          const phase = getCookingPhase(this.cookingStartedAt, Date.now());
          if (phase !== previousState) {
            this.stoveState = phase;
            if (phase === "cooked") {
              this.recordMechanicEvent(
                "cooking:ready",
                "bife cozinhado",
                { position: this.level.stove }
              );
            } else if (phase === "burned") {
              this.recordMechanicEvent(
                "cooking:burned",
                "bife queimado",
                { position: this.level.stove }
              );
            }
          }
          this.drawCookingObjects();
          this.updateStatus();
        }
      }
    });
  }

  drawCookingObjects() {
    const fridge = this.toScreen(this.level.fridge);
    this.fridgeGraphic.clear();
    this.fridgeGraphic.fillStyle(0x263933, 0.35);
    this.fridgeGraphic.fillEllipse(fridge.x, fridge.y + 20, 44, 13);
    this.fridgeGraphic.fillStyle(0xa9bdb3, 1);
    this.fridgeGraphic.fillRect(fridge.x - 17, fridge.y - 37, 34, 55);
    this.fridgeGraphic.lineStyle(2, 0x5f7770, 1);
    this.fridgeGraphic.strokeRect(fridge.x - 17, fridge.y - 37, 34, 55);
    this.fridgeGraphic.lineBetween(fridge.x, fridge.y - 37, fridge.x, fridge.y + 18);
    this.fridgeGraphic.fillStyle(0x536760, 1);
    this.fridgeGraphic.fillRect(fridge.x - 13, fridge.y - 4, 3, 11);

    const stove = this.toScreen(this.level.stove);
    this.stoveGraphic.clear();
    this.stoveGraphic.fillStyle(0x263933, 0.35);
    this.stoveGraphic.fillEllipse(stove.x, stove.y + 21, 48, 13);
    this.stoveGraphic.fillStyle(0x5a6260, 1);
    this.stoveGraphic.fillRect(stove.x - 22, stove.y - 16, 44, 34);
    this.stoveGraphic.fillStyle(0x8b5b43, 1);
    this.stoveGraphic.fillRect(stove.x - 15, stove.y - 28, 30, 8);
    this.stoveGraphic.fillStyle(this.stoveState === "cooking" ? 0xff8c43 : 0x4d4034, 1);
    this.stoveGraphic.fillCircle(stove.x - 8, stove.y - 10, 5);
    this.stoveGraphic.fillStyle(this.stoveState === "cooked" ? 0x9bc384 : 0x4d4034, 1);
    this.stoveGraphic.fillCircle(stove.x + 8, stove.y - 10, 5);
    if (this.stoveState === "cooking" || this.stoveState === "cooked" || this.stoveState === "burned") {
      this.stoveGraphic.fillStyle(
        this.stoveState === "burned"
          ? 0x3b302b
          : this.stoveState === "cooked"
            ? 0xb97443
            : 0x9d5f3a,
        1
      );
      this.stoveGraphic.fillEllipse(stove.x, stove.y - 31, 26, 8);
    }

    if (this.cookingStartedAt !== null) {
      const seconds = getBurnSecondsRemaining(this.cookingStartedAt, Date.now());
      const phase = getCookingPhase(this.cookingStartedAt, Date.now());
      if (phase === "cooking") {
        this.stoveTimerText.setText(`${seconds}s`);
        this.stoveTimerText.setColor("#fff0d4");
      } else if (phase === "cooked") {
        this.stoveTimerText.setText(`PRONTO ${seconds}s`);
        this.stoveTimerText.setColor("#c8e89c");
      } else if (phase === "burned") {
        this.stoveTimerText.setText("QUEIMADO");
        this.stoveTimerText.setColor("#ff9a7a");
      }
      this.stoveTimerText.setPosition(stove.x, stove.y - 68);
    } else {
      this.stoveTimerText.setText("");
    }

    const eater = this.toScreen(this.level.eater);
    this.eaterGraphic.clear();
    this.eaterGraphic.fillStyle(0x263933, 0.35);
    this.eaterGraphic.fillEllipse(eater.x, eater.y + 21, 46, 14);
    this.eaterGraphic.fillStyle(0x664a37, 1);
    this.eaterGraphic.fillCircle(eater.x, eater.y - 18, 14);
    this.eaterGraphic.fillStyle(0x3d3028, 1);
    this.eaterGraphic.fillRect(eater.x - 13, eater.y + 1, 26, 24);
    this.eaterGraphic.fillStyle(0xe7b766, 1);
    this.eaterGraphic.fillCircle(eater.x - 5, eater.y - 20, 2);
    this.eaterGraphic.fillCircle(eater.x + 5, eater.y - 20, 2);

    this.inventoryGraphic.clear();
    if (this.inventory === "raw") {
      this.inventoryGraphic.fillStyle(0xb96f61, 1);
      this.inventoryGraphic.fillEllipse(
        this.player ? this.player.x : fridge.x,
        this.player ? this.player.y - 42 : fridge.y - 42,
        18,
        8
      );
    } else if (this.inventory === "cooked") {
      this.inventoryGraphic.fillStyle(0xb97443, 1);
      this.inventoryGraphic.fillEllipse(
        this.player ? this.player.x : fridge.x,
        this.player ? this.player.y - 42 : fridge.y - 42,
        18,
        8
      );
    }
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
    const isPuzzleLevel = this.level.id === level05.id;
    const isChallengeLevel = this.level.id === level06.id;
    const isCookingLevel = this.level.id === level07.id;
    const hasAction = Boolean(this.level.lamp || this.level.lamps || this.level.fridge || this.level.switch || this.level.movableObject);
    document.querySelector("#page-title").textContent = this.level.title;
    document.title = `MapMovePoc1 — ${this.level.title}`;
    document.querySelector("#level-intro").textContent = isMovementLevel
      ? "Explora a grelha e acende o candeeiro."
      : isCollisionLevel
        ? "Encontra caminho entre as caixas sem sair da grelha."
        : isTriggerLevel
          ? "Pisa na placa ou alterna o interruptor junto à porta."
          : isPuzzleLevel
            ? "Recolhe a chave, abre a porta e alcança a saída."
            : isChallengeLevel
              ? "Liga as três lâmpadas, move a caixa, encontra as duas chaves e abre as portas."
              : isCookingLevel
                ? "Recolhe o bife, cozinha-o 10 segundos e entrega-o ao comilão."
                : "Empurra a caixa ou agarra-a para a puxar.";
    document.querySelector("#game-panel").setAttribute("aria-label", `Jogo ${this.level.title}`);
    document.querySelector("#level-name").textContent = isMovementLevel
      ? "MOVIMENTO · INTERAÇÃO"
      : isCollisionLevel
        ? "COLISÕES"
        : isTriggerLevel
          ? "TRIGGERS · SWITCHES"
          : isPuzzleLevel
            ? "PUZZLE LOGIC"
            : isChallengeLevel
              ? "DESAFIO FINAL"
              : isCookingLevel
                ? "COZINHA INTERATIVA"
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
    if (this.level.fridge) {
      this.moveCooking(direction);
      return;
    }

    if (this.level.lamps) {
      this.moveChallenge(direction);
      return;
    }

    if (this.level.key) {
      this.movePuzzle(direction);
      return;
    }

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

  movePuzzle(direction) {
    if (this.puzzleComplete) {
      this.setStatus("Puzzle resolvido! Seleciona o nível para jogar novamente.");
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
      this.setStatus("Uma parede bloqueia esse caminho.");
      return;
    }

    if (isOnCell(destination, this.level.door) && !this.doorUnlocked) {
      const unlock = tryUnlockDoor(this.hasKey, this.doorUnlocked);
      if (!unlock.doorUnlocked) {
        this.setStatus("Porta trancada. Procura a chave.");
        return;
      }

      this.hasKey = unlock.hasKey;
      this.doorUnlocked = unlock.doorUnlocked;
      this.recordMechanicEvent(
        "puzzle:door-unlocked",
        "porta destrancada",
        { position: this.level.door }
      );
      this.drawPuzzleKey();
      this.drawPuzzleDoor();
      this.drawPuzzleExit();
    }

    if (isOnCell(destination, this.level.exit) && !this.doorUnlocked) {
      this.setStatus("A saída está selada até abrires a porta.");
      return;
    }

    this.playerPosition = destination;
    this.game.canvas.dataset.gridCol = String(destination.col);
    this.game.canvas.dataset.gridRow = String(destination.row);

    const keyResult = tryCollectKey(destination, this.level.key, this.hasKey);
    if (keyResult.collected) {
      this.hasKey = keyResult.hasKey;
      this.recordMechanicEvent(
        "puzzle:key-collected",
        "chave recolhida",
        { position: this.level.key }
      );
      this.drawPuzzleKey();
    }

    if (isPuzzleComplete(destination, this.level.exit, this.doorUnlocked)) {
      this.puzzleComplete = true;
      this.recordMechanicEvent(
        "puzzle:completed",
        "puzzle resolvido",
        { position: this.level.exit }
      );
      this.drawPuzzleExit();
    }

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

  moveChallenge(direction) {
    if (this.puzzleComplete) {
      this.setStatus("Desafio concluído! Seleciona o nível para jogar novamente.");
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
      this.setStatus("Uma parede bloqueia esse caminho.");
      return;
    }
    if (this.level.lamps.some((lamp) => isOnCell(destination, lamp))) {
      this.setStatus("A lâmpada ocupa essa quadrícula; interage ao lado dela.");
      return;
    }
    if (isOnCell(destination, this.level.door1) && !areAllLampsOn(this.challengeLampStates)) {
      this.setStatus("Porta 1 fechada. Liga todas as três lâmpadas.");
      return;
    }
    if (isOnCell(destination, this.level.door2)
      && !canUnlockFinalDoor(this.hasKey1, this.hasKey2)) {
      this.setStatus("Porta 2 trancada. Precisas das duas chaves.");
      return;
    }

    const objectResult = tryMoveMovableObject({
      playerPosition: this.playerPosition,
      objectPosition: this.objectPosition,
      direction,
      width: this.level.width,
      height: this.level.height,
      obstacles: this.level.obstacles || [],
      objectHeld: this.objectHeld
    });
    if (objectResult.blockedBy) {
      const messages = {
        "player-boundary": "O limite da grelha impede esse movimento.",
        "player-obstacle": "Uma parede bloqueia esse caminho.",
        "object-boundary": "A caixa não pode sair dos limites da grelha.",
        "object-obstacle": "A caixa não pode atravessar uma parede."
      };
      this.setStatus(messages[objectResult.blockedBy]);
      return;
    }

    this.playerPosition = objectResult.playerPosition;
    this.objectPosition = objectResult.objectPosition;
    if (objectResult.objectMoved) {
      this.recordMechanicEvent(
        "object:moved",
        "caixa movida",
        { position: this.objectPosition }
      );
      this.drawMovableObject();
    }

    if (isOnCell(this.playerPosition, this.level.door1) && !this.door1Unlocked) {
      if (!areAllLampsOn(this.challengeLampStates)) {
        this.setStatus("Porta 1 fechada. Liga todas as três lâmpadas.");
        return;
      }
      this.door1Unlocked = true;
      this.recordMechanicEvent(
        "puzzle:door-unlocked",
        "porta 1 aberta",
        { position: this.level.door1 }
      );
    }

    if (isOnCell(this.playerPosition, this.level.door2) && !this.door2Unlocked) {
      if (!canUnlockFinalDoor(this.hasKey1, this.hasKey2)) {
        this.setStatus("Porta 2 trancada. Precisas das duas chaves.");
        return;
      }
      this.door2Unlocked = true;
      this.recordMechanicEvent(
        "puzzle:door-unlocked",
        "porta 2 aberta",
        { position: this.level.door2 }
      );
    }

    const key1Result = tryCollectKey(this.playerPosition, this.level.key1, this.hasKey1);
    if (key1Result.collected) {
      this.hasKey1 = true;
      this.recordMechanicEvent(
        "puzzle:key-collected",
        "chave 1 recolhida",
        { position: this.level.key1 }
      );
    }
    const key2Result = tryCollectKey(this.playerPosition, this.level.key2, this.hasKey2);
    if (key2Result.collected) {
      this.hasKey2 = true;
      this.recordMechanicEvent(
        "puzzle:key-collected",
        "chave 2 recolhida",
        { position: this.level.key2 }
      );
    }

    this.game.canvas.dataset.gridCol = String(this.playerPosition.col);
    this.game.canvas.dataset.gridRow = String(this.playerPosition.row);
    this.drawChallengeObjects();

    if (isPuzzleComplete(this.playerPosition, this.level.exit, this.door2Unlocked)) {
      this.puzzleComplete = true;
      this.recordMechanicEvent(
        "puzzle:completed",
        "desafio resolvido",
        { position: this.level.exit }
      );
    }

    this.updateStatus();
    this.animatePlayer(direction, this.playerPosition);
  }

  moveCooking(direction) {
    if (this.delivered) {
      this.setStatus("Bife entregue! Volta a selecionar o nível para repetir.");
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
      this.setStatus("Uma parede bloqueia esse caminho.");
      return;
    }

    const occupiedObjects = [
      this.level.fridge,
      this.level.stove,
      this.level.eater
    ];
    if (occupiedObjects.some((object) => isOnCell(destination, object))) {
      this.setStatus("Este objeto ocupa a quadrícula; interage ao lado dele.");
      return;
    }

    this.playerPosition = destination;
    this.game.canvas.dataset.gridCol = String(destination.col);
    this.game.canvas.dataset.gridRow = String(destination.row);
    this.drawCookingObjects();
    this.updateStatus();
    this.animatePlayer(direction, destination);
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
      ease: "Sine.easeOut",
      onComplete: () => {
        if (this.level.fridge) this.drawCookingObjects();
      }
    });
  }

  interact() {
    if (this.level.fridge) {
      if (areAdjacent(this.playerPosition, this.level.fridge)
        && !areAdjacent(this.playerPosition, this.level.stove)
        && !areAdjacent(this.playerPosition, this.level.eater)) {
        const result = takeRawSteak(this.inventory);
        if (!result.interacted) {
          this.setStatus("Tens já um item na mão. Leva-o ao fogão.");
          return;
        }
        this.inventory = result.inventory;
        this.recordMechanicEvent(
          "cooking:steak-taken",
          "bife recolhido",
          { position: this.level.fridge }
        );
        this.drawCookingObjects();
        this.updateStatus();
        return;
      }

      if (areAdjacent(this.playerPosition, this.level.stove)) {
        if (this.stoveState === "burned") {
          this.stoveState = "idle";
          this.cookingStartedAt = null;
          this.recordMechanicEvent(
            "cooking:burned-removed",
            "bife queimado retirado",
            { position: this.level.stove }
          );
          this.drawCookingObjects();
          this.updateStatus();
          return;
        }

        if (this.stoveState === "cooked") {
          const result = pickUpCookedSteak(this.inventory, this.stoveState);
          if (!result.interacted) {
            this.setStatus("Leva o prato cozinhado ao comilão.");
            return;
          }
          this.inventory = result.inventory;
          this.stoveState = result.stoveState;
          this.cookingStartedAt = null;
          this.recordMechanicEvent(
            "cooking:steak-picked",
            "bife cozinhado recolhido",
            { position: this.level.stove }
          );
          this.drawCookingObjects();
          this.updateStatus();
          return;
        }

        const result = placeOnStove(this.inventory, this.stoveState);
        if (!result.interacted) {
          this.setStatus(
            this.stoveState === "cooking"
              ? "O fogão está a cozinhar."
              : this.inventory === "cooked"
                ? "Leva o bife cozinhado ao comilão."
                : "Recolhe primeiro um bife no frigorífico."
          );
          return;
        }
        this.inventory = result.inventory;
        this.stoveState = result.stoveState;
        this.cookingStartedAt = Date.now();
        this.recordMechanicEvent(
          "cooking:started",
          "fogão começou a cozinhar",
          { position: this.level.stove, durationMs: 10000 }
        );
        this.drawCookingObjects();
        this.updateStatus();
        return;
      }

      if (areAdjacent(this.playerPosition, this.level.eater)) {
        const result = deliverCookedSteak(this.inventory, this.delivered);
        if (!result.delivered) {
          this.setStatus(
            this.inventory === "raw"
              ? "O comilão não aceita o bife cru."
              : "O comilão espera por um bife cozinhado."
          );
          return;
        }
        this.inventory = result.inventory;
        this.delivered = true;
        this.puzzleComplete = true;
        this.recordMechanicEvent(
          "cooking:delivered",
          "bife entregue ao comilão",
          { position: this.level.eater }
        );
        this.drawCookingObjects();
        this.updateStatus();
        return;
      }

      this.setStatus("Aproxima-te do frigorífico, do fogão ou do comilão.");
      return;
    }

    if (this.level.lamps) {
      for (let index = 0; index < this.level.lamps.length; index += 1) {
        const lamp = this.level.lamps[index];
        const result = tryToggleAdjacent(
          this.playerPosition,
          lamp,
          this.challengeLampStates[index]
        );
        if (result.interacted) {
          this.challengeLampStates[index] = result.isOn;
          this.recordMechanicEvent(
            "lamp:toggled",
            `lâmpada ${index + 1} ${result.isOn ? "acesa" : "apagada"}`,
            { position: lamp, isOn: result.isOn }
          );
          if (areAllLampsOn(this.challengeLampStates)) {
            this.door1Unlocked = true;
            this.recordMechanicEvent(
              "puzzle:door-unlocked",
              "porta 1 aberta",
              { position: this.level.door1 }
            );
          } else {
            this.door1Unlocked = false;
          }
          this.drawChallengeObjects();
          this.updateStatus();
          return;
        }
      }

      const crateResult = tryToggleAdjacent(
        this.playerPosition,
        this.objectPosition,
        this.objectHeld
      );
      if (crateResult.interacted) {
        this.objectHeld = crateResult.isOn;
        this.recordMechanicEvent(
          this.objectHeld ? "object:grabbed" : "object:released",
          this.objectHeld ? "caixa agarrada" : "caixa largada",
          { position: this.objectPosition }
        );
        this.drawMovableObject();
        this.updateStatus();
        return;
      }

      this.setStatus("Aproxima-te de uma lâmpada ou da caixa para interagir.");
      return;
    }

    if (this.level.key) {
      this.setStatus("Recolhe a chave e caminha até à porta.");
      return;
    }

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
    if (this.level.fridge) {
      const itemState = this.inventory === "raw"
        ? "BIFE CRU"
        : this.inventory === "cooked"
          ? "BIFE COZINHADO"
          : "SEM ITEM";
      let stoveState = "VAZIO";
      if (this.stoveState === "cooking") {
        const remaining = getCookingSecondsRemaining(
          this.cookingStartedAt,
          Date.now()
        );
        stoveState = `COZINHAR ${remaining}s`;
      } else if (this.stoveState === "cooked") {
        const remaining = getBurnSecondsRemaining(
          this.cookingStartedAt,
          Date.now()
        );
        stoveState = `PRONTO ${remaining}s`;
      } else if (this.stoveState === "burned") {
        stoveState = "QUEIMADO";
      }
      const event = this.eventLog.length > 0
        ? ` · Evento: ${this.eventLog[0]}`
        : "";
      this.setStatus(
        `Inventário ${itemState} · Fogão ${stoveState} · Comilão ${this.delivered ? "SATISFEITO" : "COM FOME"}${event}`
      );
      return;
    }

    if (this.level.lamps) {
      const litCount = this.challengeLampStates.filter(Boolean).length;
      const events = this.eventLog.length > 0
        ? ` · Evento: ${this.eventLog[0]}`
        : "";
      this.setStatus(
        `Lâmpadas ${litCount}/3 · Porta 1 ${this.door1Unlocked ? "ABERTA" : "FECHADA"} · `
        + `Chaves ${this.hasKey1 ? "1" : "0"}/${this.hasKey2 ? "2" : "0"} · `
        + `Porta 2 ${this.door2Unlocked ? "ABERTA" : "TRANCADA"}${events}`
      );
      return;
    }

    if (this.level.key) {
      const keyState = this.hasKey ? "NA MÃO" : this.doorUnlocked ? "USADA" : "NO MAPA";
      const doorState = this.doorUnlocked ? "ABERTA" : "TRANCADA";
      const exitState = this.puzzleComplete
        ? "RESOLVIDA"
        : this.doorUnlocked
          ? "ATIVA"
          : "SELADA";
      const event = this.eventLog.length > 0
        ? ` · Evento: ${this.eventLog[0]}`
        : "";
      this.setStatus(
        `Chave ${keyState} · Porta ${doorState} · Saída ${exitState}${event}`
      );
      return;
    }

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
