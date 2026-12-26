import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createCarState(id, name, color, isPlayer, spawn) {
  return {
    id,
    name,
    color,
    isPlayer,
    pos: spawn.pos.clone(),
    vel: new THREE.Vector3(),
    yaw: spawn.yaw,
    steerVisual: 0,
    driftVisualAngle: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    sampleIdx: spawn.sampleIdx,
    progress: 0,
    lap: 1,
    nextCheckpoint: 1, // crossed start at grid, next is cp 1
    finished: false,
    finishTime: 0,
    lapStartTime: 0,
    bestLapTime: Infinity,
    totalProgress: 0,
    isDrifting: false,
    driftDir: 0,
    driftCharge: 0,
    boostTimer: 0,
    boostTier: 0,
    boostsEarned: 0,
    onRoad: true,
    onIce: false,
    wrongWay: false,
    wallImpact: 0,
    laneOffset: (id - 1.5) * 2.2,
    speed: 0,
    meshBundle: null,
  };
}

export function stepCarPhysics(car, input, track, dt, raceTime, events) {
  const c = CONFIG.car;
  car.wallImpact = Math.max(0, car.wallImpact - dt * 4.0);

  if (car.finished) {
    // Gentle coast after finish
    car.vel.multiplyScalar(Math.max(0, 1 - 1.8 * dt));
    car.pos.addScaledVector(car.vel, dt);
    snapCarToTrackGround(car, track);
    syncCarMesh(car, dt);
    return;
  }

  const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
  const right = new THREE.Vector3(forward.z, 0, -forward.x);

  let vFwd = car.vel.dot(forward);
  let vLat = car.vel.dot(right);

  // Boost countdown
  if (car.boostTimer > 0) {
    car.boostTimer = Math.max(0, car.boostTimer - dt);
    if (car.boostTimer === 0) car.boostTier = 0;
  }

  const boosting = car.boostTimer > 0;
  const maxSpdBase = boosting ? c.boostMaxSpeed : c.maxSpeed;
  const maxSpd = car.onRoad ? maxSpdBase : maxSpdBase * c.offroadMaxSpeedFactor;

  // Throttle & brake
  const throttle = input.throttle;
  const brake = input.brake;
  const steer = input.steer;

  if (throttle > 0) {
    const accelForce = boosting ? c.boostAccel : c.accel;
    vFwd += throttle * accelForce * dt;
  }
  if (brake > 0) {
    if (vFwd > 1.5) {
      vFwd -= brake * c.brakeDecel * dt;
    } else {
      vFwd -= brake * (c.accel * 0.6) * dt;
    }
  }

  // Rolling drag + off-road penalty
  const drag = c.coastDrag * (car.onRoad ? 1.0 : c.offroadDragMult);
  vFwd -= vFwd * drag * dt;
  vFwd = THREE.MathUtils.clamp(vFwd, -c.reverseMaxSpeed, maxSpd);

  // Drift handling: separate forward vs lateral grip + boost reward
  const wantsDrift = input.drift && Math.abs(vFwd) > c.driftMinSpeed && Math.abs(steer) > c.driftMinSteer;
  if (wantsDrift && !car.isDrifting) {
    car.isDrifting = true;
    car.driftDir = Math.sign(steer);
  } else if (!input.drift && car.isDrifting) {
    // Release drift -> check boost reward
    let tier = 0;
    if (car.driftCharge >= c.driftTier3) tier = 3;
    else if (car.driftCharge >= c.driftTier2) tier = 2;
    else if (car.driftCharge >= c.driftTier1) tier = 1;

    if (tier > 0) {
      car.boostTier = tier;
      car.boostTimer = c.boostDurations[tier];
      car.boostsEarned += 1;
      vFwd = Math.max(vFwd, c.maxSpeed * 0.92);
      if (events?.onBoost) events.onBoost(car, tier);
    }
    car.isDrifting = false;
    car.driftDir = 0;
    car.driftCharge = 0;
  }

  // Steering angular velocity
  const speedRatio = THREE.MathUtils.clamp(Math.abs(vFwd) / 14.0, 0, 1);
  const reverseSign = vFwd >= -0.5 ? 1 : -1;
  const turnMult = car.isDrifting ? c.driftSteerMult : 1.0;
  const yawRate = steer * c.steerRate * turnMult * speedRatio * reverseSign;
  car.yaw += yawRate * dt;

  // Drift charge buildup
  if (car.isDrifting) {
    const slipBonus = 1.0 + Math.min(0.6, Math.abs(vLat) * 0.04);
    car.driftCharge = Math.min(c.driftTier3 + 0.2, car.driftCharge + dt * slipBonus);
  }

  // Lateral grip (normal vs drift vs ice)
  let latGrip = c.lateralGrip;
  if (car.onIce) latGrip = c.iceLateralGrip;
  else if (car.isDrifting) latGrip = c.driftLateralGrip;

  // While drifting, slight outward slide injection makes drifts feel snappy
  if (car.isDrifting) {
    vLat += steer * 6.5 * dt;
  }
  vLat *= Math.exp(-latGrip * dt);

  // Reconstruct world velocity using updated yaw
  const newFwd = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
  const newRight = new THREE.Vector3(newFwd.z, 0, -newFwd.x);
  car.vel.copy(newFwd).multiplyScalar(vFwd).addScaledVector(newRight, vLat);
  car.speed = Math.hypot(car.vel.x, car.vel.z);

  // Integrate XZ
  car.pos.addScaledVector(car.vel, dt);

  // Track proximity, wall collision, surface & checkpoints
  const { sample } = track.getClosestSample(car.pos, car.sampleIdx);
  car.sampleIdx = sample.index;

  const offsetVec = new THREE.Vector3().subVectors(car.pos, sample.pos);
  const lateral = offsetVec.dot(sample.right);

  const roadHalf = CONFIG.track.roadWidth * 0.5;
  const wallHalf = roadHalf + CONFIG.track.shoulderWidth - c.width * 0.5;

  car.onRoad = Math.abs(lateral) <= roadHalf + 0.6;
  car.onIce = sample.isIceZone && (lateral > -roadHalf * 0.2);

  if (Math.abs(lateral) > wallHalf) {
    const sign = Math.sign(lateral);
    const excess = Math.abs(lateral) - wallHalf;
    car.pos.addScaledVector(sample.right, -sign * excess);

    const outVel = car.vel.dot(sample.right) * sign;
    if (outVel > 0) {
      car.vel.addScaledVector(sample.right, -sign * outVel * (1 + c.wallRestitution));
      car.vel.multiplyScalar(c.wallSpeedKeep);
      car.wallImpact = Math.min(1, outVel / 18.0);
      if (outVel > 6 && events?.onWallHit) events.onWallHit(car, car.wallImpact);
    }
  }

  // Ground Y alignment
  snapCarToTrackGround(car, track, sample);

  // Wrong-way check
  car.wrongWay = car.speed > 5 && newFwd.dot(sample.tangent) < -0.38;

  // Lap & Checkpoint progression
  const prevProgress = car.progress;
  car.progress = sample.t;

  const targetCp = track.checkpoints[car.nextCheckpoint];
  const distToCp = car.pos.distanceTo(targetCp.pos);
  const latToCp = Math.abs(new THREE.Vector3().subVectors(car.pos, targetCp.pos).dot(targetCp.tangent));

  if (distToCp < roadHalf + 6.5 && latToCp < 8.5) {
    const passedId = car.nextCheckpoint;
    car.nextCheckpoint = (car.nextCheckpoint + 1) % CONFIG.race.checkpointCount;

    if (events?.onCheckpoint) events.onCheckpoint(car, passedId);

    // Completed a lap when crossing checkpoint 0 after passing all others
    if (passedId === 0) {
      const lapDuration = raceTime - car.lapStartTime;
      if (lapDuration > 5 && lapDuration < car.bestLapTime) {
        car.bestLapTime = lapDuration;
      }
      car.lapStartTime = raceTime;

      if (car.lap >= CONFIG.race.totalLaps) {
        car.finished = true;
        car.finishTime = raceTime;
        if (events?.onFinish) events.onFinish(car);
      } else {
        car.lap += 1;
        if (events?.onLap) events.onLap(car);
      }
    }
  }

  // Smooth totalProgress for standings (handle wrap cleanly)
  const expectedSector = (car.nextCheckpoint === 0 ? CONFIG.race.checkpointCount : car.nextCheckpoint) / CONFIG.race.checkpointCount;
  let adjustedProg = car.progress;
  if (car.nextCheckpoint === 1 && adjustedProg > 0.8) adjustedProg -= 1;
  if (car.nextCheckpoint === 0 && adjustedProg < 0.2 && prevProgress > 0.7) adjustedProg += 1;
  car.totalProgress = car.finished
    ? CONFIG.race.totalLaps + 10 - car.finishTime * 0.001
    : (car.lap - 1) + THREE.MathUtils.clamp(adjustedProg, -0.2, 1.05);

  // Visual body lean & wheel turn
  car.steerVisual = THREE.MathUtils.lerp(car.steerVisual, steer * 0.42, 12 * dt);
  const targetDriftVis = car.isDrifting ? Math.sign(steer || car.driftDir) * 0.22 : 0;
  car.driftVisualAngle = THREE.MathUtils.lerp(car.driftVisualAngle, targetDriftVis, 9 * dt);
  const targetRoll = THREE.MathUtils.clamp(-steer * (car.speed / c.maxSpeed) * 0.09, -0.1, 0.1);
  car.bodyRoll = THREE.MathUtils.lerp(car.bodyRoll, targetRoll, 10 * dt);
  const targetPitch = (throttle - brake) * -0.035;
  car.bodyPitch = THREE.MathUtils.lerp(car.bodyPitch, targetPitch, 10 * dt);

  syncCarMesh(car, dt);
}

function snapCarToTrackGround(car, track, sampleOpt = null) {
  const sample = sampleOpt || track.getClosestSample(car.pos, car.sampleIdx).sample;
  car.pos.y = sample.pos.y + 0.02;
}

export function resolveCarCollisions(cars, events) {
  const minDist = CONFIG.car.collisionRadius * 2;
  const minDistSq = minDist * minDist;

  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.pos.x - a.pos.x;
      const dz = b.pos.z - a.pos.z;
      const d2 = dx * dx + dz * dz;

      if (d2 > 0.0001 && d2 < minDistSq) {
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minDist - d) * 0.5;

        a.pos.x -= nx * overlap;
        a.pos.z -= nz * overlap;
        b.pos.x += nx * overlap;
        b.pos.z += nz * overlap;

        const rvx = b.vel.x - a.vel.x;
        const rvz = b.vel.z - a.vel.z;
        const relNormal = rvx * nx + rvz * nz;

        if (relNormal < 0) {
          const impulse = -0.65 * relNormal;
          a.vel.x -= nx * impulse;
          a.vel.z -= nz * impulse;
          b.vel.x += nx * impulse;
          b.vel.z += nz * impulse;

          const impact = Math.min(1, Math.abs(relNormal) / 20);
          if (a.isPlayer) a.wallImpact = Math.max(a.wallImpact, impact);
          if (b.isPlayer) b.wallImpact = Math.max(b.wallImpact, impact);
          if (impact > 0.25 && events?.onCarHit) events.onCarHit(a, b, impact);
        }
      }
    }
  }
}

export function syncCarMesh(car, dt) {
  const m = car.meshBundle;
  if (!m) return;
  m.root.position.copy(car.pos);
  m.root.rotation.y = car.yaw + car.driftVisualAngle;
  m.bodyGroup.rotation.z = car.bodyRoll;
  m.bodyGroup.rotation.x = car.bodyPitch;

  // Spin wheels & steer front two
  const spin = car.speed * dt * 2.6;
  for (let i = 0; i < m.wheels.length; i++) {
    if (i < 2) m.wheels[i].pivot.rotation.y = car.steerVisual;
    m.wheels[i].mesh.rotation.x += spin;
  }
}
