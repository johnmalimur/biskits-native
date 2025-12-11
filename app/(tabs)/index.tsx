import { Post, StorageService } from '@/services/storage';
import { Feather, Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Exact colors extracted from the "Grocery Day" screenshot
const PASTEL_COLORS = [
  '#FF9E80', // The bright orange/coral
  '#A7F3D0', // The mint green
  '#FCD34D', // The warm yellow
  '#C4B5FD', // The lavender/purple
  '#FCA5A5', // Soft red
  '#BAE6FD', // Light blue
];

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const VoiceCard = ({ post, isSelected }: { post: Post, isSelected: boolean }) => {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(post.duration ? post.duration * 1000 : 0);

  const formattedDuration = formatDuration(post.duration || (duration / 1000) || 0);

  // Unload sound when component unmounts to free memory
  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  async function handlePlayPause() {
    // 1. If currently playing, pause it
    if (isPlaying && sound) {
      await sound.pauseAsync();
      setIsPlaying(false);
      return;
    }

    // 2. If sound is loaded (paused or stopped), resume/play it
    if (sound) {
      await sound.playAsync();
      setIsPlaying(true);
      return;
    }

    // 3. If sound is NOT loaded, load it now (Lazy Loading)
    if (!post.uri) return;

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const { sound: newSound, status } = await Audio.Sound.createAsync(
        { uri: post.uri },
        { shouldPlay: true }
      );


      if (status.isLoaded && status.durationMillis) {
        setDuration(status.durationMillis);
      }

      newSound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded) {
          // Sync Progress
          const durationMs = status.durationMillis || 1;
          const currentPos = status.positionMillis;
          setProgress(currentPos / durationMs);

          // Handle Finish
          if (status.didJustFinish) {
            setIsPlaying(false);
            setProgress(0);       // Reset bar visuals immediately
            newSound.stopAsync(); // Stop and reset audio position to 0
          }
        }
      });

      setSound(newSound);
      setIsPlaying(true);

    } catch (error) {
      console.log("Error loading sound", error);
    }
  }

  return (
    <View style={styles.voiceCardContent}>
      {(post.title && post.title !== 'Voice Note') && (
        <Text style={styles.voiceTitle}>{post.title}</Text>
      )}

      <View style={styles.voiceControlsContainer}>
        <TouchableOpacity
          style={styles.playButton}
          onPress={handlePlayPause}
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

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
};

const NoteCard = React.memo(({
  post,
  index,
  isSelectionMode,
  isSelected,
  onToggleSelection,
  onLongPress
}: {
  post: Post;
  index: number;
  isSelectionMode: boolean;
  isSelected: boolean;
  onToggleSelection: (id: string) => void;
  onLongPress: (id: string) => void;
}) => {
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
    if (isSelectionMode) {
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
      onLongPress={() => onLongPress(post.id)}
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

export default function HomeScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Notes' | 'Photos' | 'Voice'>('All');
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Refs to track state for useFocusEffect (avoiding stale closures)
  const isSelectionModeRef = useRef(isSelectionMode);
  const selectedPostIdsRef = useRef(selectedPostIds);

  // Sync Refs
  useEffect(() => {
    isSelectionModeRef.current = isSelectionMode;
  }, [isSelectionMode]);

  useEffect(() => {
    selectedPostIdsRef.current = selectedPostIds;
  }, [selectedPostIds]);

  const loadPosts = async () => {
    const data = await StorageService.getPosts();
    setPosts(data);
    // Don't set filteredPosts here - let the useEffect handle filtering
    // This prevents the flash of all posts when refreshing a filtered category

    // Check ref values for current state
    if (isSelectionModeRef.current) {
      const existingIds = data.map(p => p.id);
      const currentSelection = selectedPostIdsRef.current;
      const remainingSelection = currentSelection.filter(id => existingIds.includes(id));

      if (remainingSelection.length === 0) {
        setIsSelectionMode(false);
        setSelectedPostIds([]);
      } else if (remainingSelection.length !== currentSelection.length) {
        // Update selection if some items were deleted but not all
        setSelectedPostIds(remainingSelection);
      }
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [])
  );

  // Handle justDeleted param from delete confirmation
  const routeParams = useLocalSearchParams();
  useEffect(() => {
    if (routeParams.justDeleted === 'true') {
      setIsSelectionMode(false);
      setSelectedPostIds([]);
      loadPosts();
    }
  }, [routeParams.justDeleted]);

  // Handle Hardware Back Button
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (isSearching) {
          setIsSearching(false);
          setSearchQuery('');
          return true; // prevent default behavior
        }
        if (isSelectionMode) {
          cancelSelection();
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => subscription.remove();
    }, [isSearching, isSelectionMode])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  }, []);

  // Search and Category Logic with Sorting
  useEffect(() => {
    let result = [...posts]; // Clone to avoid mutation

    // 1. Sort by timestamp (updatedAt if exists, else createdAt) - newest first
    result.sort((a, b) => {
      const aTime = a.updatedAt || a.createdAt;
      const bTime = b.updatedAt || b.createdAt;
      return bTime - aTime; // Descending (newest first)
    });

    // 2. Filter by Category
    if (selectedCategory !== 'All') {
      result = result.filter(p => {
        if (selectedCategory === 'Notes') return p.type === 'note';
        if (selectedCategory === 'Photos') return p.type === 'image';
        if (selectedCategory === 'Voice') return p.type === 'voice';
        return true;
      });
    }

    // 3. Filter by Search Query
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(post => {
        const matchTitle = post.title?.toLowerCase().includes(lowerQuery);
        const matchContent = post.content?.toLowerCase().includes(lowerQuery);
        const matchKeywords = post.metadata?.keywords?.some(k => k.toLowerCase().includes(lowerQuery));
        return matchTitle || matchContent || matchKeywords;
      });
    }

    // Animate layout changes when posts reorder
    LayoutAnimation.configureNext({
      duration: 300,
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
      },
    });

    setFilteredPosts(result);
  }, [searchQuery, posts, selectedCategory]);

  // Selection Logic
  const handleLongPress = useCallback((id: string) => {
    setIsSelectionMode(true);
    setSelectedPostIds((prev) => [...prev, id]);
  }, []);

  const toggleSelection = useCallback((id: string) => {
    setSelectedPostIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter(pid => pid !== id);
      } else {
        return [...prev, id];
      }
    });
  }, []);

  // Exit selection mode if no items are selected
  useEffect(() => {
    if (isSelectionMode && selectedPostIds.length === 0) {
      setIsSelectionMode(false);
    }
  }, [selectedPostIds, isSelectionMode]);

  const handleSelectAll = useCallback(() => {
    if (selectedPostIds.length === filteredPosts.length) {
      setSelectedPostIds([]);
    } else {
      setSelectedPostIds(filteredPosts.map(p => p.id));
    }
  }, [filteredPosts, selectedPostIds.length]);

  const deleteSelected = async () => {
    if (selectedPostIds.length === 0) return;
    // Navigate to confirmation instead of alerting
    router.push({
      pathname: '/delete-confirmation',
      params: { ids: JSON.stringify(selectedPostIds) }
    });
    // We clear selection after confirmation or when focus returns
  };

  const cancelSelection = () => {
    setSelectedPostIds([]);
    setIsSelectionMode(false);
  };

  // Helper to split posts into two columns for Masonry layout
  const { leftColumn, rightColumn } = useMemo(() => {
    const left: Post[] = [];
    const right: Post[] = [];
    filteredPosts.forEach((post, index) => {
      if (index % 2 === 0) left.push(post);
      else right.push(post);
    });
    return { leftColumn: left, rightColumn: right };
  }, [filteredPosts]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        {isSelectionMode ? (
          <TouchableOpacity onPress={handleSelectAll}>
            <Text style={styles.headerActionText}>
              {selectedPostIds.length === filteredPosts.length ? 'Deselect All' : 'Select All'}
            </Text>
          </TouchableOpacity>
        ) : isSearching ? (
          <View style={styles.searchBarContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search notes..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => { setIsSearching(false); setSearchQuery(''); }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{ padding: 4 }}
            >
              <Ionicons name="close-circle" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.headerTitle}>biskits</Text>
        )}

        {isSelectionMode ? (
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconButton} onPress={cancelSelection}>
              <Ionicons name="close-outline" size={24} color="#1F2937" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.deleteButton, selectedPostIds.length === 0 && styles.deleteButtonDisabled]} onPress={deleteSelected} disabled={selectedPostIds.length === 0}>
              <Ionicons name="trash-outline" size={24} color="#EF4444" />
            </TouchableOpacity>
          </View>
        ) : !isSearching ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/widget-preview')}>
              <Ionicons name="phone-portrait-outline" size={24} color="#1F2937" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.searchButton} onPress={() => setIsSearching(true)}>
              <Ionicons name="search" size={24} color="#1F2937" />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Categories */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContainer}
          keyboardShouldPersistTaps="handled"
        >
          {['All', 'Notes', 'Photos', 'Voice'].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryPill,
                selectedCategory === cat && styles.categoryPillActive
              ]}
              onPress={() => setSelectedCategory(cat as any)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && styles.categoryTextActive
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {filteredPosts.length === 0 ? (
          <View style={styles.emptyState}>
            {searchQuery ? (
              <>
                <Ionicons name="search-outline" size={64} color="#E5E7EB" style={{ marginBottom: 20 }} />
                <Text style={styles.emptyText}>No results found</Text>
                <Text style={styles.emptySubtext}>Try a different keyword</Text>
              </>
            ) : (
              <>
                <Image
                  // Placeholder illustration
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/7486/7486744.png' }}
                  style={{ width: 100, height: 100, opacity: 0.5, marginBottom: 20 }}
                />
                <Text style={styles.emptyText}>No notes yet</Text>
                <Text style={styles.emptySubtext}>Tap + to add your first note</Text>
              </>
            )}
          </View>
        ) : (
          <View style={styles.masonryContainer}>
            {/* Left Column */}
            <View style={styles.column}>
              {leftColumn.map((post, i) => (
                <NoteCard
                  key={post.id}
                  post={post}
                  index={i * 2}
                  isSelectionMode={isSelectionMode}
                  isSelected={selectedPostIds.includes(post.id)}
                  onToggleSelection={toggleSelection}
                  onLongPress={handleLongPress}
                />
              ))}
              {/* Add Folder Button - Placed at bottom of left column or wherever fits */}
              <TouchableOpacity style={styles.addFolderCard} onPress={() => {/* Add Folder Logic */ }}>
                <Ionicons name="folder-open-outline" size={24} color="#9CA3AF" />
                <Text style={styles.addFolderText}>add new folder</Text>
              </TouchableOpacity>
            </View>

            {/* Right Column */}
            <View style={styles.column}>
              {rightColumn.map((post, i) => (
                <NoteCard
                  key={post.id}
                  post={post}
                  index={(i * 2) + 1}
                  isSelectionMode={isSelectionMode}
                  isSelected={selectedPostIds.includes(post.id)}
                  onToggleSelection={toggleSelection}
                  onLongPress={handleLongPress}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button - Industry standard centered or right-aligned */}
      {
        !isSelectionMode && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => router.push('/create')}
            activeOpacity={0.85}
          >
            <Feather name="plus" size={28} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        )
      }

    </SafeAreaView >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', // Clean white background like Screen 3
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 0, // Reduced from 20 to fix "too low" issue (SafeAreaView handles top inset)
    paddingBottom: 16, // More breathing room
    // Removed fixed height to allow dynamic sizing without clipping
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '400',
    fontFamily: 'System',
    color: '#000000',
    letterSpacing: -1,
    lineHeight: 42, // Explicit line height (font size * 1.2) to prevent clipping descenders
  },
  headerLogo: {
    height: 32,
    width: 100,
  },
  headerActionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    minHeight: 44, // Touch target size
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 0, // Ensure text is not clipped
    height: '100%', // Explicit height
  },
  iconButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonDisabled: {
    opacity: 0.5,
  },
  searchButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 160, // Increased to account for tab bar (88px) + FAB spacing
  },
  masonryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  column: {
    width: '48%', // Leaves ~4% gap
    gap: 16, // Vertical gap between cards
  },
  card: {
    borderRadius: 24, // High border radius like image
    padding: 15,
    minHeight: 140, // Ensure cards have substance
    justifyContent: 'space-between',
    overflow: 'hidden', // Add overflow hidden for selection overlay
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
  // Add Folder Dashed Card
  addFolderCard: {
    height: 100,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  addFolderText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '500',
  },
  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  // Floating Action Button - Industry Standard Design
  fab: {
    position: 'absolute',
    bottom: 24, // Just above tab bar
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1F2937', // Slate gray - more sophisticated than pure black
    justifyContent: 'center',
    alignItems: 'center',
    // iOS shadow
    shadowColor: '#1F2937',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    // Android shadow
    elevation: 8,
    // Ensure it's above other content
    zIndex: 999,
  },
  categoriesContainer: {
    paddingHorizontal: 24,
    gap: 12,
    flexDirection: 'row',
    paddingBottom: 8, // Just padding, no fixed height
    paddingRight: 40,
  },
  categoryPill: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryPillActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },

});