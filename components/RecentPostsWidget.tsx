
import { Post, StorageService } from '@/services/storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, View } from 'react-native';
import NoteCard from './NoteCard';

const { height } = Dimensions.get('window');

// This mimics an Android Home Screen Widget
// "Half screen sized" -> ~50% height
// "Show home screen posts - latest 10"
// "Same style like in home"
// "Scroll available"

const RecentPostsWidget = () => {
    const [posts, setPosts] = useState<Post[]>([]);

    const loadPosts = async () => {
        const data = await StorageService.getPosts();
        // Sort by updatedAt (newest first)
        const sorted = [...data].sort((a, b) => {
            const aTime = a.updatedAt || a.createdAt;
            const bTime = b.updatedAt || b.createdAt;
            return bTime - aTime;
        });
        // Take top 10
        setPosts(sorted.slice(0, 10));
    };

    useFocusEffect(
        useCallback(() => {
            loadPosts();
        }, [])
    );

    return (
        <View style={styles.widgetContainer}>
            <View style={styles.header}>
                <Text style={styles.headerText}>Recent Biskits</Text>
            </View>
            <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {posts.map((post, i) => (
                    <NoteCard
                        key={post.id}
                        post={post}
                        index={i}
                    />
                ))}
                {posts.length === 0 && (
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No recent posts</Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

export default RecentPostsWidget;

const styles = StyleSheet.create({
    widgetContainer: {
        height: height * 0.5, // Half screen height
        width: '100%',
        backgroundColor: 'rgba(255,255,255,0.95)', // Slightly translucent like a widget
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
        backgroundColor: '#F9FAFB',
    },
    headerText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6B7280',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    scrollArea: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
    },
    empty: {
        padding: 20,
        alignItems: 'center',
    },
    emptyText: {
        color: '#9CA3AF',
    },
});
