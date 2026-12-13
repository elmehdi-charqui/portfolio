import "../css/style.css";
import { World } from "./scene/World";
import { initScrollAnims } from "./anim/scroll";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("webgl") as HTMLCanvasElement | null;

let world: World | null = null;

if (canvas && !reducedMotion) {
  world = new World({ canvas, reducedMotion });
  world.start();
} else if (canvas) {
  canvas.remove();
}

initScrollAnims({ world, reducedMotion });
