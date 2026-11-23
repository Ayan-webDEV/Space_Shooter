// Canvas 2D Arcade Space Combat Engine (Enhanced AAA Visuals & Vector Renderer)
// Features 60 FPS physics loop, procedural warship & enemy rendering,
// dynamic nebulae/planetary background, screen shake, and floating combat telemetry.

import { sound } from '../audio/audioManager.js';
import { drawWarship, drawEnemyShip } from './shipRenderer.js';
import { EnvironmentRenderer } from './environmentRenderer.js';

export class GameEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    this.shipData = options.shipData;
    this.missionData = options.missionData;
    this.bossData = options.bossData || null;
    this.callbacks = options.callbacks || {};

    // Game loop state
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.animationFrameId = null;

    // Combat telemetry
    this.startTime = Date.now();
    this.duration = 0;
    this.score = 0;
    this.enemiesDefeated = 0;
    this.bossesDefeated = 0;
    this.damageTaken = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.powerUpsUsed = [];

    // Entities
    this.player = null;
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.enemies = [];
    this.boss = null;
    this.pickups = [];
    this.particles = [];
    this.shockwaves = [];

    // Cosmic Environment Renderer (Stars, Nebulae, Planets, Asteroids, Floating Text, Screen Shake)
    this.env = new EnvironmentRenderer(this.width, this.height);

    // Waves
    this.currentWaveIdx = 0;
    this.waveSpawnTimer = 0;
    this.waveEnemiesRemaining = [];
    this.isWaveSpawning = false;
    this.bossActive = false;
    this.bossDefeatedFlag = false;

    // Controls
    this.keys = {};
    this.touchControl = { active: false, targetX: 0, targetY: 0 };
    this.autoFire = true;

    // Power-up Active Timers
    this.activePowerUps = {
      shield: 0,
      rapidFire: 0,
      spreadShot: 0,
      overdrive: 0,
      warpInvuln: 0
    };

    this.initPlayer();
    this.setupListeners();
  }

  initPlayer() {
    const stats = this.shipData?.stats || {
      speed: 380,
      maxHealth: 100,
      shieldCapacity: 50,
      weaponDamage: 25,
      fireRate: 0.18
    };

    const upgrades = this.shipData?.currentUpgrades || {};
    const dmgBonus = (upgrades.weaponDamage || 1) * 6;
    const hpBonus = (upgrades.maxHealth || 1) * 25;
    const speedBonus = (upgrades.movementSpeed || 1) * 20;
    const shieldBonus = (upgrades.shieldCapacity || 1) * 15;
    const fireRateReduction = (upgrades.fireRate || 1) * 0.018;

    this.player = {
      shipType: this.shipData?.id || 'interceptor',
      x: this.width / 2,
      y: this.height - 110,
      width: 66,
      height: 72,
      speed: stats.speed + speedBonus,
      maxHealth: stats.maxHealth + hpBonus,
      health: stats.maxHealth + hpBonus,
      maxShield: stats.shieldCapacity + shieldBonus,
      shield: stats.shieldCapacity + shieldBonus,
      weaponDamage: stats.weaponDamage + dmgBonus,
      baseFireRate: Math.max(0.08, stats.fireRate - fireRateReduction),
      fireCooldown: 0,
      invulnerableTimer: 1.5,
      bankAngle: 0,
      targetBank: 0,
      isFiring: false,
      firingTimer: 0,
      color: this.shipData?.visuals?.primaryColor || '#00f0ff',
      accentColor: this.shipData?.visuals?.accentColor || '#38bdf8',
      engineColor: this.shipData?.visuals?.engineGlow || '#0284c7'
    };
  }

  setupListeners() {
    this.handleKeyDown = (e) => {
      this.keys[e.key] = true;
      if (e.key === 'p' || e.key === 'P') {
        this.togglePause();
      }
    };
    this.handleKeyUp = (e) => {
      this.keys[e.key] = false;
    };

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    // Touch controls for mobile with canvas-relative coordinates
    this.handleTouchStart = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const touch = e.touches[0];
      this.touchControl.active = true;
      this.touchControl.targetX = (touch.clientX - rect.left) * (this.width / rect.width);
      this.touchControl.targetY = (touch.clientY - rect.top) * (this.height / rect.height) - 40; // Offset above thumb
    };

    this.handleTouchMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const touch = e.touches[0];
      this.touchControl.active = true;
      this.touchControl.targetX = (touch.clientX - rect.left) * (this.width / rect.width);
      this.touchControl.targetY = (touch.clientY - rect.top) * (this.height / rect.height) - 40;
    };

    this.handleTouchEnd = () => {
      this.touchControl.active = false;
    };

    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this.handleTouchEnd, { passive: true });
  }

  start() {
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.loadWave(0);
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.removeEventListener('touchstart', this.handleTouchStart);
      this.canvas.removeEventListener('touchmove', this.handleTouchMove);
      this.canvas.removeEventListener('touchend', this.handleTouchEnd);
    }
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    if (this.callbacks.onPauseState) {
      this.callbacks.onPauseState(this.isPaused);
    }
  }

  loadWave(idx) {
    if (!this.missionData?.waves || idx >= this.missionData.waves.length) {
      if (this.bossData && !this.bossActive && !this.bossDefeatedFlag) {
        this.spawnBoss();
      } else if (this.enemies.length === 0 && !this.boss) {
        this.triggerVictory();
      }
      return;
    }

    this.currentWaveIdx = idx;
    const wave = this.missionData.waves[idx];
    this.waveEnemiesRemaining = [];

    // Announce Wave in combat canvas
    this.env.addFloatingText(`WAVE ${idx + 1}`, this.width / 2, this.height * 0.35, '#00f0ff', 24);

    wave.enemies.forEach(group => {
      for (let i = 0; i < group.count; i++) {
        this.waveEnemiesRemaining.push({
          type: group.type,
          delay: i * (group.spawnInterval || 1.1)
        });
      }
    });

    this.waveSpawnTimer = 0;
    this.isWaveSpawning = true;

    if (this.callbacks.onWaveUpdate) {
      this.callbacks.onWaveUpdate({
        currentWave: idx + 1,
        totalWaves: this.missionData.waves.length
      });
    }
  }

  spawnEnemy(type) {
    const types = {
      scout: {
        width: 36, height: 38, hp: 50, speed: 155, color: '#38bdf8',
        fireRate: 2.0, score: 50, shootPattern: 'straight'
      },
      interceptor: {
        width: 42, height: 44, hp: 85, speed: 210, color: '#f43f5e',
        fireRate: 1.5, score: 90, shootPattern: 'aimed'
      },
      armored_cruiser: {
        width: 62, height: 58, hp: 260, speed: 95, color: '#eab308',
        fireRate: 2.2, score: 180, shootPattern: 'heavy_dual'
      },
      gunship: {
        width: 52, height: 54, hp: 160, speed: 120, color: '#a855f7',
        fireRate: 1.8, score: 150, shootPattern: 'burst'
      },
      elite: {
        width: 66, height: 64, hp: 420, speed: 140, color: '#ec4899',
        fireRate: 1.3, score: 350, shootPattern: 'spiral_elite'
      }
    };

    const cfg = types[type] || types.scout;
    const enemy = {
      type,
      x: Math.random() * (this.width - 100) + 50,
      y: -60,
      width: cfg.width,
      height: cfg.height,
      maxHp: cfg.hp,
      hp: cfg.hp,
      speed: cfg.speed,
      color: cfg.color,
      fireRate: cfg.fireRate,
      fireCooldown: Math.random() * 1.2,
      shootPattern: cfg.shootPattern,
      score: cfg.score,
      age: 0,
      initialX: Math.random() * (this.width - 100) + 50
    };

    this.enemies.push(enemy);
  }

  spawnBoss() {
    this.bossActive = true;
    const b = this.bossData;
    this.boss = {
      id: b.id,
      name: b.name,
      x: this.width / 2,
      y: -140,
      targetY: 140,
      width: b.visuals?.width || 160,
      height: b.visuals?.height || 100,
      maxHp: b.maxHealth,
      hp: b.maxHealth,
      color: b.visuals?.hullColor || '#475569',
      accentColor: b.visuals?.accentColor || '#ef4444',
      coreGlow: b.visuals?.coreGlow || '#f97316',
      phases: b.phases || [],
      currentPhaseIdx: 0,
      attackCooldown: 2.0,
      telegraphTimer: 0,
      isTelegraphing: false,
      age: 0
    };

    sound.playExplosion(true);
    this.env.triggerScreenShake(14);
    this.env.addFloatingText('WARNING: BOSS CONTACT', this.width / 2, this.height * 0.4, '#ef4444', 22);
  }

  // --- POWER-UP EXECUTION ---
  activatePowerUp(powerUpId) {
    this.powerUpsUsed.push({ id: powerUpId, timestamp: Date.now() });

    switch (powerUpId) {
      case 'shield_pulse':
        this.activePowerUps.shield = 6.0;
        sound.playShield();
        this.env.addFloatingText('SHIELD OVERCHARGE', this.player.x, this.player.y - 40, '#00f0ff', 16);
        break;

      case 'rapid_fire':
        this.activePowerUps.rapidFire = 8.0;
        sound.playPowerUp();
        this.env.addFloatingText('RAPID CANNONS', this.player.x, this.player.y - 40, '#facc15', 16);
        break;

      case 'spread_shot':
        this.activePowerUps.spreadShot = 10.0;
        sound.playPowerUp();
        this.env.addFloatingText('5-WAY SPREAD', this.player.x, this.player.y - 40, '#38bdf8', 16);
        break;

      case 'homing_missiles':
        sound.playPowerUp();
        this.fireHomingSalvo();
        this.env.addFloatingText('HOMING SALVO', this.player.x, this.player.y - 40, '#f97316', 16);
        break;

      case 'emp_blast':
        sound.playExplosion(true);
        this.env.triggerScreenShake(15);
        this.shockwaves.push({
          x: this.player.x,
          y: this.player.y,
          radius: 10,
          maxRadius: Math.max(this.width, this.height),
          color: '#a855f7',
          alpha: 1.0,
          speed: 900
        });
        this.enemyProjectiles = [];
        this.enemies.forEach(e => {
          e.hp -= 150;
          this.createExplosion(e.x, e.y, 14, '#a855f7');
        });
        if (this.boss) this.boss.hp -= 200;
        this.env.addFloatingText('EMP DETONATED', this.width / 2, this.height * 0.5, '#a855f7', 22);
        break;

      case 'repair_drone':
        sound.playPickup();
        if (this.player) {
          this.player.health = Math.min(this.player.maxHealth, this.player.health + 60);
          this.createExplosion(this.player.x, this.player.y, 15, '#10b981');
          this.env.addFloatingText('+60 REPAIR', this.player.x, this.player.y - 40, '#10b981', 16);
        }
        break;

      case 'overdrive':
        this.activePowerUps.overdrive = 7.0;
        sound.playPowerUp();
        this.env.triggerScreenShake(8);
        this.env.addFloatingText('HYPER OVERDRIVE', this.player.x, this.player.y - 40, '#f43f5e', 18);
        break;

      case 'emergency_warp':
        sound.playShield();
        if (this.player) {
          this.createExplosion(this.player.x, this.player.y, 30, '#00f0ff');
          this.player.x = this.width / 2;
          this.player.y = this.height - 120;
          this.activePowerUps.warpInvuln = 2.5;
          this.createExplosion(this.player.x, this.player.y, 30, '#f59e0b');
          this.env.addFloatingText('TACTICAL WARP', this.player.x, this.player.y - 40, '#38bdf8', 18);
        }
        break;
    }
  }

  fireHomingSalvo() {
    const missileCount = 6;
    for (let i = 0; i < missileCount; i++) {
      const angle = (-Math.PI / 2) + ((i - (missileCount - 1) / 2) * 0.35);
      this.playerProjectiles.push({
        x: this.player.x,
        y: this.player.y - 20,
        vx: Math.cos(angle) * 320,
        vy: Math.sin(angle) * 320,
        damage: 90,
        isHoming: true,
        target: this.findHomingTarget(),
        lifetime: 3.5,
        color: '#f97316'
      });
    }
  }

  findHomingTarget() {
    if (this.boss) return this.boss;
    if (this.enemies.length > 0) {
      return this.enemies[Math.floor(Math.random() * this.enemies.length)];
    }
    return null;
  }

  revivePlayer() {
    if (!this.player) return;
    this.player.health = this.player.maxHealth;
    this.player.shield = this.player.maxShield;
    this.player.invulnerableTimer = 3.0;
    this.enemyProjectiles = [];
    this.createExplosion(this.player.x, this.player.y, 35, '#00f0ff');
    this.env.triggerScreenShake(10);
    this.env.addFloatingText('WARSHIP REVIVED', this.player.x, this.player.y - 40, '#00f0ff', 20);
    sound.playShield();
  }

  // --- GAME UPDATE & LOOP ---
  loop(currentTime) {
    if (!this.isRunning) return;

    const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.update(dt);
    }
    this.render();

    this.animationFrameId = requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    this.duration += dt;

    // Update active powerup timers
    for (const key in this.activePowerUps) {
      if (this.activePowerUps[key] > 0) {
        this.activePowerUps[key] = Math.max(0, this.activePowerUps[key] - dt);
      }
    }

    // Environmental drift & speed multiplier (surges during overdrive)
    const envSpeedMultiplier = this.activePowerUps.overdrive > 0 ? 2.2 : 1.0;
    this.env.update(dt, envSpeedMultiplier);

    this.updatePlayer(dt);
    this.updateWaves(dt);
    this.updateBoss(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateShockwaves(dt);
    this.checkCollisions();
  }

  updatePlayer(dt) {
    if (!this.player) return;

    if (this.player.invulnerableTimer > 0) {
      this.player.invulnerableTimer -= dt;
    }

    // Firing flash timer decay
    if (this.player.firingTimer > 0) {
      this.player.firingTimer -= dt;
      if (this.player.firingTimer <= 0) this.player.isFiring = false;
    }

    // Shield passive regeneration
    if (this.player.shield < this.player.maxShield && this.player.invulnerableTimer <= 0) {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + dt * 4.5);
    }

    // Dynamic Bank Angle & Steering
    let dx = 0;
    let dy = 0;
    const speed = this.player.speed * (this.activePowerUps.overdrive > 0 ? 1.35 : 1.0);

    if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) dx += 1;
    if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) dy -= 1;
    if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) dy += 1;

    // Mobile touch target steering with smooth approach
    if (this.touchControl.active) {
      const diffX = this.touchControl.targetX - this.player.x;
      const diffY = this.touchControl.targetY - this.player.y;
      const dist = Math.hypot(diffX, diffY);
      if (dist > 6) {
        dx = diffX / dist;
        dy = diffY / dist;
      }
    }

    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    // Smooth banking interpolation
    const targetBank = dx < 0 ? -0.22 : (dx > 0 ? 0.22 : 0);
    this.player.bankAngle += (targetBank - this.player.bankAngle) * Math.min(1.0, 14 * dt);

    this.player.x = Math.max(38, Math.min(this.width - 38, this.player.x + dx * speed * dt));
    this.player.y = Math.max(55, Math.min(this.height - 45, this.player.y + dy * speed * dt));

    // Exhaust Spark Particles
    if (Math.random() < 0.65) {
      this.particles.push({
        x: this.player.x + (Math.random() * 14 - 7),
        y: this.player.y + 32,
        vx: (Math.random() * 30 - 15),
        vy: Math.random() * 90 + 120,
        radius: Math.random() * 3 + 1,
        color: this.player.engineColor,
        alpha: 0.85,
        decay: 3.8
      });
    }

    // Auto-fire or key-fire
    this.player.fireCooldown -= dt;
    const shouldFire = this.autoFire || this.keys[' '] || this.keys['Spacebar'];
    const currentRate = this.activePowerUps.rapidFire > 0
      ? this.player.baseFireRate * 0.45
      : this.player.baseFireRate;

    if (shouldFire && this.player.fireCooldown <= 0) {
      this.firePlayerWeapons();
      this.player.fireCooldown = currentRate;
    }
  }

  firePlayerWeapons() {
    this.shotsFired++;
    this.player.isFiring = true;
    this.player.firingTimer = 0.08;
    const dmg = this.player.weaponDamage * (this.activePowerUps.overdrive > 0 ? 1.5 : 1.0);

    if (this.activePowerUps.spreadShot > 0) {
      // 5-way High-Energy Spread
      sound.playShoot('laser');
      [-0.32, -0.16, 0, 0.16, 0.32].forEach(ang => {
        this.playerProjectiles.push({
          x: this.player.x,
          y: this.player.y - 24,
          vx: Math.sin(ang) * 650,
          vy: -Math.cos(ang) * 650,
          damage: dmg * 0.85,
          color: '#00f0ff',
          radius: 4.5,
          length: 20,
          isLaser: true
        });
      });
    } else {
      // Dual Wing-Mounted Plasma Cannons
      sound.playShoot('default');
      const wingOffset = 28 * Math.cos(this.player.bankAngle);
      [-wingOffset, wingOffset].forEach(ox => {
        this.playerProjectiles.push({
          x: this.player.x + ox,
          y: this.player.y - 20,
          vx: Math.sin(this.player.bankAngle) * 40,
          vy: -720,
          damage: dmg,
          color: this.player.color,
          radius: 4,
          length: 24,
          isLaser: true
        });
      });
    }
  }

  updateWaves(dt) {
    if (!this.isWaveSpawning) return;

    this.waveSpawnTimer += dt;
    const remaining = [];

    this.waveEnemiesRemaining.forEach(item => {
      if (this.waveSpawnTimer >= item.delay) {
        this.spawnEnemy(item.type);
      } else {
        remaining.push(item);
      }
    });

    this.waveEnemiesRemaining = remaining;
    if (this.waveEnemiesRemaining.length === 0) {
      this.isWaveSpawning = false;
    }
  }

  updateEnemies(dt) {
    const surviving = [];

    this.enemies.forEach(e => {
      e.age += dt;

      // Realistic tactical maneuvers
      if (e.type === 'interceptor') {
        e.y += e.speed * dt;
        e.x = e.initialX + Math.sin(e.age * 3.8) * 65;
      } else if (e.type === 'gunship') {
        if (e.y < 160) {
          e.y += e.speed * dt;
        } else {
          e.x += Math.sin(e.age * 2.2) * 85 * dt;
        }
      } else if (e.type === 'elite') {
        if (e.y < 150) {
          e.y += e.speed * dt;
        } else {
          e.x = (this.width / 2) + Math.cos(e.age * 1.6) * 150;
        }
      } else {
        e.y += e.speed * dt;
      }

      // Hostile Firing
      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0 && e.y > 0 && e.y < this.height - 80) {
        this.fireEnemyWeapon(e);
        e.fireCooldown = e.fireRate;
      }

      // Check off-screen
      if (e.y < this.height + 70 && e.hp > 0) {
        surviving.push(e);
      }
    });

    this.enemies = surviving;

    // Check wave completion
    if (this.enemies.length === 0 && !this.isWaveSpawning && !this.bossActive) {
      this.loadWave(this.currentWaveIdx + 1);
    }
  }

  fireEnemyWeapon(e) {
    if (e.shootPattern === 'aimed') {
      const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      this.enemyProjectiles.push({
        x: e.x,
        y: e.y + 18,
        vx: Math.cos(angle) * 280,
        vy: Math.sin(angle) * 280,
        damage: 18,
        color: '#f43f5e',
        radius: 4.5
      });
    } else if (e.shootPattern === 'heavy_dual') {
      [-12, 12].forEach(ox => {
        this.enemyProjectiles.push({
          x: e.x + ox,
          y: e.y + 22,
          vx: 0,
          vy: 260,
          damage: 26,
          color: '#eab308',
          radius: 5.5
        });
      });
    } else if (e.shootPattern === 'spiral_elite') {
      [-0.32, 0, 0.32].forEach(ang => {
        this.enemyProjectiles.push({
          x: e.x,
          y: e.y + 22,
          vx: Math.sin(ang) * 240,
          vy: Math.cos(ang) * 240,
          damage: 24,
          color: '#ec4899',
          radius: 5
        });
      });
    } else {
      this.enemyProjectiles.push({
        x: e.x,
        y: e.y + 18,
        vx: 0,
        vy: 240,
        damage: 14,
        color: '#38bdf8',
        radius: 4
      });
    }
  }

  updateBoss(dt) {
    if (!this.boss) return;

    this.boss.age += dt;

    if (this.boss.y < this.boss.targetY) {
      this.boss.y += 65 * dt;
      return;
    }

    const hpRatio = this.boss.hp / this.boss.maxHp;
    const currentPhase = this.boss.phases.find(p => hpRatio <= p.healthThreshold) || this.boss.phases[0];

    // Lateral sway
    this.boss.x = (this.width / 2) + Math.sin(this.boss.age * 0.95) * 130;

    // Telegraphing warning before heavy attack
    this.boss.attackCooldown -= dt;
    if (this.boss.attackCooldown <= 0.8 && !this.boss.isTelegraphing) {
      this.boss.isTelegraphing = true;
    }

    if (this.boss.attackCooldown <= 0) {
      this.fireBossAttack(currentPhase);
      this.boss.attackCooldown = currentPhase.attackInterval || 2.0;
      this.boss.isTelegraphing = false;
    }
  }

  fireBossAttack(phase) {
    sound.playExplosion(false);
    this.env.triggerScreenShake(8);
    const count = phase.projectileCount || 8;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI / count) * i + Math.sin(this.boss.age * 2) * 0.5;
      this.enemyProjectiles.push({
        x: this.boss.x,
        y: this.boss.y + 40,
        vx: Math.cos(angle) * 250,
        vy: Math.sin(angle) * 250,
        damage: 30,
        color: this.boss.accentColor,
        radius: 6.5
      });
    }
  }

  updateProjectiles(dt) {
    // Player Projectiles
    const nextPlayerProjectiles = [];
    this.playerProjectiles.forEach(p => {
      if (p.isHoming && p.target && p.target.hp > 0) {
        const dx = p.target.x - p.x;
        const dy = p.target.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          p.vx += (dx / dist) * 850 * dt;
          p.vy += (dy / dist) * 850 * dt;
        }

        // Homing missile exhaust trail
        if (Math.random() < 0.7) {
          this.particles.push({
            x: p.x,
            y: p.y + 4,
            vx: (Math.random() - 0.5) * 20,
            vy: 40,
            radius: 2,
            color: '#f97316',
            alpha: 0.7,
            decay: 4.0
          });
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y > -30 && p.y < this.height + 30 && p.x > -30 && p.x < this.width + 30) {
        nextPlayerProjectiles.push(p);
      }
    });
    this.playerProjectiles = nextPlayerProjectiles;

    // Enemy Projectiles
    const nextEnemyProjectiles = [];
    this.enemyProjectiles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y > -30 && p.y < this.height + 30 && p.x > -30 && p.x < this.width + 30) {
        nextEnemyProjectiles.push(p);
      }
    });
    this.enemyProjectiles = nextEnemyProjectiles;
  }

  updatePickups(dt) {
    const nextPickups = [];
    this.pickups.forEach(pk => {
      if (this.player) {
        const dx = this.player.x - pk.x;
        const dy = this.player.y - pk.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 170) {
          pk.x += (dx / dist) * 320 * dt;
          pk.y += (dy / dist) * 320 * dt;
        } else {
          pk.y += 95 * dt;
        }

        if (dist < 32) {
          this.collectPickup(pk);
          return;
        }
      }

      if (pk.y < this.height + 30) {
        nextPickups.push(pk);
      }
    });
    this.pickups = nextPickups;
  }

  collectPickup(pk) {
    sound.playPickup();
    this.createExplosion(pk.x, pk.y, 10, pk.color);

    if (pk.type === 'credits') {
      this.score += 150;
      this.env.addFloatingText('+150 CR', pk.x, pk.y, '#f59e0b', 14);
    } else if (pk.type === 'repair') {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 35);
      this.env.addFloatingText('+35 HP', pk.x, pk.y, '#10b981', 14);
    } else if (pk.type === 'shield') {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 30);
      this.env.addFloatingText('+30 SHIELD', pk.x, pk.y, '#00f0ff', 14);
    }
  }

  updateParticles(dt) {
    const next = [];
    this.particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= p.decay * dt;
      if (p.alpha > 0) next.push(p);
    });
    this.particles = next;
  }

  updateShockwaves(dt) {
    const next = [];
    this.shockwaves.forEach(sw => {
      sw.radius += sw.speed * dt;
      sw.alpha = Math.max(0, 1.0 - (sw.radius / sw.maxRadius));
      if (sw.alpha > 0 && sw.radius < sw.maxRadius) {
        next.push(sw);
      }
    });
    this.shockwaves = next;
  }

  createExplosion(x, y, count = 20, color = '#f97316') {
    // Shockwave ring
    this.shockwaves.push({
      x,
      y,
      radius: 4,
      maxRadius: count * 3,
      color,
      alpha: 1.0,
      speed: 180
    });

    // High velocity sparks & hull shards
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 200 + 50;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 3.5 + 1.5,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1.0,
        decay: Math.random() * 2.2 + 1.4
      });
    }
  }

  // --- COLLISION ENGINE ---
  checkCollisions() {
    if (!this.player) return;

    // 1. Player Projectiles vs Enemies
    this.enemies.forEach(e => {
      this.playerProjectiles.forEach(p => {
        if (p.dead) return;
        if (Math.hypot(p.x - e.x, p.y - e.y) < (e.width / 2 + p.radius)) {
          p.dead = true;
          this.shotsHit++;
          e.hp -= p.damage;
          sound.playHit();
          this.createExplosion(p.x, p.y, 5, '#00f0ff');
          this.env.triggerScreenShake(2);

          if (e.hp <= 0) {
            this.handleEnemyDestruction(e);
          }
        }
      });
    });
    this.playerProjectiles = this.playerProjectiles.filter(p => !p.dead);

    // 2. Player Projectiles vs Boss
    if (this.boss) {
      this.playerProjectiles.forEach(p => {
        if (p.dead) return;
        if (Math.hypot(p.x - this.boss.x, p.y - this.boss.y) < (this.boss.width / 2)) {
          p.dead = true;
          this.shotsHit++;
          this.boss.hp -= p.damage;
          sound.playHit();
          this.createExplosion(p.x, p.y, 6, this.boss.accentColor);
          this.env.triggerScreenShake(3);

          if (this.boss.hp <= 0) {
            this.handleBossDestruction();
          }
        }
      });
      this.playerProjectiles = this.playerProjectiles.filter(p => !p.dead);
    }

    // 3. Enemy Projectiles vs Player
    const isInvulnerable = this.player.invulnerableTimer > 0 ||
      this.activePowerUps.shield > 0 ||
      this.activePowerUps.warpInvuln > 0;

    if (!isInvulnerable) {
      this.enemyProjectiles.forEach(p => {
        if (p.dead) return;
        if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < 26) {
          p.dead = true;
          this.applyPlayerDamage(p.damage);
        }
      });
      this.enemyProjectiles = this.enemyProjectiles.filter(p => !p.dead);

      // Ship-to-Ship Ramming
      this.enemies.forEach(e => {
        if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 38) {
          this.applyPlayerDamage(40);
          e.hp -= 100;
          if (e.hp <= 0) this.handleEnemyDestruction(e);
        }
      });
    }
  }

  applyPlayerDamage(amount) {
    this.damageTaken += amount;
    sound.playHit();
    this.env.triggerScreenShake(10);
    this.createExplosion(this.player.x, this.player.y, 10, '#ef4444');

    if (this.player.shield > 0) {
      if (this.player.shield >= amount) {
        this.player.shield -= amount;
        amount = 0;
      } else {
        amount -= this.player.shield;
        this.player.shield = 0;
        this.env.addFloatingText('SHIELD COLLAPSED', this.player.x, this.player.y - 35, '#38bdf8', 14);
      }
    }

    if (amount > 0) {
      this.player.health -= amount;
      if (this.player.health <= 0) {
        this.handlePlayerDefeat();
      }
    }
  }

  handleEnemyDestruction(e) {
    this.enemiesDefeated++;
    this.score += e.score;
    sound.playExplosion(false);
    this.createExplosion(e.x, e.y, 22, e.color);
    this.env.addFloatingText(`+${e.score}`, e.x, e.y, '#38bdf8', 14);

    if (e.type === 'elite' || e.type === 'armored_cruiser') {
      this.env.triggerScreenShake(7);
    }

    // Drop eligibility
    if (Math.random() < 0.4) {
      const pType = Math.random() < 0.5 ? 'credits' : (Math.random() < 0.5 ? 'shield' : 'repair');
      this.pickups.push({
        x: e.x,
        y: e.y,
        type: pType,
        color: pType === 'credits' ? '#f59e0b' : (pType === 'shield' ? '#00f0ff' : '#10b981')
      });
    }
  }

  handleBossDestruction() {
    this.bossesDefeated++;
    this.score += 2500;
    this.bossDefeatedFlag = true;
    sound.playExplosion(true);
    this.env.triggerScreenShake(20);
    this.createExplosion(this.boss.x, this.boss.y, 70, '#f59e0b');
    this.env.addFloatingText('VICTORY: BOSS DESTROYED', this.width / 2, this.height * 0.45, '#facc15', 24);
    this.boss = null;
    this.bossActive = false;

    setTimeout(() => {
      this.triggerVictory();
    }, 1800);
  }

  handlePlayerDefeat() {
    this.stop();
    sound.playDefeat();
    this.env.triggerScreenShake(18);
    this.createExplosion(this.player.x, this.player.y, 50, '#ef4444');

    if (this.callbacks.onDefeat) {
      this.callbacks.onDefeat(this.getTelemetry(false));
    }
  }

  triggerVictory() {
    this.stop();
    sound.playVictory();

    if (this.callbacks.onVictory) {
      this.callbacks.onVictory(this.getTelemetry(true));
    }
  }

  getTelemetry(won) {
    const accuracy = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    const healthRemainingPct = this.player ? Math.round((this.player.health / this.player.maxHealth) * 100) : 0;

    return {
      won,
      score: this.score,
      duration: Math.round(this.duration),
      enemiesDefeated: this.enemiesDefeated,
      bossesDefeated: this.bossesDefeated,
      damageTaken: Math.round(this.damageTaken),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      accuracy,
      healthRemainingPct,
      powerUpsUsed: this.powerUpsUsed
    };
  }

  // --- RENDER PIPELINE ---
  render() {
    const time = performance.now() / 1000;
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.save();
    // 1. Apply Screen Shake to whole scene
    this.env.applyScreenShake(this.ctx);

    // 2. Cosmic Background (Stars, Nebulae, Planets, Asteroids)
    this.env.renderBackground(this.ctx, time);

    // 3. Shockwave Energy Rings
    this.shockwaves.forEach(sw => {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      this.ctx.strokeStyle = sw.color;
      this.ctx.lineWidth = 3;
      this.ctx.shadowColor = sw.color;
      this.ctx.shadowBlur = 15;
      this.ctx.globalAlpha = sw.alpha;
      this.ctx.stroke();
      this.ctx.restore();
    });

    // 4. Resource Pickups
    this.pickups.forEach(pk => {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(pk.x, pk.y, 8, 0, Math.PI * 2);
      this.ctx.fillStyle = pk.color;
      this.ctx.shadowColor = pk.color;
      this.ctx.shadowBlur = 12;
      this.ctx.fill();

      // Pulsing energy ring around pickup
      this.ctx.beginPath();
      this.ctx.arc(pk.x, pk.y, 11 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
      this.ctx.strokeStyle = pk.color;
      this.ctx.lineWidth = 1.2;
      this.ctx.stroke();
      this.ctx.restore();
    });

    // 5. Player Lasers & Projectiles
    this.playerProjectiles.forEach(p => {
      this.ctx.save();
      if (p.isLaser) {
        // High-energy plasma laser bolt
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x, p.y + p.length);
        this.ctx.strokeStyle = p.color;
        this.ctx.lineWidth = p.radius * 2;
        this.ctx.lineCap = 'round';
        this.ctx.shadowColor = p.color;
        this.ctx.shadowBlur = 14;
        this.ctx.stroke();

        // Inner white-hot laser core
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x, p.y + p.length);
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2.5;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
      } else {
        // Homing missile / torpedo
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius || 4, 0, Math.PI * 2);
        this.ctx.fillStyle = p.color;
        this.ctx.shadowColor = p.color;
        this.ctx.shadowBlur = 10;
        this.ctx.fill();
      }
      this.ctx.restore();
    });

    // 6. Hostile Enemy Projectiles
    this.enemyProjectiles.forEach(p => {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius || 4.5, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.shadowColor = p.color;
      this.ctx.shadowBlur = 12;
      this.ctx.fill();

      // Outer hostile danger halo
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, (p.radius || 4.5) * 1.5, 0, Math.PI * 2);
      this.ctx.strokeStyle = p.color;
      this.ctx.lineWidth = 1;
      this.ctx.stroke();
      this.ctx.restore();
    });

    // 7. Enemy Spacecraft
    this.enemies.forEach(e => {
      drawEnemyShip(this.ctx, e, time);
    });

    // 8. Boss War Titan
    if (this.boss) {
      this.renderBoss(this.boss, time);
    }

    // 9. Player Warship (High-Detail Sci-Fi Model)
    if (this.player && this.player.health > 0) {
      drawWarship(this.ctx, this.player.shipType, {
        x: this.player.x,
        y: this.player.y,
        scale: 1.05,
        bankAngle: this.player.bankAngle,
        engineThrust: this.activePowerUps.overdrive > 0 ? 1.6 : 1.0,
        isFiring: this.player.isFiring,
        shieldActive: this.activePowerUps.shield > 0 || this.player.shield > 0,
        shieldAlpha: this.activePowerUps.shield > 0 ? 0.9 : Math.min(0.7, this.player.shield / this.player.maxShield),
        healthPct: this.player.health / this.player.maxHealth,
        time,
        primaryColor: this.player.color,
        accentColor: this.player.accentColor,
        engineColor: this.player.engineColor
      });
    }

    // 10. Explosion & Debris Particles
    this.particles.forEach(p => {
      this.ctx.save();
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.alpha;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });

    // 11. Floating Combat Telemetry Text
    this.env.renderFloatingText(this.ctx);

    // 12. Mobile Touch Reticle
    if (this.touchControl.active) {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(this.touchControl.targetX, this.touchControl.targetY, 16, 0, Math.PI * 2);
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.stroke();
      this.ctx.restore();
    }

    this.ctx.restore();
  }

  renderBoss(b, time) {
    this.ctx.save();
    this.ctx.translate(b.x, b.y);

    // Telegraphing Laser Aiming Reticle & Charge Arc
    if (b.isTelegraphing) {
      this.ctx.beginPath();
      this.ctx.arc(0, 0, b.width * 0.75, 0, Math.PI * 2);
      this.ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + Math.sin(time * 16) * 0.4})`;
      this.ctx.lineWidth = 3.5;
      this.ctx.stroke();

      // Crosshair laser target lines down to player
      if (this.player) {
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
        this.ctx.lineWidth = 1.5;
        this.ctx.setLineDash([6, 6]);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 40);
        this.ctx.lineTo(this.player.x - b.x, this.player.y - b.y);
        this.ctx.stroke();
        this.ctx.restore();
      }
    }

    // Heavy Boss Armored Hull
    this.ctx.beginPath();
    this.ctx.moveTo(0, b.height / 2 + 8);
    this.ctx.lineTo(b.width / 2, -b.height / 4);
    this.ctx.lineTo(b.width / 3, -b.height / 2);
    this.ctx.lineTo(-b.width / 3, -b.height / 2);
    this.ctx.lineTo(-b.width / 2, -b.height / 4);
    this.ctx.closePath();

    const bossGrad = this.ctx.createLinearGradient(-b.width / 2, 0, b.width / 2, 0);
    bossGrad.addColorStop(0, '#1e293b');
    bossGrad.addColorStop(0.5, '#334155');
    bossGrad.addColorStop(1, '#1e293b');
    this.ctx.fillStyle = bossGrad;
    this.ctx.strokeStyle = b.accentColor;
    this.ctx.lineWidth = 3;
    this.ctx.shadowColor = b.accentColor;
    this.ctx.shadowBlur = 18;
    this.ctx.fill();
    this.ctx.stroke();

    // Heavy Plating Panels
    this.ctx.strokeStyle = '#64748b';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(-b.width / 4, -b.height / 4);
    this.ctx.lineTo(b.width / 4, -b.height / 4);
    this.ctx.moveTo(-b.width / 3, 0);
    this.ctx.lineTo(b.width / 3, 0);
    this.ctx.stroke();

    // Pulsing Singularity Power Core
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 18 + Math.sin(time * 7) * 3, 0, Math.PI * 2);
    this.ctx.fillStyle = b.coreGlow;
    this.ctx.shadowColor = b.coreGlow;
    this.ctx.shadowBlur = 20;
    this.ctx.fill();

    // Command Bridge Viewport
    this.ctx.fillStyle = '#f87171';
    this.ctx.fillRect(-12, -b.height / 3, 24, 6);

    // Boss Name & Overhead Health Gauge
    const hpRatio = Math.max(0, b.hp / b.maxHp);
    const gaugeW = b.width * 1.1;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    this.ctx.fillRect(-gaugeW / 2, -(b.height / 2) - 24, gaugeW, 8);

    const bHpGrad = this.ctx.createLinearGradient(-gaugeW / 2, 0, gaugeW / 2, 0);
    bHpGrad.addColorStop(0, '#ef4444');
    bHpGrad.addColorStop(1, '#f97316');
    this.ctx.fillStyle = bHpGrad;
    this.ctx.fillRect(-gaugeW / 2, -(b.height / 2) - 24, gaugeW * hpRatio, 8);

    this.ctx.strokeStyle = '#ef4444';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(-gaugeW / 2, -(b.height / 2) - 24, gaugeW, 8);

    this.ctx.font = 'bold 11px "Orbitron", monospace';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`${b.name.toUpperCase()} [${Math.round(hpRatio * 100)}%]`, 0, -(b.height / 2) - 28);

    this.ctx.restore();
  }
}
