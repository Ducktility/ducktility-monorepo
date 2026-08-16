import type { ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { editorColors, editorRadii } from './editorTokens';

type EditorFieldProps = {
  label: string;
  children: ReactNode;
  style?: ViewStyle;
};

export function EditorField({ label, children, style }: EditorFieldProps) {
  return (
    <View
      style={[
        {
          minHeight: 30,
          borderRadius: editorRadii.sm,
          backgroundColor: editorColors.grey50,
          paddingHorizontal: 8,
          paddingVertical: 5,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        style,
      ]}
    >
      <Text style={{ color: editorColors.grey400, fontSize: 9.5, fontWeight: '800' }}>{label}</Text>
      {children}
    </View>
  );
}
