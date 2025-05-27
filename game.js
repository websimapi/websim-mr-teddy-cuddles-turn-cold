class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'title';
        
        // Game settings
        this.roomWidth = 800;
        this.roomHeight = 600;
        this.cameraX = 0;
        this.cameraY = 0;
        
        // Player
        this.player = {
            x: 100,
            y: 100,
            width: 32,
            height: 32,
            speed: 2,
            sprite: new Image(),
            hidden: false
        };
        
        // Mr. Teddy
        this.teddy = {
            x: 600,
            y: 400,
            width: 48,
            height: 48,
            speed: 0.5,
            sprite: new Image(),
            lastPlayerPos: { x: 0, y: 0 },
            huntCooldown: 0,
            isHunting: false
        };
        
        // Game stats
        this.time = 0; // 0 = midnight, 360 = 6am
        this.sanity = 100;
        this.flashlightOn = false;
        this.battery = 100;
        
        // Input
        this.keys = {};
        this.mousePos = { x: 0, y: 0 };
        this.clickToMove = { x: null, y: null };
        
        // Audio
        this.audio = {
            ambient: document.getElementById('ambientAudio'),
            footsteps: document.getElementById('footstepsAudio'),
            heartbeat: document.getElementById('heartbeatAudio'),
            jumpscare: document.getElementById('jumpscareAudio')
        };
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.loadAssets();
        this.setupEventListeners();
        this.setupUI();
    }
    
    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });
    }
    
    loadAssets() {
        this.player.sprite.src = 'player.png';
        this.teddy.sprite.src = 'mr-teddy.png';
        
        // Ensure sprites are loaded before starting
        this.player.sprite.onload = () => {
            console.log('Player sprite loaded');
        };
        this.teddy.sprite.onload = () => {
            console.log('Teddy sprite loaded');
        };
    }
    
    setupEventListeners() {
        // Keyboard
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse/Touch
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState === 'playing') {
                const rect = this.canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                // Convert screen coordinates to world coordinates
                this.clickToMove.x = x + this.cameraX - this.canvas.width / 2;
                this.clickToMove.y = y + this.cameraY - this.canvas.height / 2;
            }
        });
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing') {
                const rect = this.canvas.getBoundingClientRect();
                const touch = e.touches[0];
                const x = touch.clientX - rect.left;
                const y = touch.clientY - rect.top;
                
                this.clickToMove.x = x + this.cameraX - this.canvas.width / 2;
                this.clickToMove.y = y + this.cameraY - this.canvas.height / 2;
            }
        });
        
        // Mobile controls
        this.setupMobileControls();
        
        // UI buttons
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.startGame());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startGame());
        document.getElementById('flashlightBtn').addEventListener('click', () => this.toggleFlashlight());
        document.getElementById('hideBtn').addEventListener('click', () => this.toggleHide());
    }
    
    setupMobileControls() {
        const controls = {
            'moveUp': { x: 0, y: -1 },
            'moveDown': { x: 0, y: 1 },
            'moveLeft': { x: -1, y: 0 },
            'moveRight': { x: 1, y: 0 }
        };
        
        Object.keys(controls).forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    const dir = controls[id];
                    this.keys[`mobile_${dir.x}_${dir.y}`] = true;
                });
                
                btn.addEventListener('touchend', (e) => {
                    e.preventDefault();
                    const dir = controls[id];
                    this.keys[`mobile_${dir.x}_${dir.y}`] = false;
                });
            }
        });
    }
    
    setupUI() {
        // Set initial UI values
        this.updateUI();
    }
    
    startGame() {
        this.gameState = 'playing';
        this.time = 0;
        this.sanity = 100;
        this.battery = 100;
        this.flashlightOn = false;
        this.player.hidden = false;
        
        // Reset positions
        this.player.x = 100;
        this.player.y = 100;
        this.teddy.x = 600;
        this.teddy.y = 400;
        this.teddy.isHunting = false;
        this.teddy.huntCooldown = 0;
        
        // Show game screen
        document.getElementById('titleScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.add('hidden');
        document.getElementById('gameScreen').classList.remove('hidden');
        
        // Start audio
        this.audio.ambient.play();
        
        // Start game loop
        this.gameLoop();
    }
    
    gameLoop() {
        if (this.gameState === 'playing') {
            this.update();
            this.render();
            requestAnimationFrame(() => this.gameLoop());
        }
    }
    
    update() {
        this.updatePlayer();
        this.updateTeddy();
        this.updateGame();
        this.updateCamera();
        this.updateUI();
    }
    
    updatePlayer() {
        let moveX = 0;
        let moveY = 0;
        
        // Keyboard input
        if (this.keys['w'] || this.keys['arrowup'] || this.keys['mobile_0_-1']) moveY -= 1;
        if (this.keys['s'] || this.keys['arrowdown'] || this.keys['mobile_0_1']) moveY += 1;
        if (this.keys['a'] || this.keys['arrowleft'] || this.keys['mobile_-1_0']) moveX -= 1;
        if (this.keys['d'] || this.keys['arrowright'] || this.keys['mobile_1_0']) moveX += 1;
        
        // Click to move
        if (this.clickToMove.x !== null) {
            const dx = this.clickToMove.x - this.player.x;
            const dy = this.clickToMove.y - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                moveX = dx / distance;
                moveY = dy / distance;
            } else {
                this.clickToMove.x = null;
                this.clickToMove.y = null;
            }
        }
        
        // Apply movement
        if (moveX !== 0 || moveY !== 0) {
            this.player.x += moveX * this.player.speed;
            this.player.y += moveY * this.player.speed;
            
            // Keep player in bounds
            this.player.x = Math.max(0, Math.min(this.roomWidth - this.player.width, this.player.x));
            this.player.y = Math.max(0, Math.min(this.roomHeight - this.player.height, this.player.y));
            
            // Play footstep sound occasionally
            if (Math.random() < 0.1) {
                this.audio.footsteps.currentTime = 0;
                this.audio.footsteps.play();
            }
        }
    }
    
    updateTeddy() {
        // Hunt behavior
        if (!this.teddy.isHunting && this.teddy.huntCooldown <= 0) {
            if (Math.random() < 0.01) { // 1% chance per frame to start hunting
                this.teddy.isHunting = true;
                this.teddy.lastPlayerPos.x = this.player.x;
                this.teddy.lastPlayerPos.y = this.player.y;
            }
        }
        
        if (this.teddy.isHunting) {
            // Move towards last known player position
            const dx = this.teddy.lastPlayerPos.x - this.teddy.x;
            const dy = this.teddy.lastPlayerPos.y - this.teddy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 10) {
                this.teddy.x += (dx / distance) * this.teddy.speed;
                this.teddy.y += (dy / distance) * this.teddy.speed;
            } else {
                this.teddy.isHunting = false;
                this.teddy.huntCooldown = 300; // 5 seconds at 60fps
            }
            
            // Update player position if player is visible
            if (!this.player.hidden && this.flashlightOn) {
                this.teddy.lastPlayerPos.x = this.player.x;
                this.teddy.lastPlayerPos.y = this.player.y;
            }
        }
        
        if (this.teddy.huntCooldown > 0) {
            this.teddy.huntCooldown--;
        }
        
        // Check collision with player
        const dx = this.player.x - this.teddy.x;
        const dy = this.player.y - this.teddy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 50 && !this.player.hidden) {
            this.gameOver();
        }
    }
    
    updateGame() {
        // Time progression
        this.time += 0.1;
        
        // Battery drain when flashlight is on
        if (this.flashlightOn && this.battery > 0) {
            this.battery -= 0.05;
            if (this.battery <= 0) {
                this.battery = 0;
                this.flashlightOn = false;
            }
        }
        
        // Sanity effects
        if (this.flashlightOn) {
            this.sanity = Math.min(100, this.sanity + 0.02);
        } else {
            this.sanity = Math.max(0, this.sanity - 0.01);
        }
        
        // Heartbeat when sanity is low
        if (this.sanity < 30) {
            if (this.audio.heartbeat.paused) {
                this.audio.heartbeat.play();
            }
        } else {
            this.audio.heartbeat.pause();
        }
        
        // Check win condition
        if (this.time >= 360) { // 6 AM
            this.victory();
        }
        
        // Check lose condition
        if (this.sanity <= 0) {
            this.gameOver();
        }
    }
    
    updateCamera() {
        // Follow player
        this.cameraX = this.player.x - this.canvas.width / 2;
        this.cameraY = this.player.y - this.canvas.height / 2;
        
        // Keep camera in bounds
        this.cameraX = Math.max(0, Math.min(this.roomWidth - this.canvas.width, this.cameraX));
        this.cameraY = Math.max(0, Math.min(this.roomHeight - this.canvas.height, this.cameraY));
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#001122';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context for camera transform
        this.ctx.save();
        this.ctx.translate(-this.cameraX, -this.cameraY);
        
        // Draw room background
        this.ctx.fillStyle = '#002244';
        this.ctx.fillRect(0, 0, this.roomWidth, this.roomHeight);
        
        // Draw room walls
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(0, 0, this.roomWidth, this.roomHeight);
        
        // Draw furniture/obstacles
        this.drawFurniture();
        
        // Draw teddy (if visible)
        if (this.flashlightOn || this.teddy.isHunting) {
            if (this.teddy.sprite.complete && this.teddy.sprite.naturalHeight !== 0) {
                this.ctx.drawImage(this.teddy.sprite, this.teddy.x, this.teddy.y, this.teddy.width, this.teddy.height);
            } else {
                // Fallback: draw a simple rectangle if sprite isn't loaded
                this.ctx.fillStyle = '#ff0000';
                this.ctx.fillRect(this.teddy.x, this.teddy.y, this.teddy.width, this.teddy.height);
            }
        }
        
        // Draw player
        if (!this.player.hidden) {
            if (this.player.sprite.complete && this.player.sprite.naturalHeight !== 0) {
                this.ctx.drawImage(this.player.sprite, this.player.x, this.player.y, this.player.width, this.player.height);
            } else {
                // Fallback: draw a simple rectangle if sprite isn't loaded
                this.ctx.fillStyle = '#00ff00';
                this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
            }
        }
        
        // Draw flashlight effect
        if (this.flashlightOn && this.battery > 0) {
            this.drawFlashlight();
        }
        
        // Restore context
        this.ctx.restore();
        
        // Draw darkness overlay
        if (!this.flashlightOn || this.battery <= 0) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
    
    drawFurniture() {
        // Simple furniture representation
        this.ctx.fillStyle = '#8B4513';
        
        // Bed
        this.ctx.fillRect(50, 450, 120, 80);
        
        // Dresser
        this.ctx.fillRect(600, 50, 80, 60);
        
        // Closet
        this.ctx.fillRect(700, 400, 60, 120);
        
        // Chair
        this.ctx.fillRect(300, 200, 40, 40);
    }
    
    drawFlashlight() {
        const gradient = this.ctx.createRadialGradient(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            0,
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            100
        );
        
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            100,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
    }
    
    updateUI() {
        // Time display
        const hours = Math.floor(this.time / 60);
        const minutes = Math.floor(this.time % 60);
        const timeString = `${12 + hours}:${minutes.toString().padStart(2, '0')} AM`;
        document.getElementById('currentTime').textContent = timeString;
        
        const timeProgress = (this.time / 360) * 100;
        document.getElementById('timeProgress').style.width = `${timeProgress}%`;
        
        // Sanity meter
        document.getElementById('sanityLevel').style.width = `${this.sanity}%`;
        
        // Battery level
        document.getElementById('batteryBar').style.width = `${this.battery}%`;
        
        // Flashlight button
        const flashlightBtn = document.getElementById('flashlightBtn');
        flashlightBtn.style.opacity = this.flashlightOn ? '1' : '0.5';
        
        // Hide button
        const hideBtn = document.getElementById('hideBtn');
        hideBtn.style.opacity = this.player.hidden ? '1' : '0.5';
    }
    
    toggleFlashlight() {
        if (this.battery > 0) {
            this.flashlightOn = !this.flashlightOn;
        }
    }
    
    toggleHide() {
        this.player.hidden = !this.player.hidden;
    }
    
    async gameOver() {
        this.gameState = 'gameOver';
        this.audio.ambient.pause();
        this.audio.heartbeat.pause();
        
        // Play jumpscare
        this.audio.jumpscare.play();
        this.showJumpscare();
        
        setTimeout(() => {
            document.getElementById('gameScreen').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.remove('hidden');
        }, 8000); 
    }
    
    async showJumpscare() {
        const overlay = document.getElementById('horrorOverlay');
        const jumpscareImg = document.getElementById('jumpscareImg');
        
        // Generate jumpscare image
        const result = await websim.imageGen({
            prompt: "Extreme close-up of a terrifying teddy bear face with glowing red eyes, torn fabric, missing patches, sharp teeth visible through ripped mouth, dark shadows, horror movie style, very scary",
            aspect_ratio: "1:1"
        });
        
        jumpscareImg.style.backgroundImage = `url(${result.url})`;
        overlay.classList.remove('hidden');
        
        setTimeout(() => {
            overlay.classList.add('hidden');
        }, 7500); 
    }
    
    victory() {
        this.gameState = 'victory';
        this.audio.ambient.pause();
        this.audio.heartbeat.pause();
        
        document.getElementById('gameScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.remove('hidden');
    }
}

// Start the game when page loads
window.addEventListener('load', () => {
    new Game();
});