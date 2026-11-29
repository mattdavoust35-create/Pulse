import { Tabs } from 'expo-router/js-tabs';

import { FloatingTabBar } from '@/components/nav/tab-bar';
import { color } from '@/theme/tokens';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <FloatingTabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg }, animation: 'shift' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="create" />
      <Tabs.Screen name="rooms" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
