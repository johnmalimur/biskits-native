import { StorageService } from '@/services/storage';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// --- Modern Red Palette ---
const ACCENT_RED = '#EF4444'; // Bright Red
const ACCENT_RED_SOFT = '#FEE2E2'; // Very light red background
const ACCENT_RED_RING = '#FECaca'; // Middle ring
const TEXT_DARK = '#111827';
const TEXT_GRAY = '#6B7280';

export default function DeleteConfirmationScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();

    // Parse IDs safely
    let ids: string[] = [];
    try {
        if (typeof params.ids === 'string') {
            ids = JSON.parse(params.ids);
        }
    } catch (e) {
        console.error("Failed to parse ids", e);
    }

    const count = ids.length;
    const bottomSheetRef = useRef<BottomSheet>(null);

    // 1. Taller Snap Point for "Full Content" feel (50% of screen)
    const snapPoints = useMemo(() => ['50%'], []);

    const handleSheetChanges = useCallback((index: number) => {
        if (index === -1) {
            router.back();
        }
    }, []);

    const confirmDelete = async () => {
        if (count > 0) {
            await StorageService.deletePosts(ids);
        }
        router.back();
    };

    const handleCancel = () => {
        bottomSheetRef.current?.close(); // Animate close before navigation
    };

    // 2. Professional Backdrop
    const renderBackdrop = useCallback(
        (props: any) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                opacity={0.5}
            />
        ),
        []
    );

    return (
        <GestureHandlerRootView style={styles.container}>
            <BottomSheet
                ref={bottomSheetRef}
                index={0}
                snapPoints={snapPoints}
                onChange={handleSheetChanges}
                enablePanDownToClose={true}
                backdropComponent={renderBackdrop}
                backgroundStyle={styles.sheetBackground}
                handleIndicatorStyle={styles.handleIndicator}
            >
                <BottomSheetView style={styles.contentContainer}>

                    {/* Icon with Double Ring Effect */}
                    <View style={styles.iconContainer}>
                        <View style={styles.iconOuterRing}>
                            <View style={styles.iconInner}>
                                <Ionicons name="trash-bin" size={36} color={ACCENT_RED} />
                            </View>
                        </View>
                    </View>

                    {/* Text Content */}
                    <View style={styles.textContainer}>
                        <Text style={styles.title}>
                            Delete {count} {count === 1 ? 'Item' : 'Items'}?
                        </Text>
                        <Text style={styles.subtitle}>
                            Are you sure you want to do this? This action cannot be undone and these items will be lost forever.
                        </Text>
                    </View>

                    {/* Vertical Button Stack for Better UX */}
                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={styles.deleteButton}
                            activeOpacity={0.8}
                            onPress={confirmDelete}
                        >
                            <Text style={styles.deleteButtonText}>Yes, Delete</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.cancelButton}
                            activeOpacity={0.6}
                            onPress={handleCancel}
                        >
                            <Text style={styles.cancelButtonText}>No, Keep It</Text>
                        </TouchableOpacity>
                    </View>

                </BottomSheetView>
            </BottomSheet>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent', // Important for backdrop visibility
    },
    sheetBackground: {
        backgroundColor: '#FFFFFF',
        borderRadius: 32, // More rounded
    },
    handleIndicator: {
        backgroundColor: '#E5E7EB',
        width: 48,
        height: 5,
        borderRadius: 3,
        marginTop: 12,
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center', // Centers vertically
        paddingBottom: 40,
    },

    // Icon Styles
    iconContainer: {
        marginBottom: 24,
    },
    iconOuterRing: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: ACCENT_RED_SOFT, // Lightest Red
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconInner: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#FECaca', // Mid Red
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Text Styles
    textContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 24,
        fontWeight: '800', // Extra bold
        color: TEXT_DARK,
        marginBottom: 12,
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 16,
        color: TEXT_GRAY,
        textAlign: 'center',
        lineHeight: 24,
        maxWidth: '90%',
    },

    // Button Styles
    footer: {
        width: '100%',
        gap: 16, // Vertical space between buttons
    },
    deleteButton: {
        width: '100%',
        backgroundColor: ACCENT_RED,
        paddingVertical: 18,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: ACCENT_RED,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    deleteButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
    },
    cancelButton: {
        width: '100%',
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        color: TEXT_DARK,
        fontSize: 17,
        fontWeight: '600',
    },
});