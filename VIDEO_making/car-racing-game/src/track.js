import * as THREE from 'three';
import { CONFIG } from './config.js';

export class RaceTrack {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Closed circuit control points (x, y, z)
    // Flat y=0 on the Frozen Lake Hairpin (points 3..5) for future planar ice reflection
    const controlPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -135),
      new THREE.Vector3(75, 2.5, -245),
      new THREE.Vector3(195, 0, -255),   // Lake hairpin entry
      new THREE.Vector3(245, 0, -155),   // Lake hairpin apex
      new THREE.Vector3(165, 0, -70),    // Lake exit
      new THREE.Vector3(190, 4.5, 45),   // Canyon climb
      new THREE.Vector3(120, 6.0, 155),  // Overlook crest
      new THREE.Vector3(25, 2.5, 195),   // S-chicane entry
      new THREE.Vector3(-85, 0.5, 145),  // S-chicane exit
      new THREE.Vector3(-95, 0, 45),     // Final carousel
      new THREE.Vector3(-35, 0, 85),     // Merge back
    ];

    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);
    this.totalLength = this.curve.getLength();

    this.samples = [];
    this.buildSamples(CONFIG.track.sampleCount);

    this.checkpoints = [];
    this.buildCheckpoints();

    this.buildGreyboxMeshes();
  }

  buildSamples(count) {
    const up = new THREE.Vector3(0, 1, 0);
    const spacedPoints = this.curve.getSpacedPoints(count);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const pos = spacedPoints[i];
      const nextPos = spacedPoints[(i + 1) % count];
      const prevPos = spacedPoints[(i - 1 + count) % count];
      const tangent = new THREE.Vector3().subVectors(nextPos, prevPos).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      // Curvature estimate for AI braking
      const t1 = new THREE.Vector3().subVectors(nextPos, pos).normalize();
      const t0 = new THREE.Vector3().subVectors(pos, prevPos).normalize();
      const curvature = t1.angleTo(t0) / (this.totalLength / count);

      // Ice sector along the lake hairpin (t in ~0.27..0.44)
      const isIceZone = t >= 0.27 && t <= 0.44;

      this.samples.push({
        index: i,
        t,
        dist: t * this.totalLength,
        pos,
        tangent,
        right,
        normal,
        curvature,
        isIceZone,
      });
    }
  }

  buildCheckpoints() {
    const n = CONFIG.race.checkpointCount;
    for (let i = 0; i < n; i++) {
      const sampleIdx = Math.floor((i / n) * this.samples.length) % this.samples.length;
      const s = this.samples[sampleIdx];
      this.checkpoints.push({
        id: i,
        sampleIdx,
        t: s.t,
        pos: s.pos.clone(),
        tangent: s.tangent.clone(),
        right: s.right.clone(),
      });
    }
  }

  buildGreyboxMeshes() {
    const roadHalf = CONFIG.track.roadWidth * 0.5;
    const curbOuter = roadHalf + CONFIG.track.curbWidth;
    const wallHalf = roadHalf + CONFIG.track.shoulderWidth;
    const n = this.samples.length;

    // Plain ground plane
    const groundGeo = new THREE.PlaneGeometry(1400, 1400);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x2d343e });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.position.set(60, -0.18, -30);
    this.group.add(this.groundMesh);

    // Road ribbon mesh
    this.roadMesh = this.createRibbonMesh(-roadHalf, roadHalf, 0.02, 0x3b414c, true);
    this.group.add(this.roadMesh);

    // Left & Right curbs
    this.leftCurbMesh = this.createRibbonMesh(-curbOuter, -roadHalf, 0.035, 0xb91c1c, false);
    this.rightCurbMesh = this.createRibbonMesh(roadHalf, curbOuter, 0.035, 0xd1d5db, false);
    this.group.add(this.leftCurbMesh, this.rightCurbMesh);

    // Left & Right greybox barrier walls
    this.leftWallMesh = this.createWallMesh(-wallHalf, 0x64748b);
    this.rightWallMesh = this.createWallMesh(wallHalf, 0x64748b);
    this.group.add(this.leftWallMesh, this.rightWallMesh);

    // Ice apron patch beside/across inner edge of lake hairpin (greybox visual cue)
    const icePatchGeo = new THREE.CircleGeometry(52, 32);
    icePatchGeo.rotateX(-Math.PI / 2);
    const icePatchMat = new THREE.MeshLambertMaterial({ color: 0x7dd3fc });
    this.greyboxIceMesh = new THREE.Mesh(icePatchGeo, icePatchMat);
    this.greyboxIceMesh.position.set(170, -0.08, -160);
    this.group.add(this.greyboxIceMesh);

    // Start/Finish line & checkpoint arches
    this.checkpointGates = [];
    const gateMat = new THREE.MeshLambertMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });
    const startMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

    for (const cp of this.checkpoints) {
      const gateGroup = new THREE.Group();
      gateGroup.position.copy(cp.pos);
      const angle = Math.atan2(cp.tangent.x, cp.tangent.z);
      gateGroup.rotation.y = angle;

      const pillarGeo = new THREE.BoxGeometry(0.8, 5.5, 0.8);
      const pillarMat = cp.id === 0 ? startMat : new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const leftP = new THREE.Mesh(pillarGeo, pillarMat);
      leftP.position.set(-roadHalf - 1.2, 2.75, 0);
      const rightP = new THREE.Mesh(pillarGeo, pillarMat);
      rightP.position.set(roadHalf + 1.2, 2.75, 0);

      const barGeo = new THREE.BoxGeometry(CONFIG.track.roadWidth + 3.2, 0.9, 0.9);
      const bar = new THREE.Mesh(barGeo, cp.id === 0 ? startMat : gateMat);
      bar.position.set(0, 5.5, 0);

      const stripGeo = new THREE.BoxGeometry(CONFIG.track.roadWidth, 0.05, 2.2);
      const strip = new THREE.Mesh(stripGeo, cp.id === 0 ? startMat : gateMat);
      strip.position.set(0, 0.04, 0);

      gateGroup.add(leftP, rightP, bar, strip);
      this.group.add(gateGroup);
      this.checkpointGates.push(gateGroup);
    }

    // Center dashed stripe (simple instanced boxes for clarity)
    const dashGeo = new THREE.BoxGeometry(0.32, 0.03, 3.2);
    const dashMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const dashCount = Math.floor(n / 4);
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dashCount; i++) {
      const s = this.samples[i * 4];
      dummy.position.copy(s.pos).addScaledVector(s.normal, 0.04);
      dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z), 0);
      dummy.updateMatrix();
      dashes.setMatrixAt(i, dummy.matrix);
    }
    this.group.add(dashes);
  }

  createRibbonMesh(offsetLeft, offsetRight, yOffset, color, withUV) {
    const n = this.samples.length;
    const positions = new Float32Array((n + 1) * 2 * 3);
    const uvs = new Float32Array((n + 1) * 2 * 2);
    const indices = [];

    for (let i = 0; i <= n; i++) {
      const s = this.samples[i % n];
      const pL = s.pos.clone().addScaledVector(s.right, offsetLeft);
      const pR = s.pos.clone().addScaledVector(s.right, offsetRight);
      pL.y += yOffset;
      pR.y += yOffset;

      const idx = i * 2;
      positions[idx * 3] = pL.x;
      positions[idx * 3 + 1] = pL.y;
      positions[idx * 3 + 2] = pL.z;
      positions[(idx + 1) * 3] = pR.x;
      positions[(idx + 1) * 3 + 1] = pR.y;
      positions[(idx + 1) * 3 + 2] = pR.z;

      const vCoord = (i / n) * (this.totalLength / 12);
      uvs[idx * 2] = 0;
      uvs[idx * 2 + 1] = vCoord;
      uvs[(idx + 1) * 2] = 1;
      uvs[(idx + 1) * 2 + 1] = vCoord;

      if (i < n) {
        const a = idx;
        const b = idx + 1;
        const c = idx + 2;
        const d = idx + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (withUV) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    return new THREE.Mesh(geo, mat);
  }

  createWallMesh(offset, color) {
    const n = this.samples.length;
    const h = CONFIG.track.wallHeight;
    const positions = new Float32Array((n + 1) * 2 * 3);
    const indices = [];

    for (let i = 0; i <= n; i++) {
      const s = this.samples[i % n];
      const base = s.pos.clone().addScaledVector(s.right, offset);
      const top = base.clone().add(new THREE.Vector3(0, h, 0));

      const idx = i * 2;
      positions[idx * 3] = base.x;
      positions[idx * 3 + 1] = base.y - 0.2;
      positions[idx * 3 + 2] = base.z;
      positions[(idx + 1) * 3] = top.x;
      positions[(idx + 1) * 3 + 1] = top.y;
      positions[(idx + 1) * 3 + 2] = top.z;

      if (i < n) {
        const a = idx;
        const b = idx + 1;
        const c = idx + 2;
        const d = idx + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    return new THREE.Mesh(geo, mat);
  }

  getClosestSample(pos, hintIdx = -1) {
    const n = this.samples.length;
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIdx >= 0) {
      const window = 32;
      for (let d = -window; d <= window; d++) {
        const idx = (hintIdx + d + n) % n;
        const s = this.samples[idx];
        const dx = pos.x - s.pos.x;
        const dz = pos.z - s.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
      if (bestDistSq < 400) {
        return { sample: this.samples[bestIdx], distSq: bestDistSq };
      }
    }

    for (let i = 0; i < n; i++) {
      const s = this.samples[i];
      const dx = pos.x - s.pos.x;
      const dz = pos.z - s.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return { sample: this.samples[bestIdx], distSq: bestDistSq };
  }

  getSpawnTransform(gridIndex) {
    // Grid slots placed just behind finish line
    const row = Math.floor(gridIndex / 2);
    const col = gridIndex % 2 === 0 ? -1 : 1;
    const n = this.samples.length;
    const backSamples = Math.round(((10 + row * 9.5) / this.totalLength) * n);
    const idx = (n - backSamples) % n;
    const s = this.samples[idx];
    const lateral = col * 3.4;
    const pos = s.pos.clone().addScaledVector(s.right, lateral);
    const yaw = Math.atan2(s.tangent.x, s.tangent.z);
    return { pos, yaw, sampleIdx: idx };
  }
}
