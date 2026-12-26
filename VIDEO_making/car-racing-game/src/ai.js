import * as THREE from 'three';
import { CONFIG } from './config.js';

export function computeAIInput(car, player, allCars, track) {
  const samples = track.samples;
  const n = samples.length;

  // Lookahead point along track
  const lookDist = CONFIG.ai.lookAheadBase + car.speed * CONFIG.ai.lookAheadSpeedFactor;
  const stepSamples = Math.round((lookDist / track.totalLength) * n);
  const targetSample = samples[(car.sampleIdx + stepSamples) % n];

  // Dynamic lane avoidance if another car is directly ahead
  let desiredLane = car.laneOffset;
  for (const other of allCars) {
    if (other === car) continue;
    const toOther = new THREE.Vector3().subVectors(other.pos, car.pos);
    const dist = toOther.length();
    if (dist < 14) {
      const fwd = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
      const ahead = toOther.dot(fwd);
      if (ahead > 0 && ahead < 13) {
        const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
        const side = toOther.dot(right);
        if (Math.abs(side) < 3.2) {
          desiredLane += side >= 0 ? -3.4 : 3.4;
        }
      }
    }
  }
  const roadLim = CONFIG.track.roadWidth * 0.42;
  desiredLane = THREE.MathUtils.clamp(desiredLane, -roadLim, roadLim);

  const targetPos = targetSample.pos.clone().addScaledVector(targetSample.right, desiredLane);
  const toTarget = new THREE.Vector3().subVectors(targetPos, car.pos);
  const desiredYaw = Math.atan2(toTarget.x, toTarget.z);

  let angleDiff = desiredYaw - car.yaw;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  const steer = THREE.MathUtils.clamp(angleDiff * 2.2, -1, 1);

  // Corner curvature braking
  let maxCurv = 0;
  for (let i = 1; i <= 14; i++) {
    const s = samples[(car.sampleIdx + i * 2) % n];
    if (s.curvature > maxCurv) maxCurv = s.curvature;
  }

  // Rubber banding relative to player totalProgress
  const progressDelta = (player.totalProgress - car.totalProgress) * track.totalLength;
  const rbFactor = 1.0 + THREE.MathUtils.clamp(progressDelta / CONFIG.ai.rubberBandDist, -1, 1) * CONFIG.ai.rubberBandRange;

  // Give each rival slightly unique base pace
  const skillBase = 0.87 + (car.id % 3) * 0.03;
  const cornerSlow = Math.max(0.55, 1.0 - maxCurv * 6.5);
  const desiredSpeed = CONFIG.car.maxSpeed * skillBase * rbFactor * cornerSlow;

  let throttle = 0;
  let brake = 0;
  if (car.speed < desiredSpeed) throttle = 1;
  else if (car.speed > desiredSpeed + 7) brake = 0.7;

  const drift = Math.abs(angleDiff) > 0.42 && car.speed > 26;

  return { throttle, brake, steer, drift };
}
