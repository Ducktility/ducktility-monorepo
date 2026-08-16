import type { ReactNode } from 'react';
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { editorColors, editorRadii } from './editorTokens';

type EditorButtonVariant = 'primary' | 'ghost' | 'line';

type EditorButtonProps = Omit<PressableProps, 'style'> & {
  children: ReactNode;
  variant?: EditorButtonVariant;
  style?: StyleProp<ViewStyle>;
};

const baseStyle: ViewStyle = {
  minHeight: 34,
  paddingHorizontal: 13,
  borderRadius: editorRadii.md,
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'row',
  gap: 6,
};

const variantStyles: Record<EditorButtonVariant, ViewStyle> = {
  primary: { backgroundColor: editorColors.brand },
  ghost: { backgroundColor: editorColors.grey50 },
  line: {
    backgroundColor: editorColors.white,
    borderWidth: 1,
    borderColor: editorColors.grey100,
  },
};

const textStyles: Record<EditorButtonVariant, TextStyle> = {
  primary: { color: editorColors.white, fontWeight: '700', fontSize: 12 },
  ghost: { color: editorColors.grey600, fontWeight: '700', fontSize: 12 },
  line: { color: editorColors.grey600, fontWeight: '700', fontSize: 12 },
};

export function EditorButton({ children, variant = 'ghost', style, ...props }: EditorButtonProps) {
  return (
    <Pressable style={[baseStyle, variantStyles[variant], style]} {...props}>
      <Text style={textStyles[variant]}>{children}</Text>
    </Pressable>
  );
}
