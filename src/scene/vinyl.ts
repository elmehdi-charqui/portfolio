import * as THREE from "three";

const CRIMSON = 0xc4282b;
const AMBER = 0xd97706;
const CHARCOAL = 0x151310;
const VINYL = 0x0c0b0a;
const LABEL = 0x1a1210;
const GROOVE = 0x1e1a17;

export type VinylHandle = {
  group: THREE.Group;
  setEqIntensity: (t: number) => void;
  update: (time: number) => void;
  dispose: () => void;
};

export function createVinyl(simplified = false): VinylHandle {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  const track = <T extends THREE.BufferGeometry | THREE.Material>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const segments = simplified ? 48 : 72;

  // Main disc (flat on XZ, thin on Y — spinner rotates around Y)
  const discGeo = track(new THREE.CylinderGeometry(1.15, 1.15, 0.035, segments));
  const discMat = track(
    new THREE.MeshStandardMaterial({
      color: VINYL,
      metalness: 0.65,
      roughness: 0.28,
    })
  );
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.castShadow = true;
  disc.receiveShadow = true;
  spinner.add(disc);

  // Groove rings on the top face
  const grooveCount = simplified ? 10 : 18;
  const grooveMat = track(
    new THREE.MeshStandardMaterial({
      color: GROOVE,
      metalness: 0.55,
      roughness: 0.4,
    })
  );
  for (let i = 0; i < grooveCount; i++) {
    const t = i / (grooveCount - 1);
    const r = 0.38 + t * 0.72;
    const grooveGeo = track(new THREE.TorusGeometry(r, 0.004, 4, segments));
    const groove = new THREE.Mesh(grooveGeo, grooveMat);
    groove.rotation.x = Math.PI / 2;
    groove.position.y = 0.019;
    spinner.add(groove);
  }

  // Center label
  const labelGeo = track(new THREE.CylinderGeometry(0.34, 0.34, 0.04, segments));
  const labelMat = track(
    new THREE.MeshStandardMaterial({
      color: LABEL,
      metalness: 0.25,
      roughness: 0.55,
      emissive: CRIMSON,
      emissiveIntensity: 0.12,
    })
  );
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = 0.005;
  spinner.add(label);

  // Inner label ring (accent)
  const ringGeo = track(new THREE.TorusGeometry(0.28, 0.018, 8, segments));
  const ringMat = track(
    new THREE.MeshStandardMaterial({
      color: CRIMSON,
      metalness: 0.4,
      roughness: 0.35,
      emissive: CRIMSON,
      emissiveIntensity: 0.35,
    })
  );
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.026;
  spinner.add(ring);

  // Spindle hole
  const holeGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16));
  const holeMat = track(
    new THREE.MeshStandardMaterial({
      color: CHARCOAL,
      metalness: 0.2,
      roughness: 0.8,
    })
  );
  const hole = new THREE.Mesh(holeGeo, holeMat);
  hole.position.y = 0.005;
  spinner.add(hole);

  // Label stripe (decorative mark)
  const stripeGeo = track(new THREE.BoxGeometry(0.22, 0.008, 0.05));
  const stripeMat = track(
    new THREE.MeshStandardMaterial({
      color: AMBER,
      emissive: AMBER,
      emissiveIntensity: 0.4,
      metalness: 0.3,
      roughness: 0.4,
    })
  );
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0, 0.028, 0.12);
  spinner.add(stripe);

  // Soft under-glow (stays with outer group so it doesn't spin oddly)
  const glowGeo = track(new THREE.CircleGeometry(1.05, segments));
  const glowMat = track(
    new THREE.MeshBasicMaterial({
      color: CRIMSON,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.04;
  group.add(glow);

  let eqIntensity = 0.55;

  const setEqIntensity = (t: number) => {
    eqIntensity = THREE.MathUtils.clamp(t, 0, 1);
  };

  const update = (time: number) => {
    const spin = 0.6 + eqIntensity * 1.4;
    spinner.rotation.y = time * spin;

    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
    labelMat.emissiveIntensity = 0.08 + eqIntensity * 0.18 * pulse;
    ringMat.emissiveIntensity = 0.25 + eqIntensity * 0.35 * pulse;
    glowMat.opacity = 0.06 + eqIntensity * 0.12;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, setEqIntensity, update, dispose };
}
