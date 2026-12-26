import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createCarMesh(colorHex, isPlayer = false) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Greybox chassis
  const bodyGeo = new THREE.BoxGeometry(CONFIG.car.width, 0.58, CONFIG.car.length);
  const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.55;
  bodyGroup.add(body);

  // Greybox cabin
  const cabinGeo = new THREE.BoxGeometry(CONFIG.car.width * 0.78, 0.48, CONFIG.car.length * 0.46);
  const cabinMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, 1.02, -0.15);
  bodyGroup.add(cabin);

  // Nose splitter & rear wing cue so front/rear are clear
  const noseGeo = new THREE.BoxGeometry(CONFIG.car.width * 0.9, 0.16, 0.45);
  const noseMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.34, CONFIG.car.length * 0.5 + 0.05);
  bodyGroup.add(nose);

  const wingGeo = new THREE.BoxGeometry(CONFIG.car.width * 0.96, 0.12, 0.4);
  const wing = new THREE.Mesh(wingGeo, new THREE.MeshLambertMaterial({ color: isPlayer ? 0x0f172a : colorHex }));
  wing.position.set(0, 1.05, -CONFIG.car.length * 0.45);
  bodyGroup.add(wing);

  // Tail lights
  const tailGeo = new THREE.BoxGeometry(0.45, 0.16, 0.1);
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const tailL = new THREE.Mesh(tailGeo, tailMat);
  tailL.position.set(-0.62, 0.62, -CONFIG.car.length * 0.5 - 0.02);
  const tailR = new THREE.Mesh(tailGeo, tailMat);
  tailR.position.set(0.62, 0.62, -CONFIG.car.length * 0.5 - 0.02);
  bodyGroup.add(tailL, tailR);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111827 });

  const wheelOffsets = [
    [-CONFIG.car.width * 0.48, 0.36, CONFIG.car.length * 0.32],
    [CONFIG.car.width * 0.48, 0.36, CONFIG.car.length * 0.32],
    [-CONFIG.car.width * 0.48, 0.36, -CONFIG.car.length * 0.32],
    [CONFIG.car.width * 0.48, 0.36, -CONFIG.car.length * 0.32],
  ];

  const wheels = [];
  for (const [x, y, z] of wheelOffsets) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    pivot.add(w);
    root.add(pivot);
    wheels.push({ pivot, mesh: w });
  }

  return { root, bodyGroup, wheels, tailMat };
}
