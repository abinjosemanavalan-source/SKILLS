import * as THREE from 'three';
import { CONFIG } from './config.js';
import { RaceTrack } from './track.js';
import { createCarMesh } from './car.js';
import { createCarState, stepCarPhysics, resolveCarCollisions } from './physics.js';
import { computeAIInput } from './ai.js';
import { HudController } from './hud.js';

class RacingGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b5db);

    this.camera = new THREE.PerspectiveCamera(CONFIG.camera.baseFov, window.innerWidth / window.innerHeight, 0.3, 1800);
    this.camPos = new THREE.Vector3();
    this.camTarget = new THREE.Vector3();

    // Basic greybox lighting
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    this.sunLight.position.set(140, 220, 90);
    this.scene.add(this.hemiLight, this.sunLight);

    this.track = new RaceTrack(this.scene);
    this.hud = new HudController();

    this.keys = new Set();
    this.state = 'countdown'; // countdown | racing | paused | finished | failed
    this.countdownTimer = CONFIG.race.startSequenceSeconds;
    this.lastCountLabel = '';
    this.raceTime = 0;
    this.cpTimer = CONFIG.race.initialCountdownTimer;

    this.fps = 60;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.lastTime = performance.now();

    this.cars = [];
    this.player = null;
    this.initCars();
    this.bindEvents();
    this.snapCameraImmediate();

    // Expose debug handle for automated browser verification
    window.__GAME__ = this;

    requestAnimationFrame((t) => this.loop(t));
  }

  initCars() {
    for (const c of this.cars) {
      if (c.meshBundle) this.scene.remove(c.meshBundle.root);
    }
    this.cars = [];

    const specs = [
      { id: 0, name: 'APEX-01 (AI)', color: 0xef4444, isPlayer: false },
      { id: 1, name: 'VORTEX-02 (AI)', color: 0x3b82f6, isPlayer: false },
      { id: 2, name: 'SOLAR-03 (AI)', color: 0xf59e0b, isPlayer: false },
      { id: 3, name: 'YOU (PLAYER)', color: 0x10b981, isPlayer: true },
    ];

    specs.forEach((spec, idx) => {
      const spawn = this.track.getSpawnTransform(idx);
      const car = createCarState(spec.id, spec.name, spec.color, spec.isPlayer, spawn);
      car.meshBundle = createCarMesh(spec.color, spec.isPlayer);
      this.scene.add(car.meshBundle.root);
      car.meshBundle.root.position.copy(car.pos);
      car.meshBundle.root.rotation.y = car.yaw;
      this.cars.push(car);
      if (spec.isPlayer) this.player = car;
    });
  }

  restartRace() {
    this.initCars();
    this.state = 'countdown';
    this.countdownTimer = CONFIG.race.startSequenceSeconds;
    this.lastCountLabel = '';
    this.raceTime = 0;
    this.cpTimer = CONFIG.race.initialCountdownTimer;
    this.hud.setPaused(false);
    this.hud.hideResults();
    this.hud.hideBanner();
    this.snapCameraImmediate();
  }

  togglePause() {
    if (this.state === 'racing') {
      this.state = 'paused';
      this.hud.setPaused(true);
    } else if (this.state === 'paused') {
      this.state = 'racing';
      this.hud.setPaused(false);
      this.lastTime = performance.now();
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      if (e.code === 'KeyR') this.restartRace();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart-pause').addEventListener('click', () => this.restartRace());
    document.getElementById('btn-restart-results').addEventListener('click', () => this.restartRace());
  }

  getPlayerInput() {
    const throttle = (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ? 1 : 0;
    const brake = (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ? 1 : 0;
    const left = (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ? 1 : 0;
    const right = (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ? 1 : 0;
    const steer = left - right;
    const drift = this.keys.has('Space');
    return { throttle, brake, steer, drift };
  }

  snapCameraImmediate() {
    const p = this.player;
    const fwd = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    this.camPos.copy(p.pos).addScaledVector(fwd, -CONFIG.camera.distance).add(new THREE.Vector3(0, CONFIG.camera.height, 0));
    this.camTarget.copy(p.pos).addScaledVector(fwd, CONFIG.camera.lookAhead).add(new THREE.Vector3(0, 1.2, 0));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  updateCamera(dt) {
    const p = this.player;
    const fwd = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const desiredPos = p.pos.clone().addScaledVector(fwd, -CONFIG.camera.distance).add(new THREE.Vector3(0, CONFIG.camera.height, 0));
    const desiredTarget = p.pos.clone().addScaledVector(fwd, CONFIG.camera.lookAhead).add(new THREE.Vector3(0, 1.2, 0));

    this.camPos.lerp(desiredPos, 1 - Math.exp(-CONFIG.camera.positionLag * dt));
    this.camTarget.lerp(desiredTarget, 1 - Math.exp(-CONFIG.camera.targetLag * dt));

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  getStandings() {
    return [...this.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.0001), 0.05);

    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.4) {
      this.fps = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.state === 'countdown') {
      this.countdownTimer -= dt;
      const countNum = Math.ceil(this.countdownTimer);
      const label = countNum > 0 ? String(countNum) : 'GO!';
      if (label !== this.lastCountLabel) {
        this.lastCountLabel = label;
        this.hud.showBanner(label, 900);
      }
      if (this.countdownTimer <= 0) {
        this.state = 'racing';
        this.hud.showBanner('GO!', 800);
      }
      this.updateCamera(dt);
    } else if (this.state === 'racing') {
      this.raceTime += dt;
      this.cpTimer -= dt;

      if (this.cpTimer <= 0) {
        this.cpTimer = 0;
        this.state = 'failed';
        const standings = this.getStandings();
        const rank = standings.indexOf(this.player) + 1;
        this.hud.showResults({
          failed: true,
          reason: 'Checkpoint countdown hit zero!',
          standings,
          playerRank: rank,
        });
      } else {
        const events = {
          onCheckpoint: (car) => {
            if (car.isPlayer) {
              this.cpTimer = Math.min(CONFIG.race.maxCountdownTimer, this.cpTimer + CONFIG.race.checkpointBonusSeconds);
              this.hud.showBanner('+12.5s CHECKPOINT', 750);
            }
          },
          onLap: (car) => {
            if (car.isPlayer) this.hud.showBanner(`LAP ${car.lap} / ${CONFIG.race.totalLaps}`, 1100);
          },
          onFinish: (car) => {
            if (car.isPlayer) {
              this.state = 'finished';
              const standings = this.getStandings();
              const rank = standings.indexOf(this.player) + 1;
              this.hud.showResults({ failed: false, standings, playerRank: rank });
            }
          },
        };

        for (const car of this.cars) {
          const input = car.isPlayer
            ? this.getPlayerInput()
            : computeAIInput(car, this.player, this.cars, this.track);
          stepCarPhysics(car, input, this.track, dt, this.raceTime, events);
        }

        resolveCarCollisions(this.cars, events);
        this.updateCamera(dt);
      }
    } else if (this.state === 'finished' || this.state === 'failed') {
      for (const car of this.cars) {
        stepCarPhysics(car, { throttle: 0, brake: 0, steer: 0, drift: false }, this.track, dt, this.raceTime);
      }
      this.updateCamera(dt);
    }

    const standings = this.getStandings();
    const playerRank = standings.indexOf(this.player) + 1;
    this.hud.update({
      player: this.player,
      rank: playerRank,
      totalCars: this.cars.length,
      totalLaps: CONFIG.race.totalLaps,
      cpTimer: this.cpTimer,
      raceTime: this.raceTime,
      fps: this.fps,
    });

    this.renderer.render(this.scene, this.camera);
  }
}

new RacingGame();
