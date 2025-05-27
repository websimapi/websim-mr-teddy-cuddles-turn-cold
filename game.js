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
            state: 'wandering', // wandering, hunting, watching, transitioning
            lastSeen: 0,
            image: null,
            currentRoom: 0,
            targetRoom: null,
            targetDoorway: null,
            pathToPlayer: [],
            stateTimer: 0,
            huntingCooldown: 0
        };
        
        this.gameTime = 0; // 0 = 12:00 AM, 360 = 6:00 AM
        this.gameSpeed = 0.1; // How fast time progresses
        
        // Pre-generated jumpscare images
        this.jumpscareImages = [];
        this.jumpscareImagesLoaded = false;
        
        this.rooms = [
            // Ground Floor
            { x: 0, y: 0, width: 500, height: 400, name: 'Living Room', floor: 0 },
            { x: 500, y: 0, width: 450, height: 400, name: 'Kitchen', floor: 0 },
            { x: 950, y: 0, width: 350, height: 400, name: 'Dining Room', floor: 0 },
            { x: 1300, y: 0, width: 300, height: 400, name: 'Pantry', floor: 0 },
            { x: 0, y: 400, width: 400, height: 350, name: 'Master Bedroom', floor: 0 },
            { x: 400, y: 400, width: 300, height: 350, name: 'Bathroom', floor: 0 },
            { x: 700, y: 400, width: 250, height: 350, name: 'Guest Bedroom', floor: 0 },
            { x: 950, y: 400, width: 350, height: 350, name: 'Study', floor: 0 },
            { x: 1300, y: 400, width: 300, height: 350, name: 'Utility Room', floor: 0 },
            
            // Basement
            { x: 0, y: 750, width: 600, height: 400, name: 'Basement Storage', floor: -1 },
            { x: 600, y: 750, width: 400, height: 200, name: 'Boiler Room', floor: -1 },
            { x: 1000, y: 750, width: 300, height: 200, name: 'Wine Cellar', floor: -1 },
            { x: 600, y: 950, width: 400, height: 200, name: 'Workshop', floor: -1 },
            { x: 1000, y: 950, width: 300, height: 200, name: 'Storage Closet', floor: -1 },
            
            // Upstairs
            { x: 0, y: -400, width: 400, height: 400, name: 'Attic', floor: 1 },
            { x: 400, y: -400, width: 350, height: 200, name: 'Child Bedroom', floor: 1 },
            { x: 750, y: -400, width: 250, height: 200, name: 'Upstairs Bathroom', floor: 1 },
            { x: 1000, y: -400, width: 300, height: 200, name: 'Spare Room', floor: 1 },
            { x: 400, y: -200, width: 600, height: 200, name: 'Hallway', floor: 1 }
        ];
        
        // Room connections (doorways)
        this.doorways = [
            // Ground floor connections
            { from: 0, to: 1, x: 500, y: 150, width: 20, height: 80 }, // Living to Kitchen
            { from: 1, to: 2, x: 950, y: 150, width: 20, height: 80 }, // Kitchen to Dining
            { from: 2, to: 3, x: 1300, y: 150, width: 20, height: 80 }, // Dining to Pantry
            { from: 0, to: 4, x: 150, y: 400, width: 80, height: 20 }, // Living to Master Bedroom
            { from: 4, to: 5, x: 400, y: 500, width: 20, height: 80 }, // Master Bedroom to Bathroom
            { from: 1, to: 6, x: 750, y: 400, width: 80, height: 20 }, // Kitchen to Guest Bedroom
            { from: 2, to: 7, x: 1100, y: 400, width: 80, height: 20 }, // Dining to Study
            { from: 7, to: 8, x: 1300, y: 500, width: 20, height: 80 }, // Study to Utility
            
            // Basement connections
            { from: 9, to: 10, x: 600, y: 850, width: 20, height: 80 }, // Basement to Boiler
            { from: 10, to: 11, x: 1000, y: 850, width: 20, height: 80 }, // Boiler to Wine
            { from: 10, to: 12, x: 750, y: 950, width: 80, height: 20 }, // Boiler to Workshop
            { from: 12, to: 13, x: 1000, y: 1050, width: 20, height: 80 }, // Workshop to Storage
            
            // Upstairs connections
            { from: 14, to: 15, x: 400, y: -300, width: 20, height: 80 }, // Attic to Child Bedroom
            { from: 15, to: 16, x: 750, y: -300, width: 20, height: 80 }, // Child to Upstairs Bath
            { from: 16, to: 17, x: 1000, y: -300, width: 20, height: 80 }, // Bath to Spare
            { from: 15, to: 18, x: 500, y: -200, width: 80, height: 20 }, // Child to Hallway
            
            // Stairs (floor connections)
            { from: 0, to: 9, x: 50, y: 750, width: 60, height: 20, type: 'stairs' }, // Living to Basement
            { from: 0, to: 14, x: 50, y: -400, width: 60, height: 20, type: 'stairs' } // Living to Attic
        ];
        
        // Pathfinding grid
        this.gridSize = 20;
        this.pathfindingGrid = null;
        this.playerPath = [];
        this.pathIndex = 0;
        
        this.furniture = [
            // Living Room
            { x: 50, y: 50, width: 150, height: 80, type: 'couch', color: '#8B4513' },
            { x: 250, y: 120, width: 100, height: 100, type: 'coffee_table', color: '#654321' },
            { x: 400, y: 30, width: 80, height: 120, type: 'bookshelf', color: '#8B4513' },
            { x: 30, y: 200, width: 120, height: 60, type: 'tv_stand', color: '#444' },
            { x: 350, y: 250, width: 80, height: 80, type: 'armchair', color: '#654321' },
            
            // Kitchen
            { x: 520, y: 20, width: 200, height: 50, type: 'counter', color: '#A0A0A0' },
            { x: 750, y: 20, width: 100, height: 80, type: 'fridge', color: '#E0E0E0' },
            { x: 600, y: 150, width: 80, height: 80, type: 'dining_table', color: '#654321' },
            { x: 520, y: 300, width: 60, height: 60, type: 'stove', color: '#666' },
            { x: 800, y: 300, width: 120, height: 50, type: 'sink', color: '#A0A0A0' },
            
            // Dining Room
            { x: 1000, y: 100, width: 200, height: 120, type: 'dining_table', color: '#654321' },
            { x: 980, y: 80, width: 40, height: 40, type: 'chair', color: '#8B4513' },
            { x: 1220, y: 80, width: 40, height: 40, type: 'chair', color: '#8B4513' },
            { x: 1250, y: 250, width: 40, height: 100, type: 'china_cabinet', color: '#654321' },
            
            // Master Bedroom
            { x: 30, y: 430, width: 140, height: 100, type: 'bed', color: '#8B0000' },
            { x: 200, y: 430, width: 80, height: 50, type: 'dresser', color: '#8B4513' },
            { x: 300, y: 600, width: 80, height: 80, type: 'wardrobe', color: '#654321' },
            { x: 50, y: 650, width: 60, height: 60, type: 'nightstand', color: '#8B4513' },
            
            // Study
            { x: 970, y: 450, width: 150, height: 80, type: 'desk', color: '#654321' },
            { x: 1200, y: 450, width: 80, height: 200, type: 'bookshelf', color: '#8B4513' },
            { x: 950, y: 600, width: 60, height: 60, type: 'chair', color: '#654321' },
            { x: 1250, y: 650, width: 40, height: 80, type: 'filing_cabinet', color: '#666' },
            
            // Basement Storage
            { x: 50, y: 780, width: 100, height: 60, type: 'storage_box', color: '#8B4513' },
            { x: 200, y: 800, width: 80, height: 80, type: 'storage_box', color: '#654321' },
            { x: 400, y: 900, width: 120, height: 60, type: 'workbench', color: '#666' },
            { x: 500, y: 1000, width: 80, height: 100, type: 'shelving', color: '#8B4513' },
            
            // Child Bedroom (upstairs)
            { x: 420, y: -380, width: 100, height: 70, type: 'bed', color: '#FF69B4' },
            { x: 600, y: -380, width: 60, height: 40, type: 'toy_chest', color: '#8B4513' },
            { x: 700, y: -350, width: 40, height: 80, type: 'bookshelf', color: '#654321' },
            { x: 450, y: -280, width: 40, height: 40, type: 'chair', color: '#FF69B4' }
        ];
        
        this.hideSpots = [
            // Ground floor
            { x: 30, y: 500, width: 140, height: 30, name: 'Under master bed' },
            { x: 50, y: 50, width: 150, height: 80, name: 'Behind living room couch' },
            { x: 970, y: 450, width: 150, height: 80, name: 'Under study desk' },
            { x: 300, y: 600, width: 80, height: 80, name: 'Inside wardrobe' },
            { x: 750, y: 20, width: 100, height: 80, name: 'Behind fridge' },
            
            // Basement
            { x: 400, y: 900, width: 120, height: 60, name: 'Under workbench' },
            { x: 50, y: 780, width: 100, height: 60, name: 'Behind storage boxes' },
            
            // Upstairs
            { x: 420, y: -350, width: 100, height: 30, name: 'Under child bed' },
            { x: 600, y: -380, width: 60, height: 40, name: 'Inside toy chest' },
            
            // Closets and pantries
            { x: 1320, y: 50, width: 60, height: 100, name: 'In pantry' },
            { x: 1320, y: 450, width: 60, height: 100, name: 'In utility closet' }
        ];
        
        this.init();
    }
    
    async init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.setupAudio();
        await this.loadAssets();
        this.generatePathfindingGrid();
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
        this.mrTeddy.stateTimer++;
        
        // Update current room
        this.mrTeddy.currentRoom = this.getCurrentRoom(this.mrTeddy);
        const playerRoom = this.getCurrentRoom(this.player);
        
        // State machine for Mr. Teddy
        switch(this.mrTeddy.state) {
            case 'wandering':
                this.mrTeddyWander();
                
                // Check if player is spotted
                if (distanceToPlayer < 120 && this.player.flashlightOn && this.mrTeddy.huntingCooldown <= 0) {
                    this.mrTeddy.state = 'hunting';
                    this.mrTeddy.lastSeen = Date.now();
                    this.mrTeddy.huntingCooldown = 300; // Cooldown before next hunt
                    this.mrTeddy.stateTimer = 0;
                }
                
                // Occasionally move to player's room if nearby
                if (Math.random() < 0.001 && playerRoom !== -1 && this.mrTeddy.currentRoom !== playerRoom) {
                    this.mrTeddy.targetRoom = playerRoom;
                    this.mrTeddy.state = 'transitioning';
                    this.mrTeddy.stateTimer = 0;
                }
                break;
                
            case 'hunting':
                this.mrTeddyHunt();
                
                // Stop hunting if player hides or gets far away, or after timeout
                if (this.player.hiding || distanceToPlayer > 300 || this.mrTeddy.stateTimer > 600) {
                    this.mrTeddy.state = 'wandering';
                    this.mrTeddy.stateTimer = 0;
                }
                break;
                
            case 'transitioning':
                this.mrTeddyTransition();
                break;
                
            case 'watching':
                // Mr. Teddy stays still and watches
                if (distanceToPlayer < 60 && !this.player.hiding) {
                    this.mrTeddy.state = 'hunting';
                    this.mrTeddy.stateTimer = 0;
                }
                
                // Stop watching after a while
                if (this.mrTeddy.stateTimer > 200) {
                    this.mrTeddy.state = 'wandering';
                    this.mrTeddy.stateTimer = 0;
                }
                break;
        }
        
        // Decrease hunting cooldown
        if (this.mrTeddy.huntingCooldown > 0) {
            this.mrTeddy.huntingCooldown--;
        }
        
        // Increase difficulty over time
        const difficulty = Math.min(this.gameTime / 180, 2.5); // Max 2.5x speed at 3 AM
        this.mrTeddy.speed = 0.5 + (difficulty * 0.7);
    }
    
    mrTeddyWander() {
        // Room-based wandering with occasional room changes
        if (this.mrTeddy.targetRoom === null && Math.random() < 0.005) {
            // Pick a random connected room
            const connectedRooms = this.getConnectedRooms(this.mrTeddy.currentRoom);
            if (connectedRooms.length > 0) {
                this.mrTeddy.targetRoom = connectedRooms[Math.floor(Math.random() * connectedRooms.length)];
                this.mrTeddy.state = 'transitioning';
                return;
            }
        }
        
        // Wander within current room
        if (Math.random() < 0.02) {
            const currentRoom = this.rooms[this.mrTeddy.currentRoom];
            if (currentRoom) {
                this.mrTeddy.targetX = currentRoom.x + Math.random() * currentRoom.width;
                this.mrTeddy.targetY = currentRoom.y + Math.random() * currentRoom.height;
            }
        }
        
        this.moveToTarget(this.mrTeddy, this.mrTeddy.targetX, this.mrTeddy.targetY, this.mrTeddy.speed);
    }
    
    mrTeddyTransition() {
        if (this.mrTeddy.targetRoom === null) {
            this.mrTeddy.state = 'wandering';
            return;
        }
        
        // Find path to target room
        if (!this.mrTeddy.targetDoorway) {
            this.mrTeddy.targetDoorway = this.findDoorwayToRoom(this.mrTeddy.currentRoom, this.mrTeddy.targetRoom);
        }
        
        if (this.mrTeddy.targetDoorway) {
            // Move to doorway
            const doorway = this.mrTeddy.targetDoorway;
            const doorCenterX = doorway.x + doorway.width / 2;
            const doorCenterY = doorway.y + doorway.height / 2;
            
            this.moveToTarget(this.mrTeddy, doorCenterX, doorCenterY, this.mrTeddy.speed * 1.2);
            
            // Check if reached doorway
            const distanceToDoor = this.getDistance(this.mrTeddy, { x: doorCenterX, y: doorCenterY });
            if (distanceToDoor < 20) {
                // Move through doorway
                const targetRoom = this.rooms[this.mrTeddy.targetRoom];
                this.mrTeddy.x = targetRoom.x + targetRoom.width / 2;
                this.mrTeddy.y = targetRoom.y + targetRoom.height / 2;
                
                // Reset transition state
                this.mrTeddy.targetRoom = null;
                this.mrTeddy.targetDoorway = null;
                this.mrTeddy.state = 'wandering';
                this.mrTeddy.stateTimer = 0;
            }
        } else {
            // No path found, go back to wandering
            this.mrTeddy.targetRoom = null;
            this.mrTeddy.state = 'wandering';
        }
    }
    
    mrTeddyHunt() {
        // Smart pathfinding to player
        const playerRoom = this.getCurrentRoom(this.player);
        
        if (playerRoom !== this.mrTeddy.currentRoom) {
            // Player is in different room, navigate there
            this.mrTeddy.targetRoom = playerRoom;
            this.mrTeddy.state = 'transitioning';
            return;
        }
        
        // Direct pursuit within same room
        this.moveToTarget(this.mrTeddy, this.player.x, this.player.y, this.mrTeddy.speed * 1.8);
        
        // Play heartbeat when close
        const distanceToPlayer = this.getDistance(this.mrTeddy, this.player);
        if (distanceToPlayer < 100) {
            this.audio.heartbeat.play();
            this.player.sanity = Math.max(0, this.player.sanity - 0.3);
        }
    }
    
    moveToTarget(entity, targetX, targetY, speed) {
        if (targetX === undefined || targetY === undefined) return;
        
        const dx = targetX - entity.x;
        const dy = targetY - entity.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 5) {
            entity.x += (dx / distance) * speed;
            entity.y += (dy / distance) * speed;
        }
    }
    
    getCurrentRoom(entity) {
        for (let i = 0; i < this.rooms.length; i++) {
            const room = this.rooms[i];
            if (entity.x >= room.x && entity.x <= room.x + room.width &&
                entity.y >= room.y && entity.y <= room.y + room.height) {
                return i;
            }
        }
        return -1; // Not in any room
    }
    
    getConnectedRooms(roomIndex) {
        const connected = [];
        for (const doorway of this.doorways) {
            if (doorway.from === roomIndex) {
                connected.push(doorway.to);
            } else if (doorway.to === roomIndex) {
                connected.push(doorway.from);
            }
        }
        return connected;
    }
    
    findDoorwayToRoom(fromRoom, toRoom) {
        for (const doorway of this.doorways) {
            if ((doorway.from === fromRoom && doorway.to === toRoom) ||
                (doorway.to === fromRoom && doorway.from === toRoom)) {
                return doorway;
            }
        }
        return null;
    }
    
    generatePathfindingGrid() {
        const bounds = this.getWorldBounds();
        const gridWidth = Math.ceil((bounds.maxX - bounds.minX) / this.gridSize);
        const gridHeight = Math.ceil((bounds.maxY - bounds.minY) / this.gridSize);
        
        this.pathfindingGrid = {
            width: gridWidth,
            height: gridHeight,
            offsetX: bounds.minX,
            offsetY: bounds.minY,
            cells: new Array(gridWidth * gridHeight).fill(0) // 0 = walkable, 1 = blocked
        };
        
        // Mark furniture and walls as blocked
        for (let x = 0; x < gridWidth; x++) {
            for (let y = 0; y < gridHeight; y++) {
                const worldX = bounds.minX + x * this.gridSize;
                const worldY = bounds.minY + y * this.gridSize;
                
                if (this.isPositionBlocked(worldX, worldY)) {
                    this.pathfindingGrid.cells[y * gridWidth + x] = 1;
                }
            }
        }
    }
    
    isPositionBlocked(x, y) {
        // Check if position is outside any room
        let inRoom = false;
        for (const room of this.rooms) {
            if (x >= room.x + 10 && x <= room.x + room.width - 10 &&
                y >= room.y + 10 && y <= room.y + room.height - 10) {
                inRoom = true;
                break;
            }
        }
        
        if (!inRoom) {
            // Check if in doorway
            for (const doorway of this.doorways) {
                if (x >= doorway.x && x <= doorway.x + doorway.width &&
                    y >= doorway.y && y <= doorway.y + doorway.height) {
                    return false; // Doorways are walkable
                }
            }
            return true; // Outside rooms and not in doorway = blocked
        }
        
        // Check furniture collision
        for (const item of this.furniture) {
            if (x >= item.x - 5 && x <= item.x + item.width + 5 &&
                y >= item.y - 5 && y <= item.y + item.height + 5) {
                return true;
            }
        }
        
        return false;
    }
    
    worldToGrid(x, y) {
        const gridX = Math.floor((x - this.pathfindingGrid.offsetX) / this.gridSize);
        const gridY = Math.floor((y - this.pathfindingGrid.offsetY) / this.gridSize);
        return { x: gridX, y: gridY };
    }
    
    gridToWorld(gridX, gridY) {
        const x = this.pathfindingGrid.offsetX + gridX * this.gridSize + this.gridSize / 2;
        const y = this.pathfindingGrid.offsetY + gridY * this.gridSize + this.gridSize / 2;
        return { x, y };
    }
    
    findPath(startX, startY, endX, endY) {
        const start = this.worldToGrid(startX, startY);
        const end = this.worldToGrid(endX, endY);
        
        if (start.x < 0 || start.x >= this.pathfindingGrid.width ||
            start.y < 0 || start.y >= this.pathfindingGrid.height ||
            end.x < 0 || end.x >= this.pathfindingGrid.width ||
            end.y < 0 || end.y >= this.pathfindingGrid.height) {
            return [];
        }
        
        // A* pathfinding
        const openSet = [{ ...start, g: 0, h: this.heuristic(start, end), f: this.heuristic(start, end), parent: null }];
        const closedSet = new Set();
        const cameFrom = new Map();
        
        while (openSet.length > 0) {
            // Find node with lowest f score
            let current = openSet[0];
            let currentIndex = 0;
            for (let i = 1; i < openSet.length; i++) {
                if (openSet[i].f < current.f) {
                    current = openSet[i];
                    currentIndex = i;
                }
            }
            
            openSet.splice(currentIndex, 1);
            closedSet.add(`${current.x},${current.y}`);
            
            // Found the goal
            if (current.x === end.x && current.y === end.y) {
                const path = [];
                let node = current;
                while (node) {
                    const worldPos = this.gridToWorld(node.x, node.y);
                    path.unshift(worldPos);
                    node = node.parent;
                }
                return path;
            }
            
            // Check neighbors
            const neighbors = [
                { x: current.x - 1, y: current.y },
                { x: current.x + 1, y: current.y },
                { x: current.x, y: current.y - 1 },
                { x: current.x, y: current.y + 1 },
                { x: current.x - 1, y: current.y - 1 },
                { x: current.x + 1, y: current.y - 1 },
                { x: current.x - 1, y: current.y + 1 },
                { x: current.x + 1, y: current.y + 1 }
            ];
            
            for (const neighbor of neighbors) {
                if (neighbor.x < 0 || neighbor.x >= this.pathfindingGrid.width ||
                    neighbor.y < 0 || neighbor.y >= this.pathfindingGrid.height) {
                    continue;
                }
                
                const neighborKey = `${neighbor.x},${neighbor.y}`;
                if (closedSet.has(neighborKey)) continue;
                
                const cellIndex = neighbor.y * this.pathfindingGrid.width + neighbor.x;
                if (this.pathfindingGrid.cells[cellIndex] === 1) continue;
                
                const isDiagonal = neighbor.x !== current.x && neighbor.y !== current.y;
                const gScore = current.g + (isDiagonal ? 1.414 : 1);
                
                let existingNode = openSet.find(n => n.x === neighbor.x && n.y === neighbor.y);
                if (!existingNode) {
                    existingNode = {
                        x: neighbor.x,
                        y: neighbor.y,
                        g: gScore,
                        h: this.heuristic(neighbor, end),
                        f: gScore + this.heuristic(neighbor, end),
                        parent: current
                    };
                    openSet.push(existingNode);
                } else if (gScore < existingNode.g) {
                    existingNode.g = gScore;
                    existingNode.f = gScore + existingNode.h;
                    existingNode.parent = current;
                }
            }
        }
        
        return []; // No path found
    }
    
    heuristic(a, b) {
        return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
    }
    
    updatePlayerMovement() {
        if (this.player.hiding) return;
        
        // Follow path if one exists
        if (this.playerPath.length > 0 && this.pathIndex < this.playerPath.length) {
            const target = this.playerPath[this.pathIndex];
            const dx = target.x - this.player.x;
            const dy = target.y - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 10) {
                this.pathIndex++;
                if (this.pathIndex >= this.playerPath.length) {
                    this.playerPath = [];
                    this.pathIndex = 0;
                    this.player.moving = false;
                    this.player.targetX = null;
                    this.player.targetY = null;
                }
                return;
            }
            
            const teddyCurrentSpeed = 0.5 + (Math.min(this.gameTime / 180, 2) * 0.5);
            const moveSpeed = teddyCurrentSpeed * 1.1;
            const moveX = (dx / distance) * moveSpeed;
            const moveY = (dy / distance) * moveSpeed;
            
            const newX = this.player.x + moveX;
            const newY = this.player.y + moveY;
            
            // Check for collisions before moving
            if (!this.isPositionBlocked(newX, this.player.y)) {
                this.player.x = newX;
            }
            if (!this.isPositionBlocked(this.player.x, newY)) {
                this.player.y = newY;
            }
            
            // Play footstep sound
            if (Math.random() < 0.1) {
                this.audio.footsteps.currentTime = 0;
                this.audio.footsteps.play();
            }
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
        
        // Find path to target
        const path = this.findPath(this.player.x, this.player.y, worldX, worldY);
        
        if (path.length > 1) {
            this.playerPath = path.slice(1); // Skip first node (current position)
            this.pathIndex = 0;
            this.player.moving = true;
            this.player.targetX = worldX;
            this.player.targetY = worldY;
        }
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
        // Room floors with different colors by floor
        this.rooms.forEach(room => {
            let floorColor = '#1a1a2e';
            if (room.floor === 1) floorColor = '#2a1a3e'; // Upstairs - purple tint
            if (room.floor === -1) floorColor = '#1a2a1e'; // Basement - green tint
            
            this.ctx.fillStyle = floorColor;
            this.ctx.fillRect(room.x, room.y, room.width, room.height);
        });
        
        // Room walls
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 4;
        this.rooms.forEach(room => {
            this.ctx.strokeRect(room.x, room.y, room.width, room.height);
        });
        
        // Doorways
        this.ctx.fillStyle = '#444';
        this.doorways.forEach(doorway => {
            this.ctx.fillRect(doorway.x, doorway.y, doorway.width, doorway.height);
            
            // Mark stairs differently
            if (doorway.type === 'stairs') {
                this.ctx.fillStyle = '#666';
                this.ctx.fillRect(doorway.x, doorway.y, doorway.width, doorway.height);
                this.ctx.fillStyle = '#444';
            }
        });
        
        // Room labels (when flashlight is on)
        if (this.player.flashlightOn) {
            this.ctx.fillStyle = '#666';
            this.ctx.font = '18px Arial';
            this.rooms.forEach(room => {
                this.ctx.fillText(room.name, room.x + 10, room.y + 30);
                
                // Show floor indicator
                const floorText = room.floor === 1 ? 'Upstairs' : room.floor === -1 ? 'Basement' : 'Ground Floor';
                this.ctx.font = '12px Arial';
                this.ctx.fillStyle = '#888';
                this.ctx.fillText(floorText, room.x + 10, room.y + 50);
                this.ctx.font = '18px Arial';
                this.ctx.fillStyle = '#666';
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
        
        // Show movement path
        if (this.playerPath.length > 0) {
            this.ctx.strokeStyle = 'rgba(255, 255, 0, 0.4)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(this.player.x, this.player.y);
            
            for (let i = this.pathIndex; i < this.playerPath.length; i++) {
                this.ctx.lineTo(this.playerPath[i].x, this.playerPath[i].y);
            }
            this.ctx.stroke();
            
            // Show waypoints
            for (let i = this.pathIndex; i < this.playerPath.length; i++) {
                this.ctx.fillStyle = 'rgba(255, 255, 0, 0.6)';
                this.ctx.beginPath();
                this.ctx.arc(this.playerPath[i].x, this.playerPath[i].y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
        
        // Show final target indicator
        if (this.player.moving && this.player.targetX !== null) {
            this.ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(this.player.targetX, this.player.targetY, 15, 0, Math.PI * 2);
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
    
    getWorldBounds() {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        this.rooms.forEach(room => {
            minX = Math.min(minX, room.x);
            minY = Math.min(minY, room.y);
            maxX = Math.max(maxX, room.x + room.width);
            maxY = Math.max(maxY, room.y + room.height);
        });
        
        return { minX: minX + 15, minY: minY + 15, maxX: maxX - 15, maxY: maxY - 15 };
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
        
        setTimeout(() => {
            overlay.classList.add('hidden');
            jumpscareImg.innerHTML = '';
        }, 1500);
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new MrTeddyGame();
});