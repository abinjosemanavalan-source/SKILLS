export class HudController {
  constructor() {
    this.elPos = document.getElementById('hud-pos');
    this.elLap = document.getElementById('hud-lap');
    this.elCpTimer = document.getElementById('hud-cp-timer');
    this.elTime = document.getElementById('hud-time');
    this.elBest = document.getElementById('hud-best');
    this.elFps = document.getElementById('hud-fps');
    this.elSpeed = document.getElementById('hud-speed');
    this.elBoostBar = document.getElementById('hud-boost-bar');
    this.elDriftLabel = document.getElementById('hud-drift-label');
    this.elWrongWay = document.getElementById('wrong-way');
    this.elBanner = document.getElementById('banner');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.resultsOverlay = document.getElementById('results-overlay');
    this.resultsTitle = document.getElementById('results-title');
    this.resultsSubtitle = document.getElementById('results-subtitle');
    this.resultsList = document.getElementById('results-list');
    this.bannerTimeout = null;
  }

  formatTime(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return '--:--.-';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
  }

  update({ player, rank, totalCars, totalLaps, cpTimer, raceTime, fps }) {
    const suffix = ['st', 'nd', 'rd', 'th'][Math.min(rank - 1, 3)];
    this.elPos.textContent = `${rank}${suffix} / ${totalCars}`;
    this.elLap.textContent = `${Math.min(player.lap, totalLaps)} / ${totalLaps}`;
    this.elCpTimer.textContent = `${Math.max(0, cpTimer).toFixed(1)}s`;
    this.elCpTimer.classList.toggle('timer-low', cpTimer < 7.0);

    this.elTime.textContent = this.formatTime(raceTime);
    this.elBest.textContent = this.formatTime(player.bestLapTime);
    this.elFps.textContent = `${Math.round(fps)}`;

    const kmh = Math.round(player.speed * 3.6);
    this.elSpeed.textContent = `${kmh}`;

    if (player.boostTimer > 0) {
      this.elBoostBar.style.width = `${Math.min(100, (player.boostTimer / 2.05) * 100)}%`;
      this.elDriftLabel.textContent = `BOOST TIER ${player.boostTier}!`;
    } else if (player.isDrifting) {
      this.elBoostBar.style.width = `${Math.min(100, (player.driftCharge / 1.65) * 100)}%`;
      this.elDriftLabel.textContent = player.driftCharge >= 0.45 ? 'RELEASE FOR BOOST!' : 'CHARGING DRIFT...';
    } else {
      this.elBoostBar.style.width = '0%';
      this.elDriftLabel.textContent = player.onIce ? 'ICE ZONE — LOW GRIP' : 'DRIFT BOOST';
    }

    this.elWrongWay.style.display = player.wrongWay ? 'block' : 'none';
  }

  showBanner(text, durationMs = 1100) {
    this.elBanner.textContent = text;
    this.elBanner.classList.add('visible');
    clearTimeout(this.bannerTimeout);
    if (durationMs > 0) {
      this.bannerTimeout = setTimeout(() => {
        this.elBanner.classList.remove('visible');
      }, durationMs);
    }
  }

  hideBanner() {
    clearTimeout(this.bannerTimeout);
    this.elBanner.classList.remove('visible');
  }

  setPaused(paused) {
    this.pauseOverlay.classList.toggle('visible', paused);
  }

  showResults({ failed, reason, standings, playerRank }) {
    this.resultsOverlay.classList.add('visible');
    if (failed) {
      this.resultsTitle.textContent = 'Race Failed — DNF';
      this.resultsSubtitle.textContent = reason || 'Checkpoint timer expired before completing 3 laps.';
    } else if (playerRank === 1) {
      this.resultsTitle.textContent = '1st Place — Victory!';
      this.resultsSubtitle.textContent = 'You conquered Apex Circuit and beat every rival.';
    } else {
      this.resultsTitle.textContent = `Finished ${playerRank}${['st', 'nd', 'rd', 'th'][playerRank - 1]}`;
      this.resultsSubtitle.textContent = 'Solid run! Hit clean drift boosts to take 1st place.';
    }

    this.resultsList.innerHTML = '';
    standings.forEach((car, idx) => {
      const row = document.createElement('div');
      row.className = `result-item${car.isPlayer ? ' player' : ''}`;
      const status = car.finished ? this.formatTime(car.finishTime) : `Lap ${car.lap}`;
      row.innerHTML = `<span>#${idx + 1} ${car.name}</span><span>${status}</span>`;
      this.resultsList.appendChild(row);
    });
  }

  hideResults() {
    this.resultsOverlay.classList.remove('visible');
  }
}
