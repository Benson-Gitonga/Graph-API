
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// RASTERIZATION: Clear frame buffer

function clearCanvas() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
}


// RASTERIZATION: Draw background map
// Grid lines rasterized as stroke primitives

function drawBackground(gridLines) {
  // Fill background colour (base pixel layer)
  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H); // RASTERIZATION: rectangle fill

  // Draw grass patches (rasterized filled rectangles)
  ctx.fillStyle = '#0f2d1a';
  for (let gx = 0; gx < CANVAS_W; gx += TILE * 4) {
    for (let gy = 0; gy < CANVAS_H; gy += TILE * 4) {
      if ((gx + gy) % (TILE * 8) === 0) {
        ctx.fillRect(gx, gy, TILE * 2, TILE * 2); // rasterized patch
      }
    }
  }

  // Rasterize grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 0.5;
  for (const line of gridLines) {
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2); // RASTERIZATION: line primitive
    ctx.stroke();
  }
}

// RASTERIZATION: Draw the player (man)
// Player is composed of geometric primitives
// rasterized each frame at its current position

function drawPlayer(player) {
  const x = player.x;
  const y = player.y;

  ctx.save();
  ctx.translate(x, y); // apply position transform before rasterizing

  // Face direction rotation
  if (player.facing === 'left') ctx.scale(-1, 1);

  // Body — rasterized rectangle
  ctx.fillStyle = '#3a86ff';
  ctx.fillRect(-8, -8, 16, 20); // RASTERIZATION: body rectangle

  // Head — rasterized circle (arc primitive)
  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2); // RASTERIZATION: circle arc
  ctx.fill();

  // Eyes — rasterized small circles
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.arc(3, -17, 2, 0, Math.PI * 2); // RASTERIZATION: eye dot
  ctx.fill();

  // Legs — rasterized rectangles
  ctx.fillStyle = '#2d4059';
  ctx.fillRect(-7, 12, 6, 10); // RASTERIZATION: left leg
  ctx.fillRect(1, 12, 6, 10);  // RASTERIZATION: right leg

  // Arms — rasterized rectangles
  ctx.fillStyle = '#3a86ff';
  ctx.fillRect(-14, -6, 6, 14); // RASTERIZATION: left arm
  ctx.fillRect(8, -6, 6, 14);   // RASTERIZATION: right arm

  ctx.restore();
}


// RASTERIZATION: Draw a snake
// Snake segments are rasterized as connected
// circles with sinusoidal perpendicular offsets
// creating the slithering visual effect

function drawSnake(snake, frameCount) {
  if (snake.catchAnim > 20) return; // fully caught, done animating

  const segments = snake.segments;
  const alpha = snake.caught ? Math.max(0, 1 - snake.catchAnim / 20) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Choose colour per snake id
  const colours = ['#57cc04', '#80b918', '#2dc653', '#38b000', '#70e000'];
  const col = colours[snake.id % colours.length];
  const darkCol = '#1a4301';

  // Rasterize each body segment as a circle
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];

    // Perpendicular wave offset for slither (geometry applied at render time)
    const angle = Math.atan2(snake.vy, snake.vx);
    const wave = Math.sin(snake.waveOffset - i * 0.5) * snake.waveAmp;
    const px = seg.x + Math.cos(angle + Math.PI / 2) * wave;
    const py = seg.y + Math.sin(angle + Math.PI / 2) * wave;

    // Radius tapers from head to tail
    const radius = Math.max(3, 9 - i * 0.5);

    // RASTERIZATION: body segment circle
    ctx.fillStyle = i === 0 ? darkCol : col;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head details — eyes (rasterized circles)
  const headAngle = Math.atan2(snake.vy, snake.vx);
  const wave0 = Math.sin(snake.waveOffset) * snake.waveAmp;
  const hx = snake.x + Math.cos(headAngle + Math.PI / 2) * wave0;
  const hy = snake.y + Math.sin(headAngle + Math.PI / 2) * wave0;

  // RASTERIZATION: snake eyes
  ctx.fillStyle = '#ffdd00';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(headAngle - 0.5) * 5, hy + Math.sin(headAngle - 0.5) * 5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + Math.cos(headAngle + 0.5) * 5, hy + Math.sin(headAngle + 0.5) * 5, 2, 0, Math.PI * 2);
  ctx.fill();

  // RASTERIZATION: tongue (line primitive)
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx + Math.cos(headAngle) * 9, hy + Math.sin(headAngle) * 9);
  ctx.lineTo(hx + Math.cos(headAngle) * 15, hy + Math.sin(headAngle) * 15);
  ctx.stroke();

  ctx.restore();
}


// RASTERIZATION: Draw HUD catch indicator
// Visual circle around player when near a snake

function drawCatchIndicator(player, isNear) {
  if (!isNear) return;
  ctx.save();
  ctx.strokeStyle = '#ffdd00';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  // RASTERIZATION: dashed circle arc around player
  ctx.arc(player.x, player.y, player.catchRadius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}


// RASTERIZATION: Draw caught flash effect
// Rasterized starburst at catch position

function drawCatchEffect(x, y, frame) {
  if (frame > 12) return;
  const alpha = 1 - frame / 12;
  const radius = frame * 4;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffdd00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  // RASTERIZATION: expanding circle flash
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
