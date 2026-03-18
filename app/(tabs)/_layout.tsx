import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#09090b',
          borderTopColor: '#27272a',
          height: 100,
          paddingBottom: 28,
          paddingTop: 12,
        },
        tabBarActiveTintColor: '#14b8a6',
        tabBarInactiveTintColor: '#71717a',
        tabBarLabelStyle: {
          fontSize: 14,
          fontWeight: '700',
        },
        headerStyle: {
          backgroundColor: '#09090b',
        },
        headerTitleStyle: {
          color: '#f4f4f5',
          fontWeight: '700',
          fontSize: 20,
        },
        headerTitleAlign: 'center',
      }}
    >
      <Tabs.Screen
        name="clock"
        options={{
          title: 'Clock In/Out',
          headerTitle: 'Clock In / Out',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" size={size + 4} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="shifts"
        options={{
          title: 'My Shifts',
          headerTitle: 'My Shifts',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size + 4} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="leave"
        options={{
          title: 'Leave',
          headerTitle: 'Leave Request',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="airplane-outline" size={size + 4} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
