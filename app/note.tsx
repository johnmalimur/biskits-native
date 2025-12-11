import { StorageService } from '@/services/storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NoteScreen() {
    const router = useRouter();
    const navigation = useNavigation<any>();
    const params = useLocalSearchParams();

    // State: Initialize with params if they exist (Edit Mode), otherwise defaults (Create Mode)
    const [title, setTitle] = useState(params.title as string || '');
    const [content, setContent] = useState(params.content as string || '');

    // formatting state
    const [selectedColor, setSelectedColor] = useState('#C6F432');
    const [isChecklistMode, setIsChecklistMode] = useState(false);
    const [fontSize, setFontSize] = useState(16);
    const [alignment, setAlignment] = useState<'left' | 'center' | 'right'>('left');

    const currentDate = new Date().toLocaleDateString('en-US', {
        weekday: 'short', day: 'numeric', month: 'short', year: '2-digit'
    });

    const handleSave = async () => {
        if (!content.trim() && !title.trim()) return;

        try {
            // Only include ID if it exists (for editing existing notes)
            const postData: any = {
                type: 'note',
                title: title,
                content: content,
            };

            // Only add ID if we're editing an existing note
            if (params.id) {
                postData.id = params.id as string;
            }

            await StorageService.savePost(postData);

            // If editing (has ID), go back to preserve history/context
            // If creating (no ID), redirect to Home screen
            // Reset navigation to Home Tab (clears history)
            navigation.reset({
                index: 0,
                routes: [{ name: '(tabs)' }],
            });
        } catch (error) {
            Alert.alert('Error', 'Failed to save note');
        }
    };

    const insertCheckbox = () => {
        setContent((prev) => prev + '\n✓ ');
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* WRAPPER: KeyboardAvoidingView wraps EVERYTHING.
         This pushes the Formatting Panel up when keyboard opens.
      */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
            >

                {/* 1. HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                        <Ionicons name="chevron-back" size={28} color="#000" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleSave} style={styles.iconButton}>
                        <Ionicons name="checkmark-circle" size={28} color="#000" />
                    </TouchableOpacity>
                </View>

                <View style={styles.contentContainer}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 300 }}>

                        {/* 2. TITLE SECTION - Styled like Home Screen Header */}
                        <View style={styles.titleSection}>
                            <TextInput
                                style={styles.titleInput}
                                value={title}
                                onChangeText={setTitle}
                                placeholder="your title"
                                placeholderTextColor="#A0AEC0"
                                multiline
                            />
                            <Text style={styles.dateText}>{currentDate}</Text>
                        </View>

                        {/* 3. EDITOR AREA */}
                        <TextInput
                            style={[
                                styles.bodyInput,
                                { fontSize: fontSize, textAlign: alignment }
                            ]}
                            multiline
                            placeholder="Start typing..."
                            placeholderTextColor="#A0AEC0"
                            value={content}
                            onChangeText={setContent}
                            textAlignVertical="top"
                            scrollEnabled={false} // Let the parent ScrollView handle scrolling
                        />

                        {/* Simulated Checklist Items */}
                        {isChecklistMode && (
                            <View style={styles.checklistPreview}>
                                <View style={styles.checkRow}>
                                    <View style={styles.checkBoxChecked}><Ionicons name="checkmark" size={14} color="#FFF" /></View>
                                    <Text style={styles.checkText}>Check your e-mail</Text>
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </View>

                {/* 4. DARK FORMATTING PANEL (Fixed at bottom of KeyboardAvoidingView) */}
                <View style={styles.bottomWrapper}>
                    <View style={styles.formattingPanel}>

                        <View style={styles.panelHeader}>
                            <Text style={styles.panelTitle}>Text format</Text>
                            <View style={styles.panelHandle} />
                        </View>

                        {/* Colors */}
                        <View style={styles.toolsRow}>
                            {['#FFFFFF', '#3B82F6', '#C6F432', '#EF4444'].map((color) => (
                                <TouchableOpacity
                                    key={color}
                                    onPress={() => setSelectedColor(color)}
                                    style={[
                                        styles.colorCircle,
                                        { backgroundColor: color },
                                        selectedColor === color && styles.colorCircleActive
                                    ]}
                                >
                                    {selectedColor === color && color !== '#FFFFFF' && (
                                        <Ionicons name="checkmark" size={14} color="#000" />
                                    )}
                                </TouchableOpacity>
                            ))}
                            <TouchableOpacity style={styles.colorCircleGradient}>
                                <Ionicons name="color-palette" size={16} color="#FFF" />
                            </TouchableOpacity>
                        </View>

                        {/* Alignment Tools */}
                        <View style={styles.toolsRow}>
                            <View style={styles.toolGroup}>
                                <TouchableOpacity onPress={() => setAlignment('left')} style={styles.toolIcon}>
                                    <MaterialCommunityIcons name="format-align-left" size={22} color={alignment === 'left' ? "#C6F432" : "#6B7280"} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setAlignment('center')} style={styles.toolIcon}>
                                    <MaterialCommunityIcons name="format-align-center" size={22} color={alignment === 'center' ? "#C6F432" : "#6B7280"} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setAlignment('right')} style={styles.toolIcon}>
                                    <MaterialCommunityIcons name="format-align-right" size={22} color={alignment === 'right' ? "#C6F432" : "#6B7280"} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.divider} />

                            <View style={styles.toolGroup}>
                                <TouchableOpacity style={styles.toolIcon}>
                                    <Text style={[styles.textIcon, { fontWeight: 'bold' }]}>T</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={insertCheckbox} style={styles.toolIcon}>
                                    <MaterialCommunityIcons name="checkbox-marked-outline" size={22} color="#6B7280" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Font Selection */}
                        <View style={styles.fontRow}>
                            <TouchableOpacity style={styles.fontSelector}>
                                <Text style={styles.fontSelectorText}>Nunito</Text>
                                <Ionicons name="chevron-down" size={16} color="#6B7280" />
                            </TouchableOpacity>

                            <View style={styles.sizeSelector}>
                                <Text style={styles.fontSelectorText}>Medium</Text>
                                <View style={styles.verticalLine} />
                                <Text style={styles.fontSelectorText}>{fontSize}</Text>
                            </View>
                        </View>

                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
        alignItems: 'center',
        zIndex: 10,
    },
    iconButton: {
        padding: 8,
        backgroundColor: '#F3F4F6',
        borderRadius: 20,
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 24,
    },
    titleSection: {
        marginTop: 10,
        marginBottom: 20,
    },
    // UPDATED FONT STYLE TO MATCH HOME SCREEN
    titleInput: {
        fontSize: 34,         // Matched Home Screen
        fontWeight: '400',    // Matched Home Screen
        fontFamily: 'System', // Matched Home Screen
        color: '#000',
        letterSpacing: -1,    // Matched Home Screen
        marginBottom: 8,
    },
    dateText: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    bodyInput: {
        fontSize: 16,
        color: '#1F2937',
        lineHeight: 24,
        minHeight: 150,
    },
    checklistPreview: {
        marginTop: 20,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    checkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    checkBoxChecked: {
        width: 20,
        height: 20,
        borderRadius: 4,
        backgroundColor: '#3B82F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    checkText: {
        fontSize: 16,
        color: '#374151',
    },

    // PANEL STYLES
    bottomWrapper: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        // ensure it sits at the bottom
        justifyContent: 'flex-end',
    },
    formattingPanel: {
        backgroundColor: '#1C1C1E',
        borderRadius: 24,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    panelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    panelTitle: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    panelHandle: {
        width: 40,
        height: 4,
        backgroundColor: '#3A3A3C',
        borderRadius: 2,
    },
    toolsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    colorCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    colorCircleActive: {
        borderWidth: 2,
        borderColor: '#FFF',
    },
    colorCircleGradient: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#4B5563',
        justifyContent: 'center',
        alignItems: 'center',
    },
    toolGroup: {
        flexDirection: 'row',
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        padding: 4,
    },
    divider: {
        width: 1,
        height: 20,
        backgroundColor: '#3A3A3C',
        marginHorizontal: 10,
    },
    toolIcon: {
        padding: 8,
        marginHorizontal: 2,
    },
    textIcon: {
        color: '#6B7280',
        fontSize: 18,
    },
    fontRow: {
        flexDirection: 'row',
        gap: 12,
    },
    fontSelector: {
        flex: 1,
        height: 44,
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    sizeSelector: {
        flex: 1,
        height: 44,
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    fontSelectorText: {
        color: '#D1D5DB',
        fontSize: 14,
        fontWeight: '500',
    },
    verticalLine: {
        width: 1,
        height: 20,
        backgroundColor: '#3A3A3C',
    },
});