import { LabScene } from "./scenes/lab-scene.js";

const game = new window.Phaser.Game({
  type: window.Phaser.AUTO,
  parent: "game-canvas",
  width: 800,
  height: 530,
  backgroundColor: "#354b4a",
  pixelArt: true,
  antialias: false,
  scale: {
    mode: window.Phaser.Scale.FIT,
    autoCenter: window.Phaser.Scale.CENTER_BOTH
  },
  input: {
    keyboard: true,
    mouse: true,
    touch: true
  },
  scene: [LabScene]
});

window.addEventListener("pagehide", () => game.destroy(true));
