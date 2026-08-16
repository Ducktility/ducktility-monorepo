import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { editorColors, editorRadii } from './editorTokens';

type EditorSegmentedOption<T extends string> = {
  label: string;
  value: T;
};

type EditorSegmentedControlProps<T extends string> = {
  value: T;
  options: Array<EditorSegmentedOption<T>>;
  onChange?: (value: T) => void;
  style?: ViewStyle;
};

export function EditorSegmentedControl<T extends string>({
  value,
  options,
  onChange,
  style,
}: EditorSegmentedControlProps<T>) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          borderRadius: editorRadii.sm,
          backgroundColor: editorColors.grey50,
          padding: 3,
          gap: 2,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange?.(option.value)}
            style={{
              flex: 1,
              alignItems: 'center',
              borderRadius: editorRadii.xs,
              paddingVertical: 5,
              backgroundColor: active ? editorColors.white : 'transparent',
            }}
          >
            <Text
              style={{
                color: active ? editorColors.fg : editorColors.grey400,
                fontSize: 11,
                fontWeight: '700',
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
