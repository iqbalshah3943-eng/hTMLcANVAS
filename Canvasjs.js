const canvas = document.getElementById("canvas1");
const ctx = canvas.getContext("2d");
const particlesArray = [];
const impactEffects = [];
const ambientParticleCount = 220;
const maxBurstParticles = 300;
const maxImpactEffects = 12;
const farthestDepth = 1100;
const fireColors = [
  "#fff4b0",
  "#ffd166",
  "#ff9f1c",
  "#ff6b00",
  "#f83b16",
  "#d90429",
  "#8f1028",
];
let width = window.innerWidth;
let height = window.innerHeight;
let focalLength;
let lastPointerSpawn = 0;
let lastPointerPosition = null;

const mouse = { x: null, y: null };

function resizeCanvas() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  focalLength = Math.max(width, height) * 0.85;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

class Particle {
  constructor(x, y, depth, isBurst = false) {
    this.depth = depth;
    this.x = x;
    this.y = y;
    this.isBurst = isBurst;
    this.size = isBurst ? randomBetween(10, 25) : randomBetween(7, 17);
    this.vx = isBurst ? randomBetween(-8, 8) : randomBetween(-0.8, 0.8);
    this.vy = isBurst ? randomBetween(-11, 3) : randomBetween(-4.5, -1.6);
    this.vz = isBurst ? randomBetween(-1.5, 2) : randomBetween(0.3, 1.5);
    this.life = isBurst ? randomBetween(48, 90) : Infinity;
    this.maxLife = this.life;
    this.color = fireColors[Math.floor(Math.random() * fireColors.length)];
  }

  reset() {
    this.depth = farthestDepth;
    const scale = 1 + this.depth / focalLength;
    this.x = (randomBetween(0, width) - width / 2) * scale;
    this.y = (randomBetween(height * 0.8, height * 1.08) - height / 2) * scale;
    this.vx = randomBetween(-0.8, 0.8);
    this.vy = randomBetween(-4.5, -1.6);
    this.size = randomBetween(7, 17);
    this.color = fireColors[Math.floor(Math.random() * fireColors.length)];
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.depth -= this.vz;

    if (this.isBurst) {
      this.life -= 1;
      this.vx *= 0.985;
      this.vy += 0.12;
      this.size *= 0.982;
      return this.life > 0 && this.size > 0.25 && this.depth > 20 && this.depth < farthestDepth;
    }

    if (this.depth <= 20) this.reset();
    this.vx += randomBetween(-0.08, 0.08);
    this.vy += 0.012;
    this.size *= 0.997;
    if (
      Math.abs(this.x * focalLength / (focalLength + this.depth)) > width ||
      Math.abs(this.y * focalLength / (focalLength + this.depth)) > height
    ) {
      this.reset();
    }
    return true;
  }

  project() {
    const scale = focalLength / (focalLength + this.depth);
    return {
      x: width / 2 + this.x * scale,
      y: height / 2 + this.y * scale,
      scale,
      radius: Math.max(0.35, this.size * scale),
    };
  }

  draw(point) {
    const brightness = this.isBurst
      ? Math.max(0, this.life / this.maxLife)
      : Math.max(0.2, 1 - this.depth / (farthestDepth * 1.4));
    ctx.globalAlpha = brightness;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = Math.max(12, point.radius * 2.4);
    ctx.beginPath();
    ctx.ellipse(
      point.x,
      point.y,
      point.radius * 0.75,
      point.radius * 1.45,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

class ImpactEffect {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.age = 0;
    this.duration = 38;
  }

  update() {
    this.age += 1;
    return this.age < this.duration;
  }

  draw() {
    const progress = this.age / this.duration;
    const fade = 1 - progress;
    const radius = 12 + progress * 150;

    ctx.save();
    ctx.globalAlpha = fade * fade;
    ctx.lineWidth = Math.max(1, fade * 7);
    ctx.shadowColor = "#ff6b00";
    ctx.shadowBlur = 30 * fade;
    ctx.strokeStyle = "#fff4b0";
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = fade * 0.7;
    ctx.lineWidth = Math.max(1, fade * 3);
    ctx.strokeStyle = "#ff3b16";
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    const flashRadius = 55 * fade;
    if (flashRadius > 0) {
      const flash = ctx.createRadialGradient(
        this.x,
        this.y,
        0,
        this.x,
        this.y,
        flashRadius,
      );
      flash.addColorStop(0, "rgba(255, 244, 176, 0.95)");
      flash.addColorStop(0.35, "rgba(255, 107, 0, 0.55)");
      flash.addColorStop(1, "rgba(255, 59, 22, 0)");
      ctx.globalAlpha = fade;
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(this.x, this.y, flashRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function createAmbientParticles() {
  for (let i = 0; i < ambientParticleCount; i++) {
    const depth = randomBetween(20, farthestDepth);
    const scale = 1 + depth / focalLength;
    const particle = new Particle(
      (randomBetween(0, width) - width / 2) * scale,
      (randomBetween(height * 0.8, height * 1.08) - height / 2) * scale,
      depth,
    );
    particlesArray.push(particle);
  }
}

function addBurst(x, y, count) {
  const depth = 180;
  const scale = (focalLength + depth) / focalLength;
  const worldX = (x - width / 2) * scale;
  const worldY = (y - height / 2) * scale;
  let burstCount = 0;

  for (const particle of particlesArray) {
    if (particle.isBurst) burstCount += 1;
  }
  while (burstCount + count > maxBurstParticles) {
    const oldestBurst = particlesArray.findIndex((particle) => particle.isBurst);
    if (oldestBurst === -1) break;
    particlesArray.splice(oldestBurst, 1);
    burstCount -= 1;
  }

  for (let i = 0; i < count; i++) {
    particlesArray.push(
      new Particle(
        worldX + randomBetween(-10, 10),
        worldY + randomBetween(-10, 10),
        depth + randomBetween(-35, 35),
        true,
      ),
    );
  }
}

canvas.addEventListener("pointermove", (event) => {
  const bounds = canvas.getBoundingClientRect();
  mouse.x = event.clientX - bounds.left;
  mouse.y = event.clientY - bounds.top;

  const now = performance.now();
  const movedEnough =
    !lastPointerPosition ||
    Math.hypot(mouse.x - lastPointerPosition.x, mouse.y - lastPointerPosition.y) > 12;

  if (movedEnough && now - lastPointerSpawn > 30) {
    addBurst(mouse.x, mouse.y, 6);
    lastPointerPosition = { x: mouse.x, y: mouse.y };
    lastPointerSpawn = now;
  }
});

canvas.addEventListener("pointerleave", () => {
  mouse.x = null;
  mouse.y = null;
  lastPointerPosition = null;
});

canvas.addEventListener("click", (event) => {
  const bounds = canvas.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  addBurst(x, y, 110);
  if (impactEffects.length >= maxImpactEffects) impactEffects.shift();
  impactEffects.push(new ImpactEffect(x, y));
});

function animate() {
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#050304";
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;

  for (let i = impactEffects.length - 1; i >= 0; i--) {
    if (!impactEffects[i].update()) {
      impactEffects.splice(i, 1);
      continue;
    }
    impactEffects[i].draw();
  }

  const projectedParticles = [];
  for (let i = particlesArray.length - 1; i >= 0; i--) {
    const particle = particlesArray[i];
    if (!particle.update()) {
      particlesArray.splice(i, 1);
      continue;
    }
    projectedParticles.push({ particle, point: particle.project() });
  }

  projectedParticles.sort((a, b) => b.particle.depth - a.particle.depth);
  for (const entry of projectedParticles) {
    entry.particle.draw(entry.point);
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(animate);
}

createAmbientParticles();
animate();
