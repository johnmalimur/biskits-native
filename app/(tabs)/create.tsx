import { StorageService } from '@/services/storage';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CreateScreen() {
    const router = useRouter();

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            allowsMultipleSelection: true,
            quality: 1,
        });

        if (!result.canceled) {
            try {
                // Save all selected images
                for (const asset of result.assets) {
                    const localPath = await StorageService.saveImage(asset.uri);
                    await StorageService.savePost({
                        type: 'image',
                        uri: localPath,
                    });
                }
                router.navigate('/');
            } catch (e) {
                Alert.alert('Error', 'Failed to save image(s)');
            }
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>create new</Text>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Action Cards */}
                <View style={styles.cardsContainer}>
                    {/* Row 1: Quick Note (Full Width) */}
                    <TouchableOpacity
                        style={[styles.card, { backgroundColor: '#fef3c7' }]}
                        onPress={() => router.push('/note')}
                        activeOpacity={0.9}
                    >
                        <Text style={styles.cardEmoji}>✏️</Text>
                        <Text style={styles.cardTitle}>quick note</Text>
                        <Text style={styles.cardDescription}>jot down your thoughts</Text>
                    </TouchableOpacity>

                    {/* Row 2: Split Row */}
                    <View style={styles.row}>
                        <TouchableOpacity
                            style={[styles.card, styles.halfCard, { backgroundColor: '#c7d2fe' }]}
                            onPress={() => router.push('/camera')}
                            activeOpacity={0.9}
                        >
                            <Text style={styles.cardEmoji}>📸</Text>
                            <Text style={styles.cardTitle}>photo</Text>
                            <Text style={styles.cardDescription}>capture it</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.card, styles.halfCard, { backgroundColor: '#d9f99d' }]}
                            onPress={pickImage}
                            activeOpacity={0.9}
                        >
                            <Text style={styles.cardEmoji}>🖼️</Text>
                            <Text style={styles.cardTitle}>gallery</Text>
                            <Text style={styles.cardDescription}>import</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Row 3: Voice Record (Full Width) */}
                    <TouchableOpacity
                        style={[styles.card, { backgroundColor: '#ffedd5' }]} // Orange/Peach
                        onPress={() => router.push('/voice-recorder')}
                        activeOpacity={0.9}
                    >
                        <Text style={styles.cardEmoji}>🎙️</Text>
                        <Text style={styles.cardTitle}>voice note</Text>
                        <Text style={styles.cardDescription}>record audio instantly</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF', // Match home screen
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 0,
        paddingBottom: 16,
    },
    headerTitle: {
        fontSize: 34,
        fontWeight: '400',
        fontFamily: 'System',
        color: '#000000',
        letterSpacing: -1,
        lineHeight: 42,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 30,
        paddingBottom: 120, // Space for tab bar
    },
    cardsContainer: {
        gap: 16,
    },
    row: {
        flexDirection: 'row',
        gap: 16,
    },
    card: {
        borderRadius: 24,
        padding: 28,
        minHeight: 160,
        justifyContent: 'flex-end',
    },
    halfCard: {
        flex: 1,
        padding: 20, // Slightly less padding for smaller cards
        minHeight: 180, // Taller to fit content nicely
    },
    cardEmoji: {
        fontSize: 48,
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 4,
        letterSpacing: -0.3,
    },
    cardDescription: {
        fontSize: 14,
        color: '#64748b',
        fontWeight: '500',
    },
});