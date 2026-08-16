import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { editorColors } from './editorTokens';

type EditorToggleProps = Omit<PressableProps, 'style'> & {
  value: boolean;
  style?: StyleProp<ViewStyle>;
};

export function EditorToggle({ value, style, ...props }: EditorToggleProps) {
  const containerStyle: ViewStyle = {
    width: 34,
    height: 20,
    borderRadius: 999,
    backgroundColor: value ? editorColors.brand : editorColors.grey200,
    justifyContent: 'center',
    paddingHorizontal: 2.5,
  };

  return (
    <Pressable style={[containerStyle, style]} {...props}>
      <View
        style={{
          width: 15,
          height: 15,
          borderRadius: 999,
          backgroundColor: editorColors.white,
          alignSelf: value ? 'flex-end' : 'flex-start',
        }}
      />
    </Pressable>
  );
}
