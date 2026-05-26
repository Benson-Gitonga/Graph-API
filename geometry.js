// geometry.js defines object shapes, positions, and movement logic for the game (geometry stage).


const CANVAS_W = 600;
const CANVAS_H = 400;
const TILE = 20; // grid tile size

function createPlayer(x, y) {
  return {
    x,          // world-space X position
    y,          // world-space Y position
    width: 28,  // geometry bounding box width
    height: 32, // geometry bounding box height
    speed: 3,   // units per frame (transform rate)
    dx: 0,      // velocity X (applied in transform)
    dy: 0,      // velocity Y (applied in transform)
    facing: 'down', // direction for sprite geometry
    catchRadius: 20 // collision detection radius
  };
}

function transformPlayer(player) {
  player.x += player.dx;
  player.y += player.dy;

  // Clamp to canvas boundaries (boundary transform)
  player.x = Math.max(player.width / 2, Math.min(CANVAS_W - player.width / 2, player.x));
  player.y = Math.max(player.height / 2, Math.min(CANVAS_H - player.height / 2, player.y));
}

function createSnake(id) {
  const x = 80 + Math.random() * (CANVAS_W - 160);
  const y = 80 + Math.random() * (CANVAS_H - 160);
  const angle = Math.random() * Math.PI * 2;

  return {
    id,
    // Head position in world space
    x,
    y,
    // Movement direction (unit vector)
    vx: Math.cos(angle) * 1.2,
    vy: Math.sin(angle) * 1.2,
    // Snake body: array of {x, y} segment positions
    segments: Array.from({ length: 12 }, () => ({ x, y })),
    length: 12,       // number of body segments
    waveOffset: Math.random() * Math.PI * 2, // phase offset for wave
    waveAmp: 6,       // sinusoidal amplitude (geometry param)
    waveFreq: 0.3,    // sinusoidal frequency
    caught: false,
    catchAnim: 0      // animation counter when caught
  };
}

function transformSnake(snake, frameCount) {
  if (snake.caught) {
    snake.catchAnim++;
    return;
  }

  // Translate head position
  snake.x += snake.vx;
  snake.y += snake.vy;

  // Boundary bounce (reflection transform)
  if (snake.x < 20 || snake.x > CANVAS_W - 20) {
    snake.vx *= -1;
    snake.x = Math.max(20, Math.min(CANVAS_W - 20, snake.x));
  }
  if (snake.y < 20 || snake.y > CANVAS_H - 20) {
    snake.vy *= -1;
    snake.y = Math.max(20, Math.min(CANVAS_H - 20, snake.y));
  }

  // Slightly randomise direction (organic movement)
  snake.vx += (Math.random() - 0.5) * 0.1;
  snake.vy += (Math.random() - 0.5) * 0.1;

  // Normalise speed (keep magnitude constant)
  const speed = Math.sqrt(snake.vx * snake.vx + snake.vy * snake.vy);
  snake.vx = (snake.vx / speed) * 1.2;
  snake.vy = (snake.vy / speed) * 1.2;

  // Update body segments — each follows the one ahead (chain transform)
  // Segments use perpendicular sinusoidal offset for slither effect
  for (let i = snake.segments.length - 1; i > 0; i--) {
    snake.segments[i].x = snake.segments[i - 1].x;
    snake.segments[i].y = snake.segments[i - 1].y;
  }
  snake.segments[0].x = snake.x;
  snake.segments[0].y = snake.y;

  snake.waveOffset += snake.waveFreq;
}

function checkCatch(player, snake) {
  if (snake.caught) return false;
  const dx = player.x - snake.x;
  const dy = player.y - snake.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < player.catchRadius + 10;
}

function getGridGeometry() {
  const lines = [];
  for (let x = 0; x <= CANVAS_W; x += TILE) {
    lines.push({ x1: x, y1: 0, x2: x, y2: CANVAS_H });
  }
  for (let y = 0; y <= CANVAS_H; y += TILE) {
    lines.push({ x1: 0, y1: y, x2: CANVAS_W, y2: y });
  }
  return lines;
}
