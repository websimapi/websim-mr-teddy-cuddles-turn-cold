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
            targetX: 400,
            targetY: 300,
            path: [],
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
        
        // Canvas click/touch for movement
        this.canvas.addEventListener('click', (e) => {
            this.handleMovementInput(e);
        });
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.handleMovementInput(e.touches[0]);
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
        
        // Check win condition (survive until 6 AM)
        if (this.gameTime >= 360) {
            this.gameWin();
            return;
        }
        
        // Update Mr. Teddy AI
        this.updateMrTeddy();
        
        // Update player
        this.updatePlayer();
        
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
    
    updatePlayer() {
        // Handle movement along path
        if (this.player.moving && this.player.path.length > 0) {
            const target = { x: this.player.targetX, y: this.player.targetY };
            const dx = target.x - this.player.x;
            const dy = target.y - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 5) {
                // Reached current waypoint, move to next
                this.player.path.shift();
                if (this.player.path.length > 0) {
                    this.player.targetX = this.player.path[0].x;
                    this.player.targetY = this.player.path[0].y;
                } else {
                    this.player.moving = false;
                }
            } else {
                // Move towards current target
                const moveSpeed = this.player.speed * 2;
                this.player.x += (dx / distance) * moveSpeed;
                this.player.y += (dy / distance) * moveSpeed;
                
                // Play footstep sound occasionally
                if (Math.random() < 0.05) {
                    this.audio.footsteps.currentTime = 0;
                    this.audio.footsteps.play();
                }
            }
        }
        
        // Drain battery when flashlight is on
        if (this.player.flashlightOn && this.player.battery > 0) {
            this.player.battery -= 0.1;
            if (this.player.battery <= 0) {
                this.player.flashlightOn = false;
            }
        }
        
        // Slowly restore sanity when hiding
        if (this.player.hiding) {
            this.player.sanity = Math.min(100, this.player.sanity + 0.1);
        }
        
        // Lose sanity when Mr. Teddy is close and visible
        const distanceToTeddy = this.getDistance(this.player, this.mrTeddy);
        if (distanceToTeddy < 60 && this.player.flashlightOn) {
            this.player.sanity = Math.max(0, this.player.sanity - 0.3);
        }
        
        // Game over if sanity reaches 0
        if (this.player.sanity <= 0) {
            this.gameOver();
        }
    }
    
    handleMovementInput(e) {
        if (this.gameState !== 'playing' || this.player.hiding) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const canvasX = (e.clientX - rect.left) * scaleX;
        const canvasY = (e.clientY - rect.top) * scaleY;
        
        // Convert to world coordinates
        const worldX = canvasX + this.camera.x;
        const worldY = canvasY + this.camera.y;
        
        this.setPlayerTarget(worldX, worldY);
    }
    
    setPlayerTarget(x, y) {
        // Check if target is within world bounds
        const worldBounds = this.getWorldBounds();
        if (x < worldBounds.minX || x > worldBounds.maxX || 
            y < worldBounds.minY || y > worldBounds.maxY) {
            return;
        }
        
        // Find path to target using simple pathfinding
        this.player.path = this.findPath(
            { x: this.player.x, y: this.player.y },
            { x: x, y: y }
        );
        
        if (this.player.path.length > 0) {
            this.player.moving = true;
            this.player.targetX = this.player.path[0].x;
            this.player.targetY = this.player.path[0].y;
        }
    }
    
    findPath(start, end) {
        // Simple pathfinding with obstacle avoidance
        const obstacles = [...this.furniture, ...this.getWallObstacles()];
        
        // Check direct line first
        if (!this.lineIntersectsObstacles(start, end, obstacles)) {
            return [end];
        }
        
        // Find waypoints around obstacles
        const waypoints = this.findWaypoints(start, end, obstacles);
        return waypoints;
    }
    
    getWallObstacles() {
        const walls = [];
        this.rooms.forEach(room => {
            // Add room boundaries as obstacles (with some padding)
            walls.push(
                { x: room.x - 5, y: room.y - 5, width: room.width + 10, height: 5 }, // Top
                { x: room.x - 5, y: room.y + room.height, width: room.width + 10, height: 5 }, // Bottom
                { x: room.x - 5, y: room.y - 5, width: 5, height: room.height + 10 }, // Left
                { x: room.x + room.width, y: room.y - 5, width: 5, height: room.height + 10 } // Right
            );
        });
        return walls;
    }
    
    lineIntersectsObstacles(start, end, obstacles) {
        return obstacles.some(obstacle => 
            this.lineIntersectsRect(start, end, obstacle)
        );
    }
    
    lineIntersectsRect(start, end, rect) {
        // Check if line from start to end intersects with rectangle
        const x1 = start.x, y1 = start.y;
        const x2 = end.x, y2 = end.y;
        const rx = rect.x, ry = rect.y;
        const rw = rect.width, rh = rect.height;
        
        // Check intersection with each edge of rectangle
        return this.lineIntersectsLine(x1, y1, x2, y2, rx, ry, rx + rw, ry) ||
               this.lineIntersectsLine(x1, y1, x2, y2, rx + rw, ry, rx + rw, ry + rh) ||
               this.lineIntersectsLine(x1, y1, x2, y2, rx + rw, ry + rh, rx, ry + rh) ||
               this.lineIntersectsLine(x1, y1, x2, y2, rx, ry + rh, rx, ry);
    }
    
    lineIntersectsLine(x1, y1, x2, y2, x3, y3, x4, y4) {
        const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        if (denom === 0) return false;
        
        const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
        const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
        
        return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    }
    
    findWaypoints(start, end, obstacles) {
        // Simple waypoint finding - go around obstacles
        const waypoints = [];
        let current = start;
        
        for (let obstacle of obstacles) {
            if (this.lineIntersectsRect(current, end, obstacle)) {
                // Find best corner to go around
                const corners = [
                    { x: obstacle.x - 10, y: obstacle.y - 10 },
                    { x: obstacle.x + obstacle.width + 10, y: obstacle.y - 10 },
                    { x: obstacle.x + obstacle.width + 10, y: obstacle.y + obstacle.height + 10 },
                    { x: obstacle.x - 10, y: obstacle.y + obstacle.height + 10 }
                ];
                
                let bestCorner = null;
                let bestDistance = Infinity;
                
                for (let corner of corners) {
                    const dist = this.getDistance(current, corner) + this.getDistance(corner, end);
                    if (dist < bestDistance && 
                        !this.lineIntersectsObstacles(current, corner, obstacles) &&
                        !this.lineIntersectsObstacles(corner, end, obstacles)) {
                        bestDistance = dist;
                        bestCorner = corner;
                    }
                }
                
                if (bestCorner) {
                    waypoints.push(bestCorner);
                    current = bestCorner;
                }
            }
        }
        
        waypoints.push(end);
        return waypoints;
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
        
        // Show movement path for debugging (optional)
        if (this.player.path.length > 0) {
            this.ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(this.player.x, this.player.y);
            this.player.path.forEach(point => {
                this.ctx.lineTo(point.x, point.y);
            });
            this.ctx.stroke();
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
        
        // Play jumpscare
        this.audio.jumpscare.play();
        this.showJumpscare();
        
        setTimeout(() => {
            document.getElementById('gameScreen').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.remove('hidden');
        }, 2000);
    }
    
    gameWin() {
        this.gameState = 'victory';
        this.audio.ambient.pause();
        this.audio.heartbeat.pause();
        
        document.getElementById('gameScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.remove('hidden');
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
        }, 1500);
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