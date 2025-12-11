
import RecentPostsWidget from '@/components/RecentPostsWidget';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function WidgetPreviewScreen() {
    const router = useRouter();

    return (
        <View style={styles.container}>
            {/* Visual Context - blurred background or wallpaper-like color */}
            <View style={styles.wallpaper}>

                <SafeAreaView style={styles.safeArea}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="close-circle" size={32} color="#FFFFFF" />
                        <Text style={styles.backText}>Close Preview</Text>
                    </TouchableOpacity>

                    <View style={styles.content}>
                        <Text style={styles.label}>Widget Preview (50% Height)</Text>

                        {/* The Widget */}
                        <RecentPostsWidget />

                        <Text style={styles.description}>
                            This component renders the latest 10 posts in a scrollable list, designed for a Home Screen Widget.
                        </Text>
                    </View>
                </SafeAreaView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000', // Black background to mock screen off/wallpaper
    },
    wallpaper: {
        flex: 1,
        backgroundColor: '#6366F1', // Indigo wallpaper
        justifyContent: 'center',
    },
    safeArea: {
        flex: 1,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        gap: 8,
    },
    backText: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
        gap: 20,
    },
    label: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    description: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        textAlign: 'center',
        paddingHorizontal: 40,
    }
});
