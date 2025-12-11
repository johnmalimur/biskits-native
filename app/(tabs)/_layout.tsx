import { HapticTab } from '@/components/haptic-tab';
import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false, // Instagram style: no labels
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#9CA3AF',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 0.5,
          borderTopColor: '#E5E7EB', // Subtle separator
          height: Platform.OS === 'ios' ? 96 : 70, // Increased height
          paddingTop: 12,
          paddingBottom: Platform.OS === 'ios' ? 34 : 16, // Increased bottom padding for safe area
          elevation: 0, // Remove shadow
          shadowOpacity: 0, // Remove shadow
        },
        tabBarIconStyle: {
          // Centered icons
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'notes',
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="grid"
              size={24}
              color={color}
              style={{ opacity: focused ? 1 : 0.7 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'create',
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="plus-circle"
              size={28}
              color={color}
              style={{ opacity: focused ? 1 : 0.7 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'profile',
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="user"
              size={24}
              color={color}
              style={{ opacity: focused ? 1 : 0.7 }}
            />
          ),
        }}
      />
    </Tabs>
  );
}