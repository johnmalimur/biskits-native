import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

import { AudioProvider } from '@/providers/audio-provider';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AudioProvider>

      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            {/* Main Tab Navigation */}
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

            {/* Note Editor Screen */}
            <Stack.Screen
              name="note"
              options={{
                headerShown: false,
                presentation: 'card',
                animation: 'slide_from_right',
                animationDuration: 150, // Even faster
              }}
            />
            <Stack.Screen
              name="delete-confirmation"
              options={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
              }}
            />

            {/* Image Viewer Screen */}
            <Stack.Screen
              name="image-viewer"
              options={{
                headerShown: false,
                presentation: 'modal',
                animation: 'fade'
              }}
            />

            {/* Camera Screen */}
            <Stack.Screen
              name="camera"
              options={{
                headerShown: false,
                presentation: 'fullScreenModal'
              }}
            />

            {/* Voice Recorder Screen */}
            <Stack.Screen
              name="voice-recorder"
              options={{
                headerShown: false,
                presentation: 'modal',
                animation: 'slide_from_bottom'
              }}
            />

            {/* Other modals */}
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
            <Stack.Screen
              name="voice-detail-modal" // Make sure this matches your filename
              options={{
                presentation: 'transparentModal', // Allows the background to be see-through
                animation: 'fade',                // Fades the screen in (so the sheet can slide up)
                headerShown: false,
                contentStyle: { backgroundColor: 'transparent' }, // Prevents white flash
              }}
            />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </GestureHandlerRootView>
    </AudioProvider>
  );
}