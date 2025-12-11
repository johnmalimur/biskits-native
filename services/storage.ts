import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

export type PostType = 'note' | 'image' | 'voice';

export interface Post {
    id: string;
    type: PostType;
    title?: string;
    content?: string;
    uri?: string;
    metadata?: {
        keywords: string[];
        mood?: string;
    };
    duration?: number;
    createdAt: number;
    updatedAt?: number;
}

const STORAGE_KEY = 'biskits_posts';

// 1. Helper to get Document Directory safely
const getDocDir = () => {
    // Cast to any to avoid TS error, but runtime works
    return (FileSystem as any).documentDirectory || '';
};

// 2. Helper to Move Temp Files to Permanent Storage
// Returns a RELATIVE path (e.g., "media/12345.jpg")
const saveToPermanentStorage = async (tempUri: string, type: 'image' | 'voice'): Promise<string> => {
    try {
        const docDir = getDocDir();
        const mediaDir = docDir + 'media/';

        // Ensure directory exists
        const dirInfo = await FileSystem.getInfoAsync(mediaDir);
        if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(mediaDir, { intermediates: true });
        }

        // Determine extension
        const ext = type === 'image' ? 'jpg' : 'm4a';
        const filename = `${type}_${Date.now()}.${ext}`;
        const destPath = mediaDir + filename;

        // Copy file
        await FileSystem.copyAsync({ from: tempUri, to: destPath });

        // Return RELATIVE path for DB storage
        return 'media/' + filename;
    } catch (error) {
        console.error(`Error saving ${type}:`, error);
        return tempUri; // Fallback to temp path if copy fails
    }
};

const generateMockMetadata = (content: string = '', type: PostType) => {
    const keywords = ['work', 'personal', 'urgent', 'idea'];
    const moods = ['neutral', 'happy', 'serious', 'calm'];
    const randomKeywords = keywords.filter(() => Math.random() > 0.5);
    const randomMood = moods[Math.floor(Math.random() * moods.length)];

    return {
        keywords: randomKeywords.length > 0 ? randomKeywords : ['uncategorized'],
        mood: randomMood
    };
};

export const StorageService = {

    async getPosts(): Promise<Post[]> {
        try {
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            const posts = jsonValue != null ? JSON.parse(jsonValue) : [];
            const docDir = getDocDir();

            // HYDRATE PATHS: Convert "media/x.jpg" -> "file:///.../media/x.jpg"
            return posts.map((p: any) => {
                if (p.uri && !p.uri.startsWith('file://') && !p.uri.startsWith('http')) {
                    return { ...p, uri: docDir + p.uri };
                }

                // Legacy fix for notes
                if (p.type === 'note' && p.content?.startsWith('{')) {
                    try {
                        const parsed = JSON.parse(p.content);
                        return { ...p, title: parsed.title, content: parsed.body };
                    } catch (e) { return p; }
                }
                return p;
            });
        } catch (e) {
            console.error('Failed to fetch posts', e);
            return [];
        }
    },

    async savePost(post: Partial<Post> & { type: PostType }): Promise<Post> {
        const currentPosts = await this.getPosts();
        let finalPost: Post;
        const docDir = getDocDir();

        // --- CRITICAL FIX: Handle File Persistence ---
        // If it's a new file (starts with file://), move it to permanent storage
        if (post.uri && post.uri.startsWith('file://')) {
            if (post.type === 'image') {
                const relativePath = await saveToPermanentStorage(post.uri, 'image');
                post.uri = relativePath;
            } else if (post.type === 'voice') {
                const relativePath = await saveToPermanentStorage(post.uri, 'voice');
                post.uri = relativePath;
            }
        }
        // ---------------------------------------------

        const metadata = post.metadata || generateMockMetadata(post.content || post.title, post.type);

        const now = Date.now();

        if (post.id) {
            // UPDATE
            const updatedPosts = currentPosts.map(p =>
                p.id === post.id
                    ? { ...p, ...post, metadata: { ...p.metadata, ...metadata }, updatedAt: now }
                    : p
            );

            // We must strip paths before saving to DB
            await this.persistPosts(updatedPosts);

            // Return the HYDRATED version for the UI
            const savedRelative = updatedPosts.find(p => p.id === post.id) as Post;
            finalPost = { ...savedRelative };
        } else {
            // CREATE
            const newId = now.toString();
            const newPostEntry = {
                ...post, // This contains the RELATIVE URI now
                metadata,
                id: newId,
                createdAt: now,
            } as Post;

            const updatedPosts = [newPostEntry, ...currentPosts];

            await this.persistPosts(updatedPosts);

            finalPost = { ...newPostEntry };
        }

        // Hydrate the return value so the UI can display/play it immediately
        if (finalPost.uri && !finalPost.uri.startsWith('file://')) {
            finalPost.uri = docDir + finalPost.uri;
        }

        return finalPost;
    },

    // Helper to strip paths before saving to AsyncStorage
    async persistPosts(posts: Post[]) {
        const docDir = getDocDir();
        const postsToSave = posts.map(p => {
            // If URI is absolute (contains docDir), make it relative
            if (p.uri && p.uri.startsWith(docDir)) {
                return { ...p, uri: p.uri.replace(docDir, '') };
            }
            return p;
        });
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(postsToSave));
    },

    async clearAll() {
        try {
            await AsyncStorage.removeItem(STORAGE_KEY);
            const mediaDir = getDocDir() + 'media/';
            await FileSystem.deleteAsync(mediaDir, { idempotent: true });
        } catch (e) {
            console.error('Failed to clear data', e);
        }
    },

    async deletePosts(ids: string[]) {
        try {
            // Get posts (which are hydrated with full paths)
            const currentPosts = await this.getPosts();
            const postsToDelete = currentPosts.filter(p => ids.includes(p.id));
            const remainingPosts = currentPosts.filter(p => !ids.includes(p.id));

            for (const post of postsToDelete) {
                if (post.uri && post.uri.startsWith('file://')) {
                    try {
                        // Delete the actual file
                        await FileSystem.deleteAsync(post.uri, { idempotent: true });
                    } catch (e) {
                        console.error('Failed to delete file', e);
                    }
                }
            }

            // Save remaining (stripping paths handled by persistPosts)
            await this.persistPosts(remainingPosts);
        } catch (e) {
            console.error('Failed to delete posts', e);
            throw e;
        }
    },

    async ensureDirExists() {
        try {
            const imagesDir = getDocDir() + 'media/';
            const dirInfo = await FileSystem.getInfoAsync(imagesDir);
            if (!dirInfo.exists) {
                await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
            }
        } catch (e) {
            console.log('Error creating directory:', e);
        }
    },

    async saveImage(uri: string): Promise<string> {
        await this.ensureDirExists();
        const filename = uri.split('/').pop() || `${Date.now()}.jpg`;
        const destPath = getDocDir() + 'media/' + filename;
        await FileSystem.copyAsync({ from: uri, to: destPath });
        return destPath;
    }
};