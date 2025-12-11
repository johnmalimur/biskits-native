// providers/AudioProvider.tsx
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

type PlayerListener = (status: PlayerStatus) => void;

interface PlayerStatus {
    isLoaded: boolean;
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    didJustFinish: boolean;
}

interface AudioContextType {
    loadSource: (uri: string) => void;
    play: () => void;
    pause: () => void;
    seekTo: (seconds: number) => void;
    addListener: (listener: PlayerListener) => () => void;
    currentUri: string;
}

const AudioContext = createContext<AudioContextType | null>(null);

interface AudioProviderProps {
    children: ReactNode;
}

export function AudioProvider(props: AudioProviderProps) {
    // Create the global player instance ONCE at app level (no source initially)
    const player = useAudioPlayer('');
    const status = useAudioPlayerStatus(player);

    const [currentUri, setCurrentUri] = useState('');
    const listenersRef = useRef<Set<PlayerListener>>(new Set());
    const lastStatusRef = useRef<PlayerStatus>({
        isLoaded: false,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        didJustFinish: false,
    });

    // Update status when player status changes
    useEffect(() => {
        const currentTime = status?.currentTime || 0;
        const duration = status?.duration || 0;
        const isPlaying = status?.playing || false;
        const isLoaded = currentUri !== '' && duration > 0;

        const didJustFinish = isLoaded &&
            duration > 0 &&
            currentTime >= duration - 0.1 &&
            lastStatusRef.current.isPlaying &&
            !isPlaying;

        const newStatus: PlayerStatus = {
            isLoaded,
            isPlaying,
            currentTime,
            duration,
            didJustFinish,
        };

        if (hasStatusChanged(newStatus)) {
            lastStatusRef.current = newStatus;
            notifyListeners(newStatus);
        }
    }, [status?.currentTime, status?.duration, status?.playing, currentUri]);

    const hasStatusChanged = (newStatus: PlayerStatus): boolean => {
        const timeDiff = Math.abs(newStatus.currentTime - lastStatusRef.current.currentTime);

        return (
            newStatus.isLoaded !== lastStatusRef.current.isLoaded ||
            newStatus.isPlaying !== lastStatusRef.current.isPlaying ||
            newStatus.didJustFinish !== lastStatusRef.current.didJustFinish ||
            timeDiff > 0.05 ||
            Math.abs(newStatus.duration - lastStatusRef.current.duration) > 0.1
        );
    };

    const notifyListeners = (status: PlayerStatus) => {
        listenersRef.current.forEach(listener => {
            try {
                listener(status);
            } catch (error) {
                console.error('Error in listener:', error);
            }
        });
    };

    const loadSource = (uri: string) => {
        if (currentUri === uri) {
            try {
                player.seekTo(0);
            } catch (error) {
                console.error('Error seeking to start:', error);
            }
            return;
        }

        try {
            // Replace the audio source
            player.replace(uri);
            setCurrentUri(uri);
        } catch (error) {
            console.error('Error loading source:', error);
        }
    };

    const play = () => {
        try {
            player.play();
        } catch (error) {
            console.error('Error playing:', error);
        }
    };

    const pause = () => {
        try {
            player.pause();
        } catch (error) {
            console.error('Error pausing:', error);
        }
    };

    const seekTo = (seconds: number) => {
        try {
            player.seekTo(seconds);
        } catch (error) {
            console.error('Error seeking:', error);
        }
    };

    const addListener = (listener: PlayerListener): (() => void) => {
        listenersRef.current.add(listener);

        if (lastStatusRef.current.isLoaded) {
            listener(lastStatusRef.current);
        }

        return () => {
            listenersRef.current.delete(listener);
        };
    };

    const value: AudioContextType = {
        loadSource,
        play,
        pause,
        seekTo,
        addListener,
        currentUri,
    };

    return React.createElement(
        AudioContext.Provider,
        { value: value },
        props.children
    );
}

export function useAudio() {
    const context = useContext(AudioContext);
    if (!context) {
        throw new Error('useAudio must be used within AudioProvider');
    }
    return context;
}