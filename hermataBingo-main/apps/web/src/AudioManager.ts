// src/renderer/AudioManager.ts
class AudioManager {
    private currentAudio: HTMLAudioElement | null = null;
    private basePath: string;

    constructor() {
        // Determine path based on production vs dev
        this.basePath = window.location.origin + '/assets/audio/';
    }

    playCall(language: 'amaharic' | 'common', filename: string) {
        // Stop previous sound immediately to prevent "stacking" audio
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.currentTime = 0;
        }

        // Create new audio object (browser handles caching)
        const path = `${this.basePath}${language}/${filename}`;
        this.currentAudio = new Audio(path);

        this.currentAudio.play().catch(e => console.error("Audio play error", e));
    }

    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.currentTime = 0;
            this.currentAudio = null;
        }
    }
}

export const audioManager = new AudioManager();
