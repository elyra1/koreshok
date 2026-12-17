import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { colors } from '../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: colors.paper,
        },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Каталог',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="book-outline"
              size={22}
              color={typeof color === 'number' ? colors.muted : (color ?? colors.muted)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="genres"
        options={{
          title: 'Жанры',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="library-outline"
              size={22}
              color={typeof color === 'number' ? colors.muted : (color ?? colors.muted)}
            />
          ),
        }}
      />
    </Tabs>
  );
}
