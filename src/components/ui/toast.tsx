import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, radius } from '@/theme/tokens';
import { Glass } from './glass';

const ToastCtx = createContext<(msg: string) => void>(() => {});

/** Small glass message above the tab bar. Used to say plainly what is not built yet. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMsg({ id: Date.now(), text });
    timer.current = setTimeout(() => setMsg(null), 2200);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View key={msg.id} entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(180)} style={[styles.wrap, { bottom: insets.bottom + 168 }]} pointerEvents="none">
          <Glass strong style={styles.toast}>
            <Text style={styles.text}>{msg.text}</Text>
          </Glass>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 24 },
  toast: { borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 11 },
  text: { color: color.text, fontFamily: font.bodySemi, fontSize: 14, textAlign: 'center' },
});
