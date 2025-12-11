import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRouter } from 'expo-router';
import { Mic, Pause, Play, Send, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    KeyboardAvoidingView,
    Modal,
    Platform,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

// UPDATE THIS IMPORT to point to your actual file location
import { StorageService } from '@/services/storage';

const VISUALIZER_BARS = 20;

export default function OverlayRecorder() {
    const router = useRouter();
    const navigation = useNavigation<any>();
    const [hasPermission, setHasPermission] = useState(false);
    const [recording, setRecording] = useState<Audio.Recording | null>(null);

    // States: 'idle', 'recording', 'paused'
    const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
    const [durationMillis, setDurationMillis] = useState(0);

    // Rename Modal States
    const [modalVisible, setModalVisible] = useState(false);
    const [recordingName, setRecordingName] = useState('');
    const [tempUri, setTempUri] = useState<string | null>(null);

    // Visualizer Values
    const barHeights = useRef(
        new Array(VISUALIZER_BARS).fill(0).map(() => new Animated.Value(5))
    ).current;

    // 1. Setup Permissions
    useEffect(() => {
        (async () => {
            try {
                const { status } = await Audio.requestPermissionsAsync();
                setHasPermission(status === 'granted');

                await Audio.setAudioModeAsync({
                    allowsRecordingIOS: true,
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: true,
                    shouldDuckAndroid: true,
                    playThroughEarpieceAndroid: false,
                });
            } catch (error) {
                console.log("Setup Error:", error);
            }
        })();
    }, []);

    // 2. Timer & Metering Logic
    useEffect(() => {
        let interval: any;

        if (status === 'recording' && recording) {
            interval = setInterval(async () => {
                const status = await recording.getStatusAsync();
                if (status.isRecording) {
                    setDurationMillis(status.durationMillis);
                    if (status.metering !== undefined) {
                        updateVisualizer(status.metering);
                    }
                }
            }, 50);
        } else if (status === 'idle') {
            setDurationMillis(0);
            resetVisualizer();
        }

        return () => clearInterval(interval);
    }, [status, recording]);

    // --- Visualizer Logic ---
    const updateVisualizer = (db: number) => {
        const minDb = -60;
        const level = Math.max(0, (db - minDb) / (0 - minDb));

        barHeights.forEach((anim, index) => {
            const positionFactor = 1 - Math.abs(index - VISUALIZER_BARS / 2) / (VISUALIZER_BARS / 2);
            const randomFactor = 0.5 + Math.random() * 0.5;

            let height = 10 + (level * 150 * positionFactor * randomFactor);
            height = Math.max(5, Math.min(height, 140));

            Animated.timing(anim, {
                toValue: height,
                duration: 50,
                useNativeDriver: false,
            }).start();
        });
    };

    const resetVisualizer = () => {
        barHeights.forEach((anim) => {
            Animated.timing(anim, { toValue: 5, duration: 200, useNativeDriver: false }).start();
        });
    };

    // 3. Recorder Controls

    const handleClosePage = async () => {
        if (status !== 'idle') {
            Alert.alert(
                "Discard Recording?",
                "If you leave now, your recording will be lost.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Discard",
                        style: "destructive",
                        onPress: () => {
                            cancelRecording(); // Cleanup
                            router.back();
                        }
                    }
                ]
            );
        } else {
            router.back();
        }
    };

    const handleMainButton = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        if (status === 'idle') {
            startRecording();
        } else if (status === 'recording') {
            pauseRecording();
        } else if (status === 'paused') {
            resumeRecording();
        }
    };

    const startRecording = async () => {
        try {
            if (!hasPermission) return;
            const { recording: newRecording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            setRecording(newRecording);
            setStatus('recording');
        } catch (err) {
            Alert.alert('Error', 'Could not start recording.');
        }
    };

    const pauseRecording = async () => {
        if (recording) {
            await recording.pauseAsync();
            setStatus('paused');
        }
    };

    const resumeRecording = async () => {
        if (recording) {
            await recording.startAsync();
            setStatus('recording');
        }
    };

    // Step 1: Stop recording and Open Modal
    const initiateSave = async () => {
        if (!recording) return;

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();

            if (uri) {
                setTempUri(uri);

                // Set Default Name
                const now = new Date();
                const timeTitle = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                setRecordingName(`Voice Note ${timeTitle}`);

                // Open Modal
                setModalVisible(true);
            }
        } catch (error) {
            console.error("Stop Error:", error);
        }
    };

    // Step 2: Actually Save to Storage
    const saveFinal = async () => {
        if (!tempUri) return;

        try {
            await StorageService.savePost({
                type: 'voice',
                uri: tempUri,
                title: recordingName.trim() || 'Untitled Voice Note',
                duration: Math.round(durationMillis / 1000),
                createdAt: Date.now(),
            });

            setModalVisible(false);
            setRecording(null);
            setStatus('idle');
            // Return to Home Tab
            // Reset to Home
            navigation.reset({
                index: 0,
                routes: [{ name: '(tabs)' }],
            });
        } catch (error) {
            Alert.alert("Error", "Failed to save to storage.");
        }
    };

    const cancelRecording = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (recording) {
            try {
                await recording.stopAndUnloadAsync();
            } catch (e) { /* ignore */ }
        }
        setRecording(null);
        setStatus('idle');
    };

    const formatTimeFull = (millis: number) => {
        const totalSeconds = Math.floor(millis / 1000);
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        const ms = Math.floor((millis % 1000) / 10);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar hidden={true} />

            {/* --- Top Header (Close Button) --- */}
            <View style={styles.headerContainer}>
                <TouchableOpacity
                    style={styles.closeButtonTop}
                    onPress={handleClosePage}
                >
                    <X size={24} color="#111827" />
                </TouchableOpacity>
            </View>

            {/* --- Visualizer Area --- */}
            <View style={styles.visualizerContainer}>
                <View style={styles.barsWrapper}>
                    {barHeights.map((anim, index) => (
                        <Animated.View
                            key={index}
                            style={[
                                styles.visualizerBar,
                                {
                                    height: anim,
                                    backgroundColor: status === 'recording' ? '#EF4444' : '#E5E7EB'
                                }
                            ]}
                        />
                    ))}
                </View>
                <Text style={styles.statusLabel}>
                    {status === 'idle' ? 'Tap to Record' : status === 'paused' ? 'Paused' : 'Recording...'}
                </Text>
            </View>

            {/* --- Timer --- */}
            <View style={styles.timerContainer}>
                <Text style={styles.timerText}>
                    {formatTimeFull(durationMillis)}
                </Text>
            </View>

            {/* --- Bottom Controls --- */}
            <View style={styles.controlsContainer}>

                {/* Left: Cancel Button */}
                <View style={styles.sideBtnWrapper}>
                    {status !== 'idle' && (
                        <TouchableOpacity
                            onPress={cancelRecording}
                            style={styles.cancelBtn}
                            activeOpacity={0.7}
                        >
                            <X size={26} color="#6B7280" />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Center: Main Action Button */}
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleMainButton}
                    style={[
                        styles.mainButton,
                        {
                            backgroundColor: status === 'recording' ? '#FEF2F2' : '#111827',
                            borderWidth: status === 'recording' ? 4 : 0,
                            borderColor: '#FCA5A5'
                        }
                    ]}
                >
                    {status === 'recording' ? (
                        <Pause size={38} color="#EF4444" fill="#EF4444" />
                    ) : status === 'paused' ? (
                        <Play size={38} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 4 }} />
                    ) : (
                        <Mic size={38} color="#FFFFFF" />
                    )}
                </TouchableOpacity>

                {/* Right: Send Button */}
                <View style={styles.sideBtnWrapper}>
                    {status !== 'idle' && (
                        <TouchableOpacity
                            onPress={initiateSave}
                            style={styles.sendBtn}
                            activeOpacity={0.7}
                        >
                            <View style={{ transform: [{ translateX: -1 }, { translateY: 1 }] }}>
                                <Send size={24} color="#FFFFFF" fill="#FFFFFF" />
                            </View>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* --- RENAME MODAL --- */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Name Recording</Text>
                        <TextInput
                            style={styles.input}
                            value={recordingName}
                            onChangeText={setRecordingName}
                            placeholder="Recording Name"
                            autoFocus
                            selectTextOnFocus
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalBtn, styles.modalBtnCancel]}
                                onPress={() => {
                                    cancelRecording(); // Or just close modal to discard? Usually discard.
                                    setModalVisible(false);
                                }}
                            >
                                <Text style={styles.modalBtnTextCancel}>Discard</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalBtn, styles.modalBtnSave]}
                                onPress={saveFinal}
                            >
                                <Text style={styles.modalBtnTextSave}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        justifyContent: 'space-between',
    },
    headerContainer: {
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'android' ? 40 : 20,
        alignItems: 'flex-end',
        zIndex: 10,
    },
    closeButtonTop: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Visualizer
    visualizerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: -40, // Pull up slightly to balance header
    },
    barsWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 150,
        width: '100%',
    },
    visualizerBar: {
        width: 6,
        marginHorizontal: 3,
        borderRadius: 3,
    },
    statusLabel: {
        marginTop: 24,
        fontSize: 14,
        fontWeight: '600',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },

    // Timer
    timerContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    timerText: {
        fontSize: 64,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        color: '#111827',
        letterSpacing: -1,
    },

    // Controls
    controlsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 36,
        paddingBottom: Platform.OS === 'ios' ? 90 : 60,
    },
    sideBtnWrapper: {
        width: 60,
        height: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    mainButton: {
        width: 90,
        height: 90,
        borderRadius: 45,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 8,
    },
    cancelBtn: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtn: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 20,
    },
    input: {
        width: '100%',
        height: 50,
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#111827',
        marginBottom: 24,
    },
    modalButtons: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    modalBtn: {
        flex: 1,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalBtnCancel: {
        backgroundColor: '#F3F4F6',
    },
    modalBtnSave: {
        backgroundColor: '#4F46E5',
    },
    modalBtnTextCancel: {
        color: '#4B5563',
        fontWeight: '600',
        fontSize: 15,
    },
    modalBtnTextSave: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 15,
    },
});