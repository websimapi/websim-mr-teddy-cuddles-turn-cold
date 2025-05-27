class MrTeddyGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'title'; // title, playing, gameOver, victory
        
        // Camera system
        this.camera = {
            x: 0,
            y: 0,
            smoothing: 0.1
        };
        
        // Game variables
        this.player = {
            x: 400,
            y: 300,
            size: 20,
            speed: 2,
            hiding: false,
            sanity: 100,
            flashlightOn: false,
            battery: 100,
            targetX: null,
            targetY: null,
            moving: false
        };
        
        this.mrTeddy = {
            x: 100,
            y: 100,
            size: 40,
            speed: 0.5,
            state: 'wandering', // wandering, hunting, watching
            lastSeen: 0,
            image: null
        };
        
        this.gameTime = 0; // 0 = 12:00 AM, 360 = 6:00 AM
        this.gameSpeed = 0.1; // How fast time progresses
        
        // Pre-generated jumpscare images
        this.jumpscareImages = [];
        this.jumpscareImagesLoaded = false;
        
        this.rooms = [
            { x: 0, y: 0, width: 400, height: 300, name: 'Living Room' },
            { x: 400, y: 0, width: 400, height: 300, name: 'Kitchen' },
            { x: 800, y: 0, width: 300, height: 300, name: 'Dining Room' },
            { x: 0, y: 300, width: 300, height: 250, name: 'Bedroom' },
            { x: 300, y: 300, width: 250, height: 250, name: 'Bathroom' },
            { x: 550, y: 300, width: 200, height: 250, name: 'Closet' },
            { x: 750, y: 300, width: 350, height: 250, name: 'Basement' },
            { x: 0, y: 550, width: 400, height: 200, name: 'Attic' },
            { x: 400, y: 550, width: 300, height: 200, name: 'Study' }
        ];
        
        this.furniture = [
            // Living Room
            { x: 50, y: 50, width: 120, height: 60, type: 'couch', color: '#8B4513' },
            { x: 200, y: 100, width: 80, height: 80, type: 'table', color: '#654321' },
            { x: 320, y: 30, width: 60, height: 100, type: 'bookshelf', color: '#8B4513' },
            
            // Kitchen
            { x: 420, y: 20, width: 150, height: 40, type: 'counter', color: '#A0A0A0' },
            { x: 600, y: 20, width: 80, height: 60, type: 'fridge', color: '#E0E0E0' },
            { x: 450, y: 100, width: 60, height: 60, type: 'table', color: '#654321' },
            
            // Bedroom
            { x: 20, y: 320, width: 100, height: 80, type: 'bed', color: '#8B0000' },
            { x: 150, y: 320, width: 60, height: 40, type: 'dresser', color: '#8B4513' },
            { x: 220, y: 480, width: 60, height: 60, type: 'chair', color: '#654321' },
            
            // Study
            { x: 420, y: 570, width: 120, height: 60, type: 'desk', color: '#654321' },
            { x: 580, y: 570, width: 80, height: 150, type: 'bookshelf', color: '#8B4513' }
        ];
        
        this.hideSpots = [
            { x: 20, y: 380, width: 100, height: 20, name: 'Under bed' }, // Under bed
            { x: 50, y: 50, width: 120, height: 60, name: 'Behind couch' }, // Behind couch
            { x: 570, y: 320, width: 60, height: 60, name: 'In closet' },  // In closet
            { x: 420, y: 570, width: 120, height: 60, name: 'Under desk' }, // Under desk
            { x: 320, y: 30, width: 60, height: 100, name: 'Behind bookshelf' } // Behind bookshelf
        ];
        
        this.init();
    }
    
    async init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.setupAudio();
        await this.loadAssets();
        await this.preGenerateJumpscares();
        this.startTitleScreen();
    }
    
    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });
    }
    
    setupEventListeners() {
        // Title screen
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // Game controls
        document.getElementById('flashlightBtn').addEventListener('click', () => {
            this.toggleFlashlight();
        });
        
        document.getElementById('hideBtn').addEventListener('click', () => {
            this.toggleHide();
        });

        // Click to move - canvas click handler
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState !== 'playing') return;
            
            const rect = this.canvas.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;
            
            // Convert screen coordinates to world coordinates
            const worldX = clickX + this.camera.x;
            const worldY = clickY + this.camera.y;
            
            this.moveToTarget(worldX, worldY);
        });
        
        // Mobile movement controls
        const moveButtons = {
            'moveUp': { x: 0, y: -1 },
            'moveDown': { x: 0, y: 1 },
            'moveLeft': { x: -1, y: 0 },
            'moveRight': { x: 1, y: 0 }
        };
        
        Object.entries(moveButtons).forEach(([id, direction]) => {
            const btn = document.getElementById(id);
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.movePlayer(direction.x, direction.y);
            });
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                this.movePlayer(direction.x, direction.y);
            });
        });
        
        // Restart buttons
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // Keyboard controls for desktop
        document.addEventListener('keydown', (e) => {
            if (this.gameState !== 'playing') return;
            
            switch(e.code) {
                case 'ArrowUp':
                case 'KeyW':
                    this.movePlayer(0, -1);
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    this.movePlayer(0, 1);
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    this.movePlayer(-1, 0);
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    this.movePlayer(1, 0);
                    break;
                case 'Space':
                    this.toggleFlashlight();
                    break;
                case 'KeyH':
                    this.toggleHide();
                    break;
            }
        });
    }
    
    setupAudio() {
        this.audio = {
            ambient: document.getElementById('ambientAudio'),
            footsteps: document.getElementById('footstepsAudio'),
            heartbeat: document.getElementById('heartbeatAudio'),
            jumpscare: document.getElementById('jumpscareAudio')
        };
        
        // Set volumes
        this.audio.ambient.volume = 0.3;
        this.audio.footsteps.volume = 0.5;
        this.audio.heartbeat.volume = 0.6;
        this.audio.jumpscare.volume = 0.8;
    }
    
    async loadAssets() {
        // Load Mr. Teddy image
        this.mrTeddy.image = new Image();
        this.mrTeddy.image.src = 'mr-teddy.png';
        
        // Load other assets as needed
        this.playerImage = new Image();
        this.playerImage.src = 'player.png';
    }
    
    startTitleScreen() {
        this.gameState = 'title';
        document.getElementById('titleScreen').classList.remove('hidden');
        document.getElementById('gameScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.add('hidden');
    }
    
    startGame() {
        this.gameState = 'playing';
        this.gameTime = 0;
        this.player.sanity = 100;
        this.player.battery = 100;
        this.player.hiding = false;
        this.player.flashlightOn = false;
        this.player.x = 400;
        this.player.y = 300;
        
        this.mrTeddy.x = 100;
        this.mrTeddy.y = 100;
        this.mrTeddy.state = 'wandering';
        this.mrTeddy.lastSeen = 0;
        
        document.getElementById('titleScreen').classList.add('hidden');
        document.getElementById('gameScreen').classList.remove('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.add('hidden');
        
        this.audio.ambient.play();
        this.gameLoop();
    }
    
    gameLoop() {
        if (this.gameState !== 'playing') return;
        
        this.update();
        this.render();
        this.updateUI();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Update game time
        this.gameTime += this.gameSpeed;
        
        // Update camera to follow player
        this.updateCamera();
        
        // Update player movement
        this.updatePlayerMovement();
        
        // Check win condition (survive until 6 AM)
        if (this.gameTime >= 360) {
            this.gameWin();
            return;
        }
        
        // Update Mr. Teddy AI
        this.updateMrTeddy();
        
        // Check collision with Mr. Teddy
        if (this.checkCollision(this.player, this.mrTeddy) && !this.player.hiding) {
            this.gameOver();
        }
    }
    
    updateCamera() {
        const targetX = this.player.x - this.canvas.width / 2;
        const targetY = this.player.y - this.canvas.height / 2;
        
        this.camera.x += (targetX - this.camera.x) * this.camera.smoothing;
        this.camera.y += (targetY - this.camera.y) * this.camera.smoothing;
    }
    
    updateMrTeddy() {
        const distanceToPlayer = this.getDistance(this.mrTeddy, this.player);
        
        // State machine for Mr. Teddy
        switch(this.mrTeddy.state) {
            case 'wandering':
                this.mrTeddyWander();
                if (distanceToPlayer < 100 && this.player.flashlightOn) {
                    this.mrTeddy.state = 'hunting';
                    this.mrTeddy.lastSeen = Date.now();
                }
                break;
                
            case 'hunting':
                this.mrTeddyHunt();
                if (distanceToPlayer > 200 || this.player.hiding) {
                    this.mrTeddy.state = 'wandering';
                }
                break;
                
            case 'watching':
                // Mr. Teddy stays still and watches
                if (distanceToPlayer < 50) {
                    this.mrTeddy.state = 'hunting';
                }
                break;
        }
        
        // Increase difficulty over time
        const difficulty = Math.min(this.gameTime / 180, 2); // Max 2x speed at 3 AM
        this.mrTeddy.speed = 0.5 + (difficulty * 0.5);
    }
    
    mrTeddyWander() {
        // Random movement
        if (Math.random() < 0.02) {
            const angle = Math.random() * Math.PI * 2;
            this.mrTeddy.targetX = this.mrTeddy.x + Math.cos(angle) * 100;
            this.mrTeddy.targetY = this.mrTeddy.y + Math.sin(angle) * 100;
        }
        
        if (this.mrTeddy.targetX !== undefined) {
            const dx = this.mrTeddy.targetX - this.mrTeddy.x;
            const dy = this.mrTeddy.targetY - this.mrTeddy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                this.mrTeddy.x += (dx / distance) * this.mrTeddy.speed;
                this.mrTeddy.y += (dy / distance) * this.mrTeddy.speed;
            }
        }
    }
    
    mrTeddyHunt() {
        // Move towards player
        const dx = this.player.x - this.mrTeddy.x;
        const dy = this.player.y - this.mrTeddy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            this.mrTeddy.x += (dx / distance) * this.mrTeddy.speed * 1.5;
            this.mrTeddy.y += (dy / distance) * this.mrTeddy.speed * 1.5;
        }
        
        // Play heartbeat when close
        const distanceToPlayer = this.getDistance(this.mrTeddy, this.player);
        if (distanceToPlayer < 80) {
            this.audio.heartbeat.play();
            this.player.sanity = Math.max(0, this.player.sanity - 0.2);
        }
    }
    
    updatePlayerMovement() {
        if (this.player.hiding || !this.player.moving) return;
        
        const dx = this.player.targetX - this.player.x;
        const dy = this.player.targetY - this.player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 5) {
            this.player.moving = false;
            this.player.targetX = null;
            this.player.targetY = null;
            return;
        }
        
        const teddyCurrentSpeed = 0.5 + (Math.min(this.gameTime / 180, 2) * 0.5);
        const moveSpeed = teddyCurrentSpeed * 1.1;
        const moveX = (dx / distance) * moveSpeed;
        const moveY = (dy / distance) * moveSpeed;
        
        const newX = this.player.x + moveX;
        const newY = this.player.y + moveY;
        
        // Boundary checking against world bounds
        const worldBounds = this.getWorldBounds();
        if (newX > worldBounds.minX && newX < worldBounds.maxX) {
            this.player.x = newX;
        }
        if (newY > worldBounds.minY && newY < worldBounds.maxY) {
            this.player.y = newY;
        }
        
        // Play footstep sound
        if (Math.random() < 0.1) {
            this.audio.footsteps.currentTime = 0;
            this.audio.footsteps.play();
        }
    }
    
    movePlayer(dx, dy) {
        if (this.player.hiding) return;
        
        // Stop click-to-move when using keyboard/buttons
        this.player.moving = false;
        this.player.targetX = null;
        this.player.targetY = null;
        
        const newX = this.player.x + dx * this.player.speed * 3;
        const newY = this.player.y + dy * this.player.speed * 3;
        
        // Boundary checking against world bounds
        const worldBounds = this.getWorldBounds();
        if (newX > worldBounds.minX && newX < worldBounds.maxX) {
            this.player.x = newX;
        }
        if (newY > worldBounds.minY && newY < worldBounds.maxY) {
            this.player.y = newY;
        }
        
        // Play footstep sound
        if (Math.random() < 0.1) {
            this.audio.footsteps.currentTime = 0;
            this.audio.footsteps.play();
        }
    }
    
    moveToTarget(worldX, worldY) {
        if (this.player.hiding) return;
        
        this.player.targetX = worldX;
        this.player.targetY = worldY;
        this.player.moving = true;
    }
    
    toggleFlashlight() {
        if (this.player.battery > 0) {
            this.player.flashlightOn = !this.player.flashlightOn;
        }
    }
    
    toggleHide() {
        // Check if player is near a hiding spot
        const nearHideSpot = this.hideSpots.some(spot => {
            return this.getDistance(this.player, spot) < 50;
        });
        
        if (nearHideSpot) {
            this.player.hiding = !this.player.hiding;
        }
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context and apply camera transform
        this.ctx.save();
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        // Render world elements
        this.renderRooms();
        this.renderFurniture();
        this.renderHideSpots();
        
        // Render flashlight effect
        if (this.player.flashlightOn) {
            this.renderFlashlight();
        }
        
        // Render Mr. Teddy
        this.renderMrTeddy();
        
        // Render player
        this.renderPlayer();
        
        // Restore context
        this.ctx.restore();
        
        // Render UI elements (not affected by camera)
        this.renderHorrorEffects();
    }
    
    renderRooms() {
        // Room floors
        this.ctx.fillStyle = '#1a1a2e';
        this.rooms.forEach(room => {
            this.ctx.fillRect(room.x, room.y, room.width, room.height);
        });
        
        // Room walls
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 3;
        this.rooms.forEach(room => {
            this.ctx.strokeRect(room.x, room.y, room.width, room.height);
        });
        
        // Room labels (when flashlight is on)
        if (this.player.flashlightOn) {
            this.ctx.fillStyle = '#666';
            this.ctx.font = '16px Arial';
            this.rooms.forEach(room => {
                this.ctx.fillText(room.name, room.x + 10, room.y + 25);
            });
        }
    }
    
    renderFurniture() {
        this.furniture.forEach(item => {
            this.ctx.fillStyle = item.color;
            this.ctx.fillRect(item.x, item.y, item.width, item.height);
            
            // Add furniture details
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(item.x, item.y, item.width, item.height);
            
            // Add type-specific details
            if (item.type === 'bed') {
                this.ctx.fillStyle = '#400000';
                this.ctx.fillRect(item.x + 5, item.y + 5, item.width - 10, item.height - 10);
            } else if (item.type === 'bookshelf') {
                this.ctx.strokeStyle = '#654321';
                for (let i = 1; i < 4; i++) {
                    const y = item.y + (item.height / 4) * i;
                    this.ctx.beginPath();
                    this.ctx.moveTo(item.x, y);
                    this.ctx.lineTo(item.x + item.width, y);
                    this.ctx.stroke();
                }
            }
        });
    }
    
    renderHideSpots() {
        this.ctx.fillStyle = '#222';
        this.hideSpots.forEach(spot => {
            this.ctx.fillRect(spot.x, spot.y, spot.width, spot.height);
            
            // Show hide spot indicator when player is near
            const distance = this.getDistance(this.player, spot);
            if (distance < 60) {
                this.ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
                this.ctx.fillRect(spot.x - 5, spot.y - 5, spot.width + 10, spot.height + 10);
                
                // Show name
                this.ctx.fillStyle = '#00ff00';
                this.ctx.font = '12px Arial';
                this.ctx.fillText(spot.name, spot.x, spot.y - 10);
            }
        });
    }
    
    renderFlashlight() {
        const gradient = this.ctx.createRadialGradient(
            this.player.x, this.player.y, 10,
            this.player.x, this.player.y, 150
        );
        gradient.addColorStop(0, 'rgba(255, 255, 200, 0.8)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 200, 0.4)');
        gradient.addColorStop(1, 'rgba(255, 255, 200, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(this.player.x, this.player.y, 150, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    renderMrTeddy() {
        const distanceToPlayer = this.getDistance(this.mrTeddy, this.player);
        const inFlashlight = this.player.flashlightOn && distanceToPlayer < 150;
        const veryClose = distanceToPlayer < 30;
        
        if (inFlashlight || veryClose) {
            if (this.mrTeddy.image && this.mrTeddy.image.complete) {
                this.ctx.drawImage(
                    this.mrTeddy.image,
                    this.mrTeddy.x - this.mrTeddy.size/2,
                    this.mrTeddy.y - this.mrTeddy.size/2,
                    this.mrTeddy.size,
                    this.mrTeddy.size
                );
            } else {
                // Fallback rendering
                this.ctx.fillStyle = '#8B4513';
                this.ctx.beginPath();
                this.ctx.arc(this.mrTeddy.x, this.mrTeddy.y, this.mrTeddy.size/2, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Glowing red eyes
                this.ctx.fillStyle = '#ff0000';
                this.ctx.beginPath();
                this.ctx.arc(this.mrTeddy.x - 8, this.mrTeddy.y - 5, 3, 0, Math.PI * 2);
                this.ctx.arc(this.mrTeddy.x + 8, this.mrTeddy.y - 5, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }
    
    renderPlayer() {
        if (this.player.hiding) {
            this.ctx.globalAlpha = 0.3;
        }
        
        // Show movement target indicator
        if (this.player.moving && this.player.targetX !== null) {
            this.ctx.strokeStyle = 'rgba(255, 255, 0, 0.6)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(this.player.targetX, this.player.targetY, 15, 0, Math.PI * 2);
            this.ctx.stroke();
            
            // Draw line to target
            this.ctx.beginPath();
            this.ctx.moveTo(this.player.x, this.player.y);
            this.ctx.lineTo(this.player.targetX, this.player.targetY);
            this.ctx.stroke();
        }
        
        if (this.playerImage && this.playerImage.complete) {
            this.ctx.drawImage(
                this.playerImage,
                this.player.x - this.player.size/2,
                this.player.y - this.player.size/2,
                this.player.size,
                this.player.size
            );
        } else {
            this.ctx.fillStyle = '#4CAF50';
            this.ctx.beginPath();
            this.ctx.arc(this.player.x, this.player.y, this.player.size/2, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        this.ctx.globalAlpha = 1;
    }
    
    renderHorrorEffects() {
        // Screen distortion when sanity is low (UI space)
        if (this.player.sanity < 30) {
            this.ctx.fillStyle = `rgba(255, 0, 0, ${(30 - this.player.sanity) / 100})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
        
        // Static effect when very close to Mr. Teddy
        const distanceToTeddy = this.getDistance(this.player, this.mrTeddy);
        if (distanceToTeddy < 40) {
            this.renderStatic();
        }
    }
    
    renderStatic() {
        const imageData = this.ctx.createImageData(this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const value = Math.random() * 255;
            data[i] = value;     // red
            data[i + 1] = value; // green
            data[i + 2] = value; // blue
            data[i + 3] = 20;    // alpha
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }
    
    updateUI() {
        // Update time display
        const hours = Math.floor(this.gameTime / 60);
        const minutes = Math.floor(this.gameTime % 60);
        const timeString = `${12 + hours}:${minutes.toString().padStart(2, '0')} ${hours >= 6 ? 'AM' : 'AM'}`;
        document.getElementById('currentTime').textContent = timeString;
        
        // Update time progress bar
        const progress = (this.gameTime / 360) * 100;
        document.getElementById('timeProgress').style.width = `${progress}%`;
        
        // Update sanity meter
        document.getElementById('sanityLevel').style.width = `${this.player.sanity}%`;
        
        // Update battery level
        document.getElementById('batteryBar').style.width = `${this.player.battery}%`;
        if (this.player.battery < 30) {
            document.getElementById('batteryBar').style.background = '#ff0000';
        } else {
            document.getElementById('batteryBar').style.background = '#00ff00';
        }
        
        // Update flashlight button
        const flashlightBtn = document.getElementById('flashlightBtn');
        flashlightBtn.style.background = this.player.flashlightOn ? 
            'rgba(255, 255, 0, 0.7)' : 'rgba(0, 0, 0, 0.7)';
        
        // Update hide button
        const hideBtn = document.getElementById('hideBtn');
        hideBtn.style.background = this.player.hiding ? 
            'rgba(0, 255, 0, 0.7)' : 'rgba(0, 0, 0, 0.7)';
    }
    
    checkCollision(obj1, obj2) {
        const distance = this.getDistance(obj1, obj2);
        return distance < (obj1.size + obj2.size) / 2;
    }
    
    getDistance(obj1, obj2) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    async gameOver() {
        this.gameState = 'gameOver';
        this.audio.ambient.pause();
        this.audio.heartbeat.pause();
        
        // Play jumpscare immediately
        this.audio.jumpscare.play();
        await this.showJumpscare();
        
        // Show game over screen immediately after jumpscare
        document.getElementById('gameScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }
    
    gameWin() {
        this.gameState = 'victory';
        this.audio.ambient.pause();
        this.audio.heartbeat.pause();
        
        document.getElementById('gameScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.remove('hidden');
    }
    
    async preGenerateJumpscares() {
        const jumpscarePrompts = [
            "Extreme close-up of a terrifying teddy bear face with glowing red eyes, torn fabric, missing patches, sharp teeth visible through ripped mouth, dark shadows, horror movie style, very scary",
            "Horrifying teddy bear with button eyes falling out, stuffing exposed, dirty matted fur, menacing grin, dark atmospheric lighting, nightmare fuel",
            "Creepy teddy bear head tilted unnaturally, one eye missing, stitched smile torn open, blood stains on brown fur, horror movie poster style",
            "Terrifying close-up of teddy bear with cracked plastic eyes, torn ear, exposed metal framework, dystopian horror aesthetic, very frightening"
        ];
        
        try {
            for (const prompt of jumpscarePrompts) {
                const result = await websim.imageGen({
                    prompt: prompt,
                    aspect_ratio: "1:1"
                });
                this.jumpscareImages.push(result.url);
            }
            this.jumpscareImagesLoaded = true;
        } catch (error) {
            console.warn("Failed to pre-generate jumpscare images:", error);
            this.jumpscareImagesLoaded = false;
        }
    }
    
    async showJumpscare() {
        const overlay = document.getElementById('horrorOverlay');
        const jumpscareImg = document.getElementById('jumpscareImg');
        
        // Use pre-generated jumpscare image
        if (this.jumpscareImagesLoaded && this.jumpscareImages.length > 0) {
            const randomImage = this.jumpscareImages[Math.floor(Math.random() * this.jumpscareImages.length)];
            jumpscareImg.style.backgroundImage = `url(${randomImage})`;
        } else {
            // Fallback to simple scary text if images failed to load
            jumpscareImg.style.background = '#000';
            jumpscareImg.innerHTML = '<div style="color: red; font-size: 4rem; text-align: center; line-height: 100vh; font-family: Creepster;">MR. TEDDY FOUND YOU!</div>';
        }
        
        overlay.classList.remove('hidden');
        
        // Return a promise that resolves after jumpscare duration
        return new Promise(resolve => {
            setTimeout(() => {
                overlay.classList.add('hidden');
                jumpscareImg.innerHTML = '';
                resolve();
            }, 1500);
        });
    }
    
    getWorldBounds() {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        this.rooms.forEach(room => {
            minX = Math.min(minX, room.x);
            minY = Math.min(minY, room.y);
            maxX = Math.max(maxX, room.x + room.width);
            maxY = Math.max(maxY, room.y + room.height);
        });
        
        return { minX: minX + 10, minY: minY + 10, maxX: maxX - 10, maxY: maxY - 10 };
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new MrTeddyGame();
});