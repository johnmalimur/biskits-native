import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { Audio } from 'expo-av';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PROGRESS_WIDTH = SCREEN_WIDTH - 48;

export default function VoiceDetailModal() {
    const router = useRouter();
    const params = useLocalSearchParams();

    // --- FIX IS HERE: Decode the URI ---
    // Router params often get URL encoded, breaking file paths.
    const rawUri = params.uri as string;
    const uri = decodeURIComponent(rawUri);

    const date = params.date as string;

    const bottomSheetRef = useRef<BottomSheet>(null);

    // Audio State
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [position, setPosition] = useState(0);

    // Drag State
    const isDraggingRef = useRef(false);

    // Animations
    const progressValue = useSharedValue(0);
    const scale1 = useSharedValue(1);
    const scale2 = useSharedValue(1);
    const scale3 = useSharedValue(1);

    const snapPoints = useMemo(() => ['92%'], []);

    // 1. Setup Audio on Mount
    useEffect(() => {
        let isMounted = true;

        const loadAudio = async () => {
            if (!uri) return;
            try {
                await Audio.setAudioModeAsync({
                    allowsRecordingIOS: false,
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: true,
                    shouldDuckAndroid: true,
                    playThroughEarpieceAndroid: false,
                });

                console.log("Loading URI:", uri); // Debug log

                const { sound: newSound, status } = await Audio.Sound.createAsync(
                    { uri },
                    { shouldPlay: false }
                );

                if (!isMounted) {
                    await newSound.unloadAsync();
                    return;
                }

                if (status.isLoaded) {
                    setDuration(status.durationMillis || 0);
                }

                newSound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
                setSound(newSound);

            } catch (error) {
                console.error("Error loading audio in modal:", error);
            }
        };

        loadAudio();

        return () => {
            isMounted = false;
            if (sound) {
                sound.unloadAsync();
            }
        };
    }, [uri]);

    // 2. Playback Status Handler
    const onPlaybackStatusUpdate = (status: any) => {
        if (status.isLoaded) {
            setIsPlaying(status.isPlaying);
            setDuration(status.durationMillis || 0);
            setPosition(status.positionMillis);

            // Only update animation if NOT dragging
            if (!isDraggingRef.current && status.durationMillis > 0) {
                const progress = status.positionMillis / status.durationMillis;
                progressValue.value = withTiming(progress, { duration: 100 });
            }

            if (status.didJustFinish) {
                setIsPlaying(false);
                progressValue.value = withTiming(0); // Reset visual
                sound?.setPositionAsync(0); // Reset position
                sound?.stopAsync(); // Fully stop
            }
        }
    };

    // 3. Play / Pause Action
    const togglePlay = async () => {
        if (!sound) return;
        if (isPlaying) {
            await sound.pauseAsync();
        } else {
            // Replay if at end
            if (position >= duration - 100) {
                await sound.setPositionAsync(0);
            }
            await sound.playAsync();
        }
    };

    // 4. Seek Action (Play Back / Forward)
    const seekTo = async (millis: number) => {
        if (!sound) return;
        const target = Math.max(0, Math.min(duration, millis));
        await sound.setPositionAsync(target);
    };

    // 5. Cleanup on Close
    const handleClose = useCallback(async () => {
        if (sound) {
            await sound.pauseAsync(); // Stop playing immediately
        }
        router.back();
    }, [sound, router]);

    // --- Animation Logic ---
    useEffect(() => {
        if (isPlaying) {
            const opts = { duration: 600 };
            scale1.value = withRepeat(withSequence(withTiming(1.2, opts), withTiming(1, opts)), -1, true);
            scale2.value = withRepeat(withSequence(withTiming(1.4, opts), withTiming(1, opts)), -1, true);
            scale3.value = withRepeat(withSequence(withTiming(1.1, opts), withTiming(1, opts)), -1, true);
        } else {
            scale1.value = withTiming(1);
            scale2.value = withTiming(1);
            scale3.value = withTiming(1);
        }
    }, [isPlaying]);

    // --- Gesture Logic ---
    const panGesture = Gesture.Pan()
        .onBegin(() => {
            isDraggingRef.current = true;
        })
        .onUpdate((e) => {
            if (duration === 0) return;
            const clampedX = Math.max(0, Math.min(PROGRESS_WIDTH, e.x));
            const progress = clampedX / PROGRESS_WIDTH;

            // Update visual only
            progressValue.value = progress;
        })
        .onEnd(() => {
            if (duration === 0) return;
            const finalTime = progressValue.value * duration;

            // Perform Seek
            runOnJS(seekTo)(finalTime);

            // Small delay to prevent jitter
            setTimeout(() => {
                isDraggingRef.current = false;
            }, 200);
        });

    const animatedProgressStyle = useAnimatedStyle(() => ({ width: `${progressValue.value * 100}%` }));
    const animatedThumbStyle = useAnimatedStyle(() => ({ left: `${progressValue.value * 100}%` }));
    const wave1Style = useAnimatedStyle(() => ({ transform: [{ scale: scale1.value }] }));
    const wave2Style = useAnimatedStyle(() => ({ transform: [{ scale: scale2.value }] }));
    const wave3Style = useAnimatedStyle(() => ({ transform: [{ scale: scale3.value }] }));

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <BottomSheet
                ref={bottomSheetRef}
                index={0}
                snapPoints={snapPoints}
                enablePanDownToClose
                onClose={handleClose}
                backgroundStyle={styles.sheetBackground}
                handleIndicatorStyle={styles.handleIndicator}
                backdropComponent={(props) => (
                    <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
                )}
            >
                <BottomSheetView style={styles.contentContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => bottomSheetRef.current?.close()} style={styles.backButton}>
                            <Ionicons name="chevron-down" size={28} color="#1f2937" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>PLAYING VOICE NOTE</Text>
                        <View style={styles.backButton} />
                    </View>

                    <View style={styles.mainContent}>
                        {/* Artwork / Waves */}
                        <View style={styles.artworkContainer}>
                            <View style={styles.artwork}>
                                <Animated.View style={[styles.wave, styles.wave1, wave1Style]} />
                                <Animated.View style={[styles.wave, styles.wave2, wave2Style]} />
                                <Animated.View style={[styles.wave, styles.wave3, wave3Style]} />
                                <View style={styles.micIcon}>
                                    <Ionicons name="mic" size={48} color="#ffffff" />
                                </View>
                            </View>
                        </View>

                        {/* Info */}
                        <View style={styles.trackInfo}>
                            <Text style={styles.trackTitle}>Voice Recording</Text>
                            <Text style={styles.trackSubtitle}>{date || 'Today'}</Text>
                        </View>

                        {/* Progress Bar */}
                        <View style={styles.progressSection}>
                            <GestureDetector gesture={panGesture}>
                                <View style={styles.sliderContainer}>
                                    <View style={styles.touchArea} />
                                    <View style={styles.progressTrack} />
                                    <Animated.View style={[styles.progressFill, animatedProgressStyle]} />
                                    <Animated.View style={[styles.progressThumb, animatedThumbStyle]} />
                                </View>
                            </GestureDetector>

                            <View style={styles.timeLabels}>
                                {/* Use the dragging value for time if dragging, otherwise use audio position */}
                                <Text style={styles.timeText}>
                                    {formatTime(isDraggingRef.current ? progressValue.value * duration / 1000 : position / 1000)}
                                </Text>
                                <Text style={styles.timeText}>{formatTime(duration / 1000)}</Text>
                            </View>
                        </View>

                        {/* Controls */}
                        <View style={styles.controls}>
                            <TouchableOpacity onPress={() => seekTo(position - 15000)}>
                                <Ionicons name="play-back" size={32} color="#1f2937" />
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.playButton}
                                onPress={togglePlay}
                            >
                                <Ionicons
                                    name={isPlaying ? "pause" : "play"}
                                    size={36}
                                    color="#ffffff"
                                    style={{ marginLeft: isPlaying ? 0 : 4 }}
                                />
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => seekTo(position + 15000)}>
                                <Ionicons name="play-forward" size={32} color="#1f2937" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </BottomSheetView>
            </BottomSheet>
        </GestureHandlerRootView>
    );
}

// Helpers & Styles
const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const styles = StyleSheet.create({
    sheetBackground: {
        backgroundColor: '#ffffff',
        borderRadius: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    handleIndicator: {
        backgroundColor: '#cbd5e1',
        width: 40,
        height: 5,
        borderRadius: 3,
        marginTop: 10,
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },
    mainContent: {
        flex: 1,
        justifyContent: 'space-between',
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    artworkContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        minHeight: 250,
    },
    artwork: {
        width: 260,
        height: 260,
        borderRadius: 24,
        backgroundColor: '#1f2937',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    wave: {
        position: 'absolute',
        borderRadius: 999,
        backgroundColor: 'rgba(199, 210, 254, 0.25)',
    },
    wave1: { width: 160, height: 160 },
    wave2: { width: 200, height: 200 },
    wave3: { width: 240, height: 240 },
    micIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    trackInfo: {
        marginBottom: 32,
        alignItems: 'flex-start',
    },
    trackTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#0f172a',
        marginBottom: 6,
    },
    trackSubtitle: {
        fontSize: 16,
        color: '#64748b',
        fontWeight: '500',
    },
    progressSection: {
        marginBottom: 32,
    },
    sliderContainer: {
        height: 40,
        justifyContent: 'center',
        width: PROGRESS_WIDTH,
    },
    touchArea: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
        zIndex: 10,
    },
    progressTrack: {
        height: 4,
        backgroundColor: '#e2e8f0',
        borderRadius: 2,
        width: '100%',
    },
    progressFill: {
        position: 'absolute',
        height: 4,
        backgroundColor: '#0f172a',
        borderRadius: 2,
        left: 0,
    },
    progressThumb: {
        position: 'absolute',
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: '#0f172a',
        marginLeft: -8,
        zIndex: 20,
    },
    timeLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: -8,
    },
    timeText: {
        fontSize: 12,
        color: '#64748b',
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    controls: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 40,
        marginBottom: 20,
    },
    playButton: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#0f172a',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
});