const canvas = document.getElementById("canvas1");
const ctx = canvas.getContext("2d");
// draw the line
const SIZE = 600;
canvas.height = SIZE;
canvas.width = SIZE;
ctx.strokeStyle = "red";
ctx.lineWidth = 10;
// properties
const sides = 5;

// draw ctx
function drawFractal() {
  ctx.save();
  ctx.translate(SIZE / 2, SIZE / 2);
  for (let i = 0; i < sides; i++) {
    drawBranch(0);
    ctx.rotate((Math.PI * 2) / sides);
  }
  ctx.restore();
}
function drawBranch(level) {
  if (level > 7) return;
  const branchSize = 100;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(branchSize, 0);
  ctx.stroke();

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(branchSize, 0);
    ctx.scale(0.7, 0.7);
    ctx.rotate(0.8 * i);
    drawBranch(level + 1);
    ctx.restore();
  }
}
drawFractal();
