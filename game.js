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
        }, 5000);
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
        }, 4500);
    }

