// services/AudioPlayerService.ts
import { useAudioPlayer } from 'expo-audio';

// 1. Define robust types
export type AudioPlayerInstance = ReturnType<typeof useAudioPlayer>;

export interface PlayerStatus {
    isLoaded: boolean;
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    didJustFinish: boolean;
}

export type PlayerListener = (status: PlayerStatus) => void;

class AudioPlayerService {
    private static instance: AudioPlayerService;
    private player: AudioPlayerInstance | null = null;
    private listeners: Set<PlayerListener> = new Set();
    private currentUri: string = '';

    // 2. Fix Type Error: Use ReturnType or any for RN timers
    private statusCheckInterval: ReturnType<typeof setInterval> | null = null;

    private lastStatus: PlayerStatus = {
        isLoaded: false,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        didJustFinish: false,
    };

    private constructor() { }

    public static getInstance(): AudioPlayerService {
        if (!AudioPlayerService.instance) {
            AudioPlayerService.instance = new AudioPlayerService();
        }
        return AudioPlayerService.instance;
    }

    // Called from your AudioProvider
    public setPlayer(player: AudioPlayerInstance) {
        this.player = player;
        // Don't start polling immediately, wait for load
    }

    private startStatusPolling() {
        if (this.statusCheckInterval) clearInterval(this.statusCheckInterval);

        this.statusCheckInterval = setInterval(() => {
            this.updateStatus();
        }, 200); // 200ms is sufficient and saves battery
    }

    private updateStatus() {
        if (!this.player) return;

        // 3. Robust property access
        const currentTime = this.player.currentTime ?? 0;
        const duration = this.player.duration ?? 0;
        const isPlaying = this.player.playing ?? false;

        // 4. Improved Loaded Check
        const isLoaded = this.currentUri !== '' && duration > 0;

        // 5. Improved Finish Detection
        const didJustFinish = isLoaded &&
            duration > 0 &&
            currentTime >= (duration - 0.2) && // Threshold
            this.lastStatus.isPlaying &&
            !isPlaying; // State changed to paused automatically

        const newStatus: PlayerStatus = {
            isLoaded,
            isPlaying,
            currentTime,
            duration,
            didJustFinish,
        };

        // Notify if changed
        if (this.hasStatusChanged(newStatus)) {
            this.lastStatus = newStatus;
            this.notifyListeners(newStatus);
        }
    }

    private hasStatusChanged(newStatus: PlayerStatus): boolean {
        // Force update if finished
        if (newStatus.didJustFinish) return true;

        const timeDiff = Math.abs(newStatus.currentTime - this.lastStatus.currentTime);
        return (
            newStatus.isLoaded !== this.lastStatus.isLoaded ||
            newStatus.isPlaying !== this.lastStatus.isPlaying ||
            timeDiff > 0.5 || // Only update UI every 0.5s change to reduce renders
            Math.abs(newStatus.duration - this.lastStatus.duration) > 0.1
        );
    }

    private notifyListeners(status: PlayerStatus) {
        this.listeners.forEach(listener => listener(status));
    }

    public async loadSource(uri: string) {
        if (!this.player) {
            console.warn('AudioPlayerService: Player not set. Is AudioProvider mounted?');
            return;
        }

        if (this.currentUri === uri) {
            this.player.seekTo(0);
            this.play();
            return;
        }

        try {
            // 6. Stop polling while loading
            if (this.statusCheckInterval) clearInterval(this.statusCheckInterval);

            this.player.replace(uri);
            this.currentUri = uri;

            // Resume polling
            this.startStatusPolling();
            this.play();
        } catch (error) {
            console.error('Error loading source:', error);
        }
    }

    public play() {
        this.player?.play();
        this.updateStatus();
    }

    public pause() {
        this.player?.pause();
        this.updateStatus();
    }

    public seekTo(seconds: number) {
        this.player?.seekTo(seconds);
        // Immediate UI update for responsiveness
        this.updateStatus();
    }

    public addListener(listener: PlayerListener): () => void {
        this.listeners.add(listener);
        listener(this.lastStatus);
        return () => {
            this.listeners.delete(listener);
        };
    }
}

export default AudioPlayerService.getInstance();