import { Pressable, Text, ActivityIndicator, Platform } from 'react-native';

const Haptics = Platform.OS !== 'web' ? require('expo-haptics') : null;

type Variant = 'green' | 'red' | 'yellow' | 'teal' | 'zinc';

const VARIANT_STYLES: Record<Variant, { bg: string; active: string; text: string }> = {
  green: { bg: 'bg-success', active: 'active:bg-success/80', text: 'text-white' },
  red: { bg: 'bg-danger', active: 'active:bg-danger/80', text: 'text-white' },
  yellow: { bg: 'bg-warning', active: 'active:bg-warning/80', text: 'text-white' },
  teal: { bg: 'bg-teal', active: 'active:bg-teal-dark', text: 'text-white' },
  zinc: { bg: 'bg-zinc-700', active: 'active:bg-zinc-600', text: 'text-zinc-100' },
};

interface ActionButtonProps {
  label: string;
  variant: Variant;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  large?: boolean;
}

export function ActionButton({
  label,
  variant,
  onPress,
  loading,
  disabled,
  large,
}: ActionButtonProps) {
  const style = VARIANT_STYLES[variant];

  return (
    <Pressable
      onPress={async () => {
        if (loading || disabled) return;
        await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        onPress();
      }}
      disabled={loading || disabled}
      className={`${style.bg} ${style.active} rounded-2xl items-center justify-center ${
        large ? 'h-24 px-12' : 'h-16 px-8'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color="white" size="large" />
      ) : (
        <Text className={`${style.text} ${large ? 'text-3xl' : 'text-xl'} font-bold`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
