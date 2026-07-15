const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const overlay = document.getElementById('overlay');
const restartButton = document.getElementById('restartButton');
const timeValue = document.getElementById('timeValue');
const highScoreValue = document.getElementById('highScoreValue');
const finalTime = document.getElementById('finalTime');
const bestTime = document.getElementById('bestTime');

const paddleWidth = 16;
const paddleHeight = 110;
const ballRadius = 10;
const paddleSpeed = 420;
const initialBallSpeed = 300;
const maxBallSpeed = 650;

let player = {
  x: 28,
  y: canvas.height / 2 - paddleHeight / 2,
  width: paddleWidth,
  height: paddleHeight,
  score: 0,
  dy: 0,
};

let computer = {
  x: canvas.width - 28 - paddleWidth,
  y: canvas.height / 2 - paddleHeight / 2,
  width: paddleWidth,
  height: paddleHeight,
};

let ball = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  radius: ballRadius,
  vx: 0,
  vy: 0,
};

let gameOver = false;
let elapsedMs = 0;
let lastTime = 0;
let highScore = Number(localStorage.getItem('pingPongHighScore') || 0);
let keys = {};

function formatSeconds(value) {
  return `${value.toFixed(1)}s`;
}

function resetBall(randomDirection = 1) {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  const angle = (Math.random() * Math.PI) / 2 - Math.PI / 4;
  const speed = Math.min(initialBallSpeed + elapsedMs * 0.01, maxBallSpeed);
  ball.vx = Math.cos(angle) * speed * randomDirection;
  ball.vy = Math.sin(angle) * speed;
}

function resetGame() {
  player.y = canvas.height / 2 - paddleHeight / 2;
  computer.y = canvas.height / 2 - paddleHeight / 2;
  elapsedMs = 0;
  lastTime = 0;
  gameOver = false;
  overlay.classList.add('hidden');
  resetBall(1);
}

function updateHighScore() {
  if (elapsedMs > highScore) {
    highScore = elapsedMs;
    localStorage.setItem('pingPongHighScore', String(highScore));
  }

  highScoreValue.textContent = formatSeconds(highScore / 1000);
}

function endGame() {
  gameOver = true;
  updateHighScore();
  finalTime.textContent = formatSeconds(elapsedMs / 1000);
  bestTime.textContent = formatSeconds(highScore / 1000);
  overlay.classList.remove('hidden');
}

function movePlayer(delta) {
  if (keys['ArrowUp'] || keys['w']) {
    player.y -= paddleSpeed * delta;
  }

  if (keys['ArrowDown'] || keys['s']) {
    player.y += paddleSpeed * delta;
  }

  player.y = Math.max(0, Math.min(player.y, canvas.height - player.height));
}

function moveComputer(delta) {
  const target = ball.y - computer.height / 2 + ball.radius;
  const diff = target - computer.y;
  const maxMove = 240 * delta;
  computer.y += Math.max(-maxMove, Math.min(maxMove, diff));
  computer.y = Math.max(0, Math.min(computer.y, canvas.height - computer.height));
}

function handleBallCollision() {
  if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= canvas.height) {
    ball.vy *= -1;
  }

  if (
    ball.x - ball.radius <= player.x + player.width &&
    ball.y >= player.y &&
    ball.y <= player.y + player.height &&
    ball.vx < 0
  ) {
    const hitPos = (ball.y - (player.y + player.height / 2)) / (player.height / 2);
    const bounceAngle = hitPos * (Math.PI / 3);
    const speed = Math.min(Math.hypot(ball.vx, ball.vy) + 18, maxBallSpeed);
    ball.vx = Math.cos(bounceAngle) * speed;
    ball.vy = Math.sin(bounceAngle) * speed;
    ball.x = player.x + player.width + ball.radius;
  }

  if (
    ball.x + ball.radius >= computer.x &&
    ball.y >= computer.y &&
    ball.y <= computer.y + computer.height &&
    ball.vx > 0
  ) {
    const hitPos = (ball.y - (computer.y + computer.height / 2)) / (computer.height / 2);
    const bounceAngle = hitPos * (Math.PI / 3);
    const speed = Math.min(Math.hypot(ball.vx, ball.vy) + 20, maxBallSpeed);
    ball.vx = -Math.cos(bounceAngle) * speed;
    ball.vy = Math.sin(bounceAngle) * speed;
    ball.x = computer.x - ball.radius;
  }
}

function update(delta) {
  if (gameOver) {
    return;
  }

  elapsedMs += delta * 1000;
  timeValue.textContent = formatSeconds(elapsedMs / 1000);

  movePlayer(delta);
  moveComputer(delta);

  ball.x += ball.vx * delta;
  ball.y += ball.vy * delta;
  handleBallCollision();

  if (ball.x < -40) {
    endGame();
  }

  if (ball.x > canvas.width + 40) {
    resetBall(-1);
  }
}

function drawPaddle(paddle) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
}

function drawBall() {
  ctx.fillStyle = '#ff8a00';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawPaddle(player);
  drawPaddle(computer);
  drawBall();

  ctx.strokeStyle = '#fff';
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);
}

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const delta = Math.min((timestamp - lastTime) / 1000, 0.03);
  lastTime = timestamp;

  update(delta);
  draw();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  keys[event.key] = true;
});

window.addEventListener('keyup', (event) => {
  keys[event.key] = false;
});

restartButton.addEventListener('click', () => {
  resetGame();
});

updateHighScore();
resetGame();
requestAnimationFrame(gameLoop);
