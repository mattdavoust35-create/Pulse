import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, radius } from '@/theme/tokens';
import { Glass } from './glass';

export type SheetAction = { label: string; danger?: boolean; onPress: () => void };
type Open = (title: string, actions: SheetAction[], subtitle?: string) => void;
const SheetCtx = createContext<Open>(() => {});

/** Bottom sheet of actions (report, block, delete…), shared by the whole app. */
export function SheetProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<{ title: string; subtitle?: string; actions: SheetAction[] } | null>(null);
  const open = useCallback<Open>((title, actions, subtitle) => setState({ title, actions, subtitle }), []);
  const close = () => setState(null);
  return (
    <SheetCtx.Provider value={open}>
      {children}
      <Modal visible={!!state} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Fermer" />
        <View style={[styles.wrap, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
          <Glass strong style={styles.sheet}>
            {state ? (
              <View>
                <Text style={styles.title}>{state.title}</Text>
                {state.subtitle ? <Text style={styles.sub}>{state.subtitle}</Text> : null}
                {state.actions.map((a) => (
                  <Pressable
                    key={a.label}
                    accessibilityRole="button"
                    onPress={() => {
                      close();
                      a.onPress();
                    }}
                    style={({ pressed }) => [styles.action, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}>
                    <Text style={[styles.actionText, a.danger && { color: '#FF6B6B' }]}>{a.label}</Text>
                  </Pressable>
                ))}
                <Pressable onPress={close} style={[styles.action, styles.cancel]} accessibilityRole="button">
                  <Text style={[styles.actionText, { color: color.textSoft }]}>Annuler</Text>
                </Pressable>
              </View>
            ) : null}
          </Glass>
        </View>
      </Modal>
    </SheetCtx.Provider>
  );
}

export const useSheet = () => useContext(SheetCtx);

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 12 },
  sheet: { width: '100%', maxWidth: 520, borderRadius: radius.lg, paddingVertical: 8 },
  title: { fontFamily: font.display, fontSize: 17, color: color.text, textAlign: 'center', paddingTop: 12, paddingHorizontal: 16 },
  sub: { fontFamily: font.body, fontSize: 13, color: color.textMute, textAlign: 'center', paddingHorizontal: 20, marginTop: 4 },
  action: { minHeight: 52, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, marginTop: 4 },
  actionText: { fontFamily: font.bodySemi, fontSize: 16, color: color.text },
  cancel: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', marginTop: 8 },
});
