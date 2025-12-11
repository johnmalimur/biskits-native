
import { Post } from '@/services/storage';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Exact colors extracted from the "Grocery Day" screenshot
export const PASTEL_COLORS = [
    '#FF9E80', // The bright orange/coral
    '#A7F3D0', // The mint green
    '#FCD34D', // The warm yellow
    '#C4B5FD', // The lavender/purple
    '#FCA5A5', // Soft red
    '#BAE6FD', // Light blue
];

export const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
};

const VoiceCard = ({ post, isSelected }: { post: Post, isSelected: boolean }) => {
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0); // 0.0 to 1.0
    const [position, setPosition] = useState(0); // in ms
    const isMountedRef = React.useRef(true);
    const soundRef = React.useRef<Audio.Sound | null>(null);

    // We'll use mocked duration if real one isn't saved, but we added logic to save it
    const [duration, setDuration] = useState(post.duration ? post.duration * 1000 : 10000);

    // Format duration nicely (e.g. 5s, 1m)
    const formattedDuration = formatDuration(post.duration || 0);

    async function playSound() {
        if (!post.uri) return;

        const currentSound = soundRef.current;
        if (currentSound) {
            // Resume or Replay
            if (position >= duration - 100) { // Small buffer for finish detection
                await currentSound.setPositionAsync(0);
                setPosition(0);
                setProgress(0);
            }
            await currentSound.playAsync();
            if (isMountedRef.current) setIsPlaying(true);
        }
    }

    async function pauseSound() {
        const currentSound = soundRef.current;
        if (currentSound) {
            await currentSound.pauseAsync();
            if (isMountedRef.current) setIsPlaying(false);
        }
    }

    // Sound Setup - single instance only
    useEffect(() => {
        isMountedRef.current = true;

        async function setupAudio() {
            if (!post.uri) return;
            try {
                const { sound: newSound, status } = await Audio.Sound.createAsync(
                    { uri: post.uri },
                    { shouldPlay: false },
                    (status: any) => {
                        if (!isMountedRef.current) return;

                        if (status.isLoaded) {
                            setPosition(status.positionMillis);
                            setDuration(status.durationMillis || 1);
                            setProgress(status.positionMillis / (status.durationMillis || 1));

                            // Handle Finish - only reset, don't replay
                            if (status.didJustFinish) {
                                setIsPlaying(false);
                                setProgress(0);
                                setPosition(0);
                                // Reset position for next play
                                newSound.setPositionAsync(0);
                            }
                        }
                    }
                );

                if (!isMountedRef.current) {
                    // Component unmounted during async operation
                    await newSound.unloadAsync();
                    return;
                }

                soundRef.current = newSound;
                setSound(newSound);
                if (status.isLoaded) {
                    setDuration(status.durationMillis || 1);
                }
            } catch (error) {
                console.log("Error loading sound", error);
            }
        }

        setupAudio();

        return () => {
            isMountedRef.current = false;
            soundRef.current?.unloadAsync();
        };
    }, [post.uri]);

    return (
        <View style={styles.voiceCardContent}>
            {/* Title */}
            {(post.title && post.title !== 'Voice Note') && (
                <Text style={styles.voiceTitle}>{post.title}</Text>
            )}

            <View style={styles.voiceControlsContainer}>
                <TouchableOpacity
                    style={styles.playButton}
                    onPress={isPlaying ? pauseSound : playSound}
                    disabled={isSelected}
                >
                    <Ionicons name={isPlaying ? "pause" : "play"} size={20} color="#1F2937" />
                </TouchableOpacity>

                <View style={styles.voiceWaveformContainer}>
                    <View style={styles.waveformBackground}>
                        <View style={[styles.waveformProgress, { width: `${progress * 100}%` }]} />
                    </View>
                </View>

                <Text style={styles.durationText}>{formattedDuration}</Text>
            </View>
        </View>
    );
};

export interface NoteCardProps {
    post: Post;
    index: number;
    isSelectionMode?: boolean;
    isSelected?: boolean;
    onToggleSelection?: (id: string) => void;
    onLongPress?: (id: string) => void;
}

const NoteCard = React.memo(({
    post,
    index,
    isSelectionMode = false,
    isSelected = false,
    onToggleSelection,
    onLongPress
}: NoteCardProps) => {
    const router = useRouter();
    // Determine color based on index or randomness
    const bgColor = PASTEL_COLORS[index % PASTEL_COLORS.length];

    // Check if it is the "Black" card style (like the reference screenshot having one black card)
    const isDark = index === 2; // Arbitrary: making the 3rd card dark for style
    const cardStyle = isDark ? { backgroundColor: '#1F2937' } : { backgroundColor: bgColor };
    const textColor = isDark ? '#FFFFFF' : '#1F2937';
    const dateColor = isDark ? '#9CA3AF' : 'rgba(0,0,0,0.5)';

    // Format date like the design: "Today, 8:12am"
    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            hour: 'numeric',
            minute: 'numeric'
        });
    };

    const handlePress = () => {
        if (isSelectionMode && onToggleSelection) {
            onToggleSelection(post.id);
            return;
        }

        if (post.type === 'image' && post.uri) {
            // Navigate to image viewer for images
            router.push({
                pathname: '/image-viewer',
                params: { uri: post.uri }
            });
        } else if (post.type === 'note') {
            // Navigate to note editor for notes
            router.push({
                pathname: '/note',
                params: {
                    id: post.id,
                    title: post.title || '',
                    content: post.content || ''
                }
            });
        } else if (post.type === 'voice' && post.uri) {
            // Open Detail Modal
            router.push({
                pathname: '/voice-detail-modal',
                params: {
                    uri: post.uri,
                    date: formatDate(post.createdAt)
                }
            });
        }
    };

    const handleLongPress = () => {
        if (onLongPress) {
            onLongPress(post.id);
        }
    };

    return (
        <TouchableOpacity
            style={[
                styles.card,
                cardStyle,
                isSelected && styles.cardSelected,
                isSelectionMode && !isSelected && styles.cardUnselected
            ]}
            activeOpacity={0.9}
            onPress={handlePress}
            onLongPress={handleLongPress}
            delayLongPress={300}
        >
            {isSelected && (
                <View style={styles.selectionOverlay}>
                    <Ionicons name="checkmark-circle" size={32} color="#FFFFFF" />
                </View>
            )}

            {post.type === 'image' && post.uri ? (
                <Image source={{ uri: post.uri }} style={styles.cardImage} resizeMode="cover" />
            ) : post.type === 'voice' ? (
                <View>
                    <Text style={[styles.cardDate, { color: dateColor }]}>{formatDate(post.updatedAt || post.createdAt)}</Text>
                    <Text style={[styles.cardTitle, { color: textColor }]}>Voice Note</Text>
                    <VoiceCard post={post} isSelected={isSelected || isSelectionMode} />
                    {/* Show Metadata Keywords if available */}
                    {post.metadata?.keywords && (
                        <View style={styles.tagsContainer}>
                            {post.metadata.keywords.slice(0, 3).map((tag, i) => (
                                <Text key={i} style={[styles.tag, { color: dateColor }]}>#{tag}</Text>
                            ))}
                        </View>
                    )}
                </View>
            ) : (
                <View>
                    <Text style={[styles.cardDate, { color: dateColor }]}>{formatDate(post.updatedAt || post.createdAt)}</Text>
                    {post.title ? <Text style={[styles.cardTitle, { color: textColor }]}>{post.title}</Text> : null}
                    {post.content ? <Text style={[styles.cardBody, { color: textColor }]} numberOfLines={6}>{post.content}</Text> : null}
                    {/* Show Metadata Keywords if available */}
                    {post.metadata?.keywords && (
                        <View style={styles.tagsContainer}>
                            {post.metadata.keywords.slice(0, 2).map((tag, i) => (
                                <Text key={i} style={[styles.tag, { color: dateColor }]}>#{tag}</Text>
                            ))}
                        </View>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
}, (prevProps, nextProps) => {
    return (
        prevProps.post.id === nextProps.post.id &&
        prevProps.isSelectionMode === nextProps.isSelectionMode &&
        prevProps.isSelected === nextProps.isSelected &&
        prevProps.index === nextProps.index
    );
});

export default NoteCard;

const styles = StyleSheet.create({
    card: {
        borderRadius: 24, // High border radius like image
        padding: 15,
        minHeight: 140, // Ensure cards have substance
        justifyContent: 'space-between',
        overflow: 'hidden', // Add overflow hidden for selection overlay
        marginBottom: 16,
    },
    cardSelected: {
        transform: [{ scale: 0.95 }],
        opacity: 0.8,
    },
    cardUnselected: {
        opacity: 0.5,
    },
    selectionOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.3)',
        zIndex: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardImage: {
        width: '100%',
        height: 150,
        borderRadius: 16,
    },
    cardDate: {
        fontSize: 12,
        fontWeight: '500',
        marginBottom: 8,
        textTransform: 'lowercase',
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '700', // Bold title
        marginBottom: 8,
        lineHeight: 24,
    },
    cardBody: {
        fontSize: 14,
        lineHeight: 20,
        opacity: 0.8,
    },
    // Voice Card Styles
    voiceCardContent: {
        paddingTop: 5,
    },
    voiceControlsContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 999, // Full pill
        padding: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    voiceTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 8,
        marginLeft: 4,
    },
    playButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    voiceWaveformContainer: {
        flex: 1,
        height: 24,
        justifyContent: 'center',
    },
    waveformBackground: {
        height: 4,
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    waveformProgress: {
        height: '100%',
        backgroundColor: '#1F2937',
    },
    durationText: {
        fontSize: 12,
        color: 'rgba(0,0,0,0.5)',
        fontVariant: ['tabular-nums'],
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 8,
    },
    tag: {
        fontSize: 12,
        opacity: 0.6,
    },
});
