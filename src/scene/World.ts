import * as THREE from "three";
import { createVinyl, type VinylHandle } from "./vinyl";

const CRIMSON = 0xc4282b;
const STEEL = 0x3f3a36;
const AMBER = 0xd97706;

export type WorldOptions = {
  canvas: HTMLCanvasElement;
  reducedMotion?: boolean;
};

export class World {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private vinyl: VinylHandle | null = null;
  private particles: THREE.Points | null = null;
  private polyhedra: THREE.Object3D[] = [];
  private clock = new THREE.Clock();
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  private scrollProgress = 0;
  private raf = 0;
  private running = false;
  private reducedMotion: boolean;
  private isMobile: boolean;
  private disposed = false;

  private onResize = () => this.resize();
  private onPointer = (e: PointerEvent) => {
    this.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
  };
  private onVisibility = () => {
    if (document.hidden) this.stop();
    else this.start();
  };

  constructor(options: WorldOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = options.reducedMotion ?? false;
    this.isMobile = window.matchMedia("(max-width: 900px)").matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 0.15, 6.2);

    this.setupLights();
    if (!this.reducedMotion) {
      this.setupParticles();
      this.setupPolyhedra();
      this.setupVinyl();
    }

    this.resize();
    window.addEventListener("resize", this.onResize);
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  private setupLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xfff5ef, 1.15);
    key.position.set(3.5, 4.5, 5);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(CRIMSON, 0.55);
    rim.position.set(-4, 1.5, -2);
    this.scene.add(rim);

    const fill = new THREE.PointLight(AMBER, 0.45, 12);
    fill.position.set(1.5, -1, 3);
    this.scene.add(fill);
  }

  private setupParticles() {
    const count = this.isMobile ? 280 : 620;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const crimson = new THREE.Color(CRIMSON);
    const steel = new THREE.Color(STEEL);
    const amber = new THREE.Color(AMBER);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 18;
      positions[i3 + 1] = (Math.random() - 0.5) * 12;
      positions[i3 + 2] = (Math.random() - 0.5) * 10 - 2;

      const c = Math.random() > 0.7 ? amber : Math.random() > 0.45 ? crimson : steel;
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: this.isMobile ? 0.035 : 0.028,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  private setupPolyhedra() {
    const makeWire = (geo: THREE.BufferGeometry, color: number, scale: number) => {
      const edges = new THREE.EdgesGeometry(geo);
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.35,
      });
      const lines = new THREE.LineSegments(edges, mat);
      lines.scale.setScalar(scale);
      geo.dispose();
      return lines;
    };

    const ico = makeWire(new THREE.IcosahedronGeometry(1, 0), CRIMSON, 1.1);
    ico.position.set(-3.2, 1.4, -1.5);
    this.scene.add(ico);
    this.polyhedra.push(ico);

    const octa = makeWire(new THREE.OctahedronGeometry(1, 0), STEEL, 0.85);
    octa.position.set(-2.4, -1.6, -0.8);
    this.scene.add(octa);
    this.polyhedra.push(octa);

    if (!this.isMobile) {
      const dodeca = makeWire(new THREE.DodecahedronGeometry(1, 0), AMBER, 0.55);
      dodeca.position.set(3.8, 2.1, -2.2);
      this.scene.add(dodeca);
      this.polyhedra.push(dodeca);
    }
  }

  private setupVinyl() {
    this.vinyl = createVinyl(this.isMobile);
    this.vinyl.group.position.set(2.15, -0.05, 0.4);
    this.vinyl.group.rotation.set(0.55, -0.45, 0.12);
    this.vinyl.group.scale.setScalar(this.isMobile ? 0.85 : 1.1);
    this.scene.add(this.vinyl.group);

    if (this.isMobile) {
      this.vinyl.group.position.set(0, -0.2, 0.2);
      this.vinyl.group.rotation.set(0.55, -0.25, 0.12);
      this.camera.position.set(0, 0.1, 7.2);
    }
  }

  setScrollProgress(t: number) {
    this.scrollProgress = THREE.MathUtils.clamp(t, 0, 1);
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isMobile = w <= 900;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.vinyl) {
      if (this.isMobile) {
        this.vinyl.group.position.set(0, -0.2, 0.2);
        this.vinyl.group.scale.setScalar(0.85);
        this.camera.position.z = 7.2;
      } else {
        this.vinyl.group.position.set(2.15, -0.05, 0.4);
        this.vinyl.group.scale.setScalar(1.1);
        this.camera.position.z = 6.2;
      }
    }
  }

  private tick = () => {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);

    const time = this.clock.getElapsedTime();
    this.pointer.x = THREE.MathUtils.lerp(this.pointer.x, this.pointer.tx, 0.06);
    this.pointer.y = THREE.MathUtils.lerp(this.pointer.y, this.pointer.ty, 0.06);

    const scroll = this.scrollProgress;

    this.camera.position.x = this.pointer.x * 0.35 + scroll * -0.4;
    this.camera.position.y = 0.15 + this.pointer.y * 0.2 + scroll * 0.55;
    this.camera.lookAt(0.4 + scroll * -0.8, scroll * 0.3, 0);

    if (this.particles) {
      this.particles.rotation.y = time * 0.02 + scroll * 0.4;
      this.particles.rotation.x = Math.sin(time * 0.08) * 0.05 + scroll * 0.15;
      this.particles.position.y = scroll * -1.5;
    }

    this.polyhedra.forEach((mesh, i) => {
      mesh.rotation.x = time * (0.15 + i * 0.04) + scroll * (0.6 + i * 0.2);
      mesh.rotation.y = time * (0.2 + i * 0.05) - this.pointer.x * 0.3;
      mesh.position.y += Math.sin(time * 0.5 + i) * 0.0008;
    });

    if (this.vinyl) {
      const parallaxX = this.pointer.x * 0.15;
      const parallaxY = this.pointer.y * 0.1;
      const baseX = this.isMobile ? 0 : 2.15;
      const baseY = this.isMobile ? -0.2 : -0.05;
      this.vinyl.group.position.x = baseX + parallaxX + scroll * 1.8;
      this.vinyl.group.position.y = baseY + parallaxY - scroll * 2.2;
      this.vinyl.group.rotation.y =
        (this.isMobile ? -0.25 : -0.45) + this.pointer.x * 0.12;
      this.vinyl.group.rotation.x =
        0.55 + this.pointer.y * 0.06 + scroll * 0.12;
      this.vinyl.group.rotation.z = 0.12;
      this.vinyl.setEqIntensity(0.45 + (1 - Math.min(scroll * 1.4, 1)) * 0.5);
      this.vinyl.update(time);
    }

    this.renderer.render(this.scene, this.camera);
  };

  start() {
    if (this.running || this.disposed || this.reducedMotion) return;
    this.running = true;
    this.clock.start();
    this.tick();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("pointermove", this.onPointer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.vinyl?.dispose();
    this.particles?.geometry.dispose();
    if (this.particles?.material instanceof THREE.Material) {
      this.particles.material.dispose();
    }
    this.polyhedra.forEach((obj) => {
      obj.traverse((child) => {
        if (child instanceof THREE.LineSegments) {
          child.geometry.dispose();
          if (child.material instanceof THREE.Material) child.material.dispose();
        }
      });
    });
    this.renderer.dispose();
  }
}
