// app.js manages game state, user input, and application logic for the game.


// APPLICATION STAGE: Game State
// Central state object — all logic reads/writes here

const state = {
  running: false,
  score: 0,
  lives: 3,
  timeLeft: 30,
  frameCount: 0,
  player: null,
  snakes: [],
  gridLines: [],
  catchEffects: [],  // visual flash effects [{x,y,frame}]
  keys: {},          // keyboard input map
  timerInterval: null
};


//  Initialise Game
// Sets up all geometry objects and resets state

function initGame() {
  // Create player at centre of canvas (geometry stage)
  state.player = createPlayer(CANVAS_W / 2, CANVAS_H / 2);

  // Spawn 5 snakes at random positions (geometry stage)
  state.snakes = Array.from({ length: 5 }, (_, i) => createSnake(i));

  // Generate background grid geometry
  state.gridLines = getGridGeometry();

  state.score = 0;
  state.lives = 3;
  state.timeLeft = 30;
  state.frameCount = 0;
  state.catchEffects = [];

  updateHUD();
}


// Input Handling
// Keyboard input changes player velocity vector
// (feeds into geometry transform next frame)

document.addEventListener('keydown', e => {
  // Prevent arrow keys and WASD from scrolling the page
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "w", "s"].includes(e.key)) {
    e.preventDefault();
  }
  state.keys[e.key] = true;
}, false);
document.addEventListener('keyup', e => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "w", "s"].includes(e.key)) {
    e.preventDefault();
  }
  state.keys[e.key] = false;
}, false);

function processInput() {
  const p = state.player;
  p.dx = 0;
  p.dy = 0;

  if (state.keys['ArrowLeft']  || state.keys['a']) { p.dx = -p.speed; p.facing = 'left'; }
  if (state.keys['ArrowRight'] || state.keys['d']) { p.dx =  p.speed; p.facing = 'right'; }
  if (state.keys['ArrowUp']    || state.keys['w']) { p.dy = -p.speed; }
  if (state.keys['ArrowDown']  || state.keys['s']) { p.dy =  p.speed; }
}


//  Collision & Game Logic
// Detects catches, updates score, respawns ducks

function updateLogic() {
  let nearAny = false;

  for (const snake of state.snakes) {
    if (snake.caught) continue;

    // Check distance — uses geometry checkCatch()
    if (checkCatch(state.player, snake)) {
      snake.caught = true;
      state.score += 10;

      // Spawn catch flash effect (visual feedback)
      state.catchEffects.push({ x: snake.x, y: snake.y, frame: 0 });

      updateHUD();

      // Respawn a new snake after delay
      setTimeout(() => {
        const idx = state.snakes.indexOf(snake);
        state.snakes[idx] = createSnake(snake.id);
      }, 1200);
    }

    // Check if player is near any snake (for indicator)
    const dx = state.player.x - snake.x;
    const dy = state.player.y - snake.y;
    if (Math.sqrt(dx * dx + dy * dy) < 60) nearAny = true;
  }

  state._nearSnake = nearAny;

  // Age catch effects
  state.catchEffects = state.catchEffects.filter(e => e.frame <= 14);
  state.catchEffects.forEach(e => e.frame++);
}

// APPLICATION STAGE: HUD Update
// Writes game state values to DOM elements
function updateHUD() {
  document.getElementById('score').textContent = state.score;
  document.getElementById('timer').textContent = state.timeLeft;
  document.getElementById('lives').textContent = state.lives;
}

// Timer
// Countdown that triggers game over
function startTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    if (!state.running) return;
    state.timeLeft--;
    updateHUD();
    if (state.timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function endGame() {
  state.running = false;
  clearInterval(state.timerInterval);

  const overlay = document.getElementById('overlay');
  const title   = document.getElementById('overlay-title');
  const msg     = document.getElementById('overlay-msg');
  const btn     = document.getElementById('overlay-btn');

  title.textContent = 'Time is up!';
  msg.textContent   = `Ducks caught: ${state.score / 10}\nFinal score: ${state.score}`;
  btn.textContent   = 'Restart';
  overlay.classList.remove('hidden');
}

// Main Game Loop
// Orchestrates all three pipeline stages
// every frame using requestAnimationFrame

function gameLoop() {
  if (!state.running) return;

  state.frameCount++;

  // APPLICATION STAGE: process input & logic
  processInput();
  updateLogic();

  // GEOMETRY STAGE: apply transforms
  transformPlayer(state.player);
  for (const snake of state.snakes) {
    transformSnake(snake, state.frameCount);
  }

  // RASTERIZATION STAGE: draw everything 
  clearCanvas();
  drawBackground(state.gridLines);

  for (const snake of state.snakes) {
    drawSnake(snake, state.frameCount);
  }

  drawCatchIndicator(state.player, state._nearSnake);
  drawPlayer(state.player);

  for (const effect of state.catchEffects) {
    drawCatchEffect(effect.x, effect.y, effect.frame);
  }

  // Loop — request next frame
  requestAnimationFrame(gameLoop);
}


//APPLICATION STAGE: Start / Overlay Button

document.getElementById('overlay-btn').addEventListener('click', () => {
  document.getElementById('overlay').classList.add('hidden');
  initGame();
  state.running = true;
  startTimer();
  requestAnimationFrame(gameLoop);
});

// Show start overlay on load
document.getElementById('overlay').classList.remove('hidden');
