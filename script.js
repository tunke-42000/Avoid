const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');

// UI Elements
const scoreDisplay = document.getElementById('score-display');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');

// We use a low internal resolution for the retro look
const GAME_WIDTH = 320;
const GAME_HEIGHT = 240;

// Game State
let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let lastTime = 0;
let spawnTimer = 0;
let difficultyMultiplier = 1;

// Player (The cursor)
const player = {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2,
    size: 4, // half-width of the square
    color: '#00e5ff'
};

// Obstacles
let obstacles = [];

// Input tracking (internal coords)
let mouseX = GAME_WIDTH / 2;
let mouseY = GAME_HEIGHT / 2;

// Track if mouse is in screen
let isMouseInside = false;

container.addEventListener('mouseenter', () => isMouseInside = true);
container.addEventListener('mouseleave', () => isMouseInside = false);

container.addEventListener('mousemove', (e) => {
    const rect = container.getBoundingClientRect();
    // Calculate the scale between CSS size and internal 320x240 size
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    
    mouseX = (e.clientX - rect.left) * scaleX;
    mouseY = (e.clientY - rect.top) * scaleY;
});

// Click to start or restart
container.addEventListener('mousedown', () => {
    if (gameState === 'START') {
        startGame();
    } else if (gameState === 'GAMEOVER') {
        startGame();
    }
});

function startGame() {
    gameState = 'PLAYING';
    score = 0;
    obstacles = [];
    difficultyMultiplier = 1;
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
    
    // Snap player to current mouse if it's within canvas
    if (isMouseInside) {
        player.x = mouseX;
        player.y = mouseY;
    }
    
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = 'GAMEOVER';
    finalScoreDisplay.textContent = `SCORE: ${Math.floor(score)}`;
    gameOverScreen.classList.add('active');
}

function spawnObstacle() {
    // Generate an obstacle size (pixelated factor, so integers are best)
    const size = Math.floor(Math.random() * 8) + 4; // 4 to 11
    const speed = (Math.random() * 50 + 50) * difficultyMultiplier; // pixels per second
    const x = Math.floor(Math.random() * (GAME_WIDTH - size * 2)) + size;
    
    // Color palette for retro enemies
    const colors = ['#ff003c', '#ffeb3b', '#e91e63', '#ff9800', '#76ff03'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    obstacles.push({
        x: x,
        y: -size,
        size: size,
        speed: speed,
        color: color
    });
}

function update(deltaTime) {
    if (gameState !== 'PLAYING') return;

    // Follow mouse tightly (snappy but slightly interpolated)
    // If we want raw following: player.x = mouseX
    player.x += (mouseX - player.x) * 0.9;
    player.y += (mouseY - player.y) * 0.9;

    // Clamp player to screen
    player.x = Math.max(player.size, Math.min(GAME_WIDTH - player.size, player.x));
    player.y = Math.max(player.size, Math.min(GAME_HEIGHT - player.size, player.y));

    // Increase difficulty over time
    difficultyMultiplier += deltaTime * 0.00003;

    // Increment Score
    score += deltaTime * 0.015 * difficultyMultiplier;
    scoreDisplay.textContent = `SCORE: ${Math.floor(score).toString().padStart(5, '0')}`;

    // Spawn Obstacles
    spawnTimer += deltaTime;
    // Lower interval means more obstacles. Clamp to a minimum interval (e.g., 50ms)
    const spawnRate = Math.max(80, 800 - difficultyMultiplier * 150);
    if (spawnTimer > spawnRate) {
        spawnObstacle();
        // Slightly random spawn timer reset
        spawnTimer = -(Math.random() * 50);
    }

    // Update Obstacles & Check Collision
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.y += obs.speed * (deltaTime / 1000);

        // AABB Collision detection (Squares)
        // Hitbox is slightly smaller than visual size for fairness
        const hitboxMargin = 1;
        const pSize = player.size - hitboxMargin;
        const oSize = obs.size - hitboxMargin;

        if (
            player.x - pSize < obs.x + oSize &&
            player.x + pSize > obs.x - oSize &&
            player.y - pSize < obs.y + oSize &&
            player.y + pSize > obs.y - oSize
        ) {
            gameOver();
        }

        // Remove off-screen obstacles
        if (obs.y - obs.size > GAME_HEIGHT) {
            obstacles.splice(i, 1);
        }
    }
}

function draw() {
    // Clear screen with solid black
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (gameState === 'START') return;

    // Draw Obstacles
    for (let obs of obstacles) {
        ctx.fillStyle = obs.color;
        // pixelated square dropping
        const drawX = Math.floor(obs.x - obs.size);
        const drawY = Math.floor(obs.y - obs.size);
        const drawSize = Math.floor(obs.size * 2);
        
        ctx.fillRect(drawX, drawY, drawSize, drawSize);
        
        // Add a slight highlight for retro block depth
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(drawX, drawY, drawSize, 2);
    }

    // Draw Player
    if (gameState === 'PLAYING') {
        const px = Math.floor(player.x - player.size);
        const py = Math.floor(player.y - player.size);
        const pSize = Math.floor(player.size * 2);

        ctx.fillStyle = player.color;
        ctx.fillRect(px, py, pSize, pSize);
        
        // Player highlight
        ctx.fillStyle = '#fff';
        ctx.fillRect(px, py, pSize, 2);
    }
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    update(deltaTime);
    draw();

    if (gameState === 'PLAYING' || gameState === 'GAMEOVER') {
        requestAnimationFrame(gameLoop);
    }
}

// Initial draw to set background
draw();
