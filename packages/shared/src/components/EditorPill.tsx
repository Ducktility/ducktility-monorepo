import type { ReactNode } from 'react';
import { Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { editorColors, editorRadii } from './editorTokens';

type EditorPillTone = 'brand' | 'neutral';

type EditorPillProps = {
  children: ReactNode;
  tone?: EditorPillTone;
  style?: ViewStyle;
  textStyle?: TextStyle;
};

const toneStyles: Record<EditorPillTone, { container: ViewStyle; text: TextStyle }> = {
  brand: {
    container: { backgroundColor: editorColors.brand50 },
    text: { color: editorColors.brand600 },
  },
  neutral: {
    container: { backgroundColor: editorColors.grey50 },
    text: { color: editorColors.grey600 },
  },
};

export function EditorPill({ children, tone = 'brand', style, textStyle }: EditorPillProps) {
  const toneStyle = toneStyles[tone];

  return (
    <View
      style={[
        {
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: editorRadii.pill,
          paddingHorizontal: 9,
          paddingVertical: 3,
        },
        toneStyle.container,
        style,
      ]}
    >
      <Text style={[{ fontSize: 11, fontWeight: '700' }, toneStyle.text, textStyle]}>{children}</Text>
    </View>
  );
}
