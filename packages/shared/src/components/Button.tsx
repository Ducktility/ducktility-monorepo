import type { ReactNode } from 'react';
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

type ButtonVariant = 'primary' | 'secondary';

type SharedButtonProps = Omit<PressableProps, 'style'> & {
  children: ReactNode;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

const baseStyle: ViewStyle = {
  minHeight: 48,
  paddingHorizontal: 16,
  borderRadius: 14,
  alignItems: 'center',
  justifyContent: 'center',
};

const variantStyles: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: '#3377ff' },
  secondary: { backgroundColor: '#f2f4f6' },
};

const textStyles: Record<ButtonVariant, TextStyle> = {
  primary: { color: '#ffffff', fontWeight: '700' },
  secondary: { color: '#454c53', fontWeight: '700' },
};

export function Button({ children, variant = 'primary', style, ...props }: SharedButtonProps) {
  return (
    <Pressable style={[baseStyle, variantStyles[variant], style]} {...props}>
      <Text style={textStyles[variant]}>{children}</Text>
    </Pressable>
  );
}
