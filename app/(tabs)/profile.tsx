
import { PASTEL_COLORS } from '@/components/NoteCard';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Post, StorageService } from '@/services/storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [stats, setStats] = useState({
        totalNotes: 0,
        totalImages: 0,
        totalItems: 0,
    });

    const loadData = async () => {
        const data = await StorageService.getPosts();
        setPosts(data);

        const noteCount = data.filter(p => p.type === 'note').length;
        const imageCount = data.filter(p => p.type === 'image').length;
        const voiceCount = data.filter(p => p.type === 'voice').length;

        setStats({
            totalNotes: noteCount,
            totalImages: imageCount + voiceCount, // Grouping media
            totalItems: data.length,
        });
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const handleClearAll = () => {
        Alert.alert(
            'Clear All Data?',
            'This will permanently delete all your notes and images. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear All',
                    style: 'destructive',
                    onPress: async () => {
                        await StorageService.clearAll();
                        await loadData();
                    },
                },
            ]
        );
    };

    const getRecentActivity = () => {
        return posts.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)).slice(0, 3);
    };

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));

        if (hours < 1) return 'just now';
        if (hours < 24) return `${hours}h ago`;
        if (hours < 48) return 'yesterday';
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>profile</Text>
                <View style={styles.headerActions}>
                    {/* Optional: Add action buttons here if needed */}
                </View>
            </View>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >


                {/* Subheader / User Info */}
                <View style={styles.profileHeader}>
                    <View style={[styles.avatarContainer, { backgroundColor: PASTEL_COLORS[3] }]}>
                        <Text style={styles.avatarEmoji}>👾</Text>
                    </View>
                    <View>
                        <Text style={styles.name}>my collection</Text>
                        <Text style={styles.subtitle}>{stats.totalItems} items saved</Text>
                    </View>
                </View>

                {/* Stats Grid */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>overview</Text>
                    <View style={styles.statsGrid}>
                        <View style={[styles.statCard, { backgroundColor: PASTEL_COLORS[2] }]}>
                            <Text style={styles.statValue}>{stats.totalNotes}</Text>
                            <Text style={styles.statLabel}>notes</Text>
                            <IconSymbol name="doc.text.fill" size={20} color="rgba(0,0,0,0.5)" style={styles.statIcon} />
                        </View>

                        <View style={[styles.statCard, { backgroundColor: PASTEL_COLORS[5] }]}>
                            <Text style={styles.statValue}>{stats.totalImages}</Text>
                            <Text style={styles.statLabel}>media</Text>
                            <IconSymbol name="photo.fill" size={20} color="rgba(0,0,0,0.5)" style={styles.statIcon} />
                        </View>

                        <View style={[styles.statCard, { backgroundColor: PASTEL_COLORS[1] }]}>
                            <Text style={styles.statValue}>{stats.totalItems}</Text>
                            <Text style={styles.statLabel}>total</Text>
                            <IconSymbol name="archivebox.fill" size={20} color="rgba(0,0,0,0.5)" style={styles.statIcon} />
                        </View>
                    </View>
                </View>

                {/* Recent Activity */}
                {posts.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>recent activity</Text>
                        <View style={styles.activityList}>
                            {getRecentActivity().map((post, i) => (
                                <View key={post.id} style={styles.activityItem}>
                                    <View style={[styles.activityIcon, { backgroundColor: PASTEL_COLORS[i % PASTEL_COLORS.length] }]}>
                                        <Text style={styles.activityEmoji}>
                                            {post.type === 'note' ? '📝' : post.type === 'voice' ? '🎤' : '📸'}
                                        </Text>
                                    </View>
                                    <View style={styles.activityContent}>
                                        <Text style={styles.activityTitle} numberOfLines={1}>
                                            {post.title || (post.type === 'note' ? post.content : 'Untitled')}
                                        </Text>
                                        <Text style={styles.activityTime}>{formatDate(post.updatedAt || post.createdAt)}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Settings Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>settings</Text>

                    <View style={styles.settingsGroup}>
                        <TouchableOpacity style={styles.settingItem}>
                            <View style={styles.settingIconContainer}>
                                <IconSymbol name="paintbrush" size={20} color="#1F2937" />
                            </View>
                            <Text style={styles.settingText}>appearance</Text>
                            <IconSymbol name="chevron.right" size={16} color="#9CA3AF" />
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <TouchableOpacity style={styles.settingItem}>
                            <View style={styles.settingIconContainer}>
                                <IconSymbol name="bell" size={20} color="#1F2937" />
                            </View>
                            <Text style={styles.settingText}>notifications</Text>
                            <IconSymbol name="chevron.right" size={16} color="#9CA3AF" />
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <TouchableOpacity style={styles.settingItem}>
                            <View style={styles.settingIconContainer}>
                                <IconSymbol name="lock" size={20} color="#1F2937" />
                            </View>
                            <Text style={styles.settingText}>privacy</Text>
                            <IconSymbol name="chevron.right" size={16} color="#9CA3AF" />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={styles.dangerButton}
                        onPress={handleClearAll}
                    >
                        <IconSymbol name="trash" size={20} color="#EF4444" />
                        <Text style={styles.dangerText}>clear all data</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.version}>version 1.0.0</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF', // Clean white background
    },
    scrollContent: {
        paddingBottom: 100,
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
        // Match Home header
    },
    headerActions: {
        flexDirection: 'row',
        gap: 12,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginBottom: 32,
        gap: 16,
    },
    avatarContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarEmoji: {
        fontSize: 32,
    },
    name: {
        fontSize: 20,
        fontWeight: '600',
        color: '#1F2937',
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginTop: 2,
    },
    section: {
        paddingHorizontal: 24,
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 16,
        letterSpacing: -0.5,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    statCard: {
        flex: 1,
        padding: 16,
        borderRadius: 24, // Match NoteCard radius
        height: 120,
        justifyContent: 'space-between',
    },
    statValue: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1F2937',
    },
    statLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(31, 41, 55, 0.6)',
    },
    statIcon: {
        alignSelf: 'flex-end',
    },
    activityList: {
        gap: 12,
    },
    activityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    activityIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    activityEmoji: {
        fontSize: 24,
    },
    activityContent: {
        flex: 1,
    },
    activityTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 2,
    },
    activityTime: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    settingsGroup: {
        backgroundColor: '#F9FAFB',
        borderRadius: 24,
        padding: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    settingIconContainer: {
        marginRight: 12,
    },
    settingText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        color: '#1F2937',
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginLeft: 48, // Indent to match text
    },
    dangerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 24,
        padding: 16,
        gap: 8,
        backgroundColor: '#FEE2E2',
        borderRadius: 24,
    },
    dangerText: {
        color: '#EF4444',
        fontSize: 16,
        fontWeight: '600',
    },
    version: {
        textAlign: 'center',
        color: '#E5E7EB',
        fontSize: 12,
        marginBottom: 20,
    }
});