export class AmharicAudioManager {
    private audioPath = import.meta.env?.DEV ? "/assets/audio/" : "./assets/audio/";

    // SINGLETON PLAYER: Reusing this drastically reduces Garbage Collection
    private player: HTMLAudioElement;
    private language: string;

    constructor(language: string) {
        this.language = language;

        // Initialize ONE player instance
        this.player = new Audio();
        this.player.preload = "auto"; // Hints browser to keep buffer ready
        this.player.volume = 1.0;

        // Preload only the most frequent sound to memory
        this.warmupAudio();
    }

    setLanguage(newLanguage: string) {
        this.language = newLanguage;
    }

    // Preload a silent or common file to "wake up" the audio engine
    private warmupAudio() {
        this.player.src = `${this.audioPath}common/_frtStrt.MP3`;
        this.player.volume = 0;
        this.player.play().catch(() => { }).finally(() => {
            this.player.pause();
            this.player.currentTime = 0;
            this.player.volume = 1.0;
        });
    }

    async playReshuffle() {
        this.stopAll();
        // Use a separate audio instance for effects if needed, but for reshuffle we can reuse or create temporary
        // Since we want to avoid GC thrashing, let's reuse the main player if acceptable, or use a specific effect player
        // For simplicity and performance, reuse main player
        this.player.src = `${this.audioPath}common/reshuffle.MP3`;
        return this.player.play().catch(e => console.warn(e));
    }

    async playPop() {
        // Pop is overlapping sound, so we use a cloneNode or new Audio() to allow concurrent sounds
        // But to avoid GC, we can keep a pool. For now, just new Audio is fine for small sounds, 
        // but let's try to reuse if possible or just mitigate
        const pop = new Audio(`${this.audioPath}common/pop_.MP3`);
        pop.volume = 0.5;
        pop.play().catch(() => { });
    }

    async playNumber(number: number, letter: string) {
        // Stop any currently playing sound immediately (Fixes "wired" overlapping sounds)
        this.stopAll();

        try {
            // 1. Play the Letter (B, I, N, G, O)
            this.player.src = `${this.audioPath}common/${letter.toLowerCase()}_.MP3`;
            await this.player.play();

            // 2. Short delay between Letter and Number (Adjusted for old CPU)
            await new Promise(resolve => setTimeout(resolve, 500));

            // 3. Play the Number
            this.player.src = `${this.audioPath}amaharic/_${number}.MP3`;
            await this.player.play();

        } catch (e) {
            console.warn("Audio playback issue, falling back to speech:", e);
            this.fallbackToSpeech(number, letter);
        }
    }

    async playStart() {
        this.stopAll();
        this.player.src = `${this.audioPath}common/_frtStrt.MP3`;

        return new Promise<void>((resolve) => {
            const onEnded = () => {
                this.player.removeEventListener('ended', onEnded);
                this.player.removeEventListener('error', onError);
                resolve();
            };
            const onError = (e: Event) => {
                console.warn("Start audio error:", e);
                this.player.removeEventListener('ended', onEnded);
                this.player.removeEventListener('error', onError);
                resolve(); // Resolve anyway to not block the game
            };

            this.player.addEventListener('ended', onEnded);
            this.player.addEventListener('error', onError);

            this.player.play().catch(onError);
        });
    }

    async playWinner() {
        this.stopAll();
        this.player.src = `${this.audioPath}amaharic/winnerAm.MP3`;
        return this.player.play().catch(e => console.warn(e));
    }

    async playDrop() {
        this.stopAll();
        this.player.src = `${this.audioPath}amaharic/drp.MP3`;
        return this.player.play().catch(e => console.warn(e));
    }

    private fallbackToSpeech(number: number, letter: string) {
        // Only use speech synthesis if file fails
        if ("speechSynthesis" in window) {
            // Cancel previous speech to prevent stacking
            speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(`${letter} ${number}`);
            utterance.lang = this.language === "am" ? "am-ET" : "en-US";
            utterance.rate = 0.9;
            speechSynthesis.speak(utterance);
        }
    }

    stopAll() {
        // Immediate silence
        if (this.player) {
            this.player.pause();
            this.player.currentTime = 0;
        }
        speechSynthesis.cancel();
    }
}
