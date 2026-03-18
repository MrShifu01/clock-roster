import { useState, useCallback } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';

const Haptics = Platform.OS !== 'web' ? require('expo-haptics') : null;

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

interface NumPadProps {
  title: string;
  subtitle?: string;
  onComplete: (pin: string) => void;
  onCancel: () => void;
  error?: string;
}

export function NumPad({ title, subtitle, onComplete, onCancel, error }: NumPadProps) {
  const [pin, setPin] = useState('');

  const handlePress = useCallback(
    async (digit: string) => {
      if (digit === '') return;
      await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (digit === '⌫') {
        setPin((p) => p.slice(0, -1));
        return;
      }

      const next = pin + digit;
      if (next.length > 4) return;

      setPin(next);

      if (next.length === 4) {
        onComplete(next);
        // Reset after a tick so user sees the 4th dot fill
        setTimeout(() => setPin(''), 300);
      }
    },
    [pin, onComplete]
  );

  return (
    <View className="flex-1 bg-zinc-950 items-center justify-center px-8">
      <Pressable onPress={onCancel} className="absolute top-12 left-6 px-4 py-2">
        <Text className="text-zinc-400 text-lg">← Back</Text>
      </Pressable>

      <Text className="text-zinc-100 text-2xl font-bold mb-1">{title}</Text>
      {subtitle && (
        <Text className="text-zinc-400 text-base mb-8">{subtitle}</Text>
      )}

      {/* PIN dots */}
      <View className="flex-row gap-5 mb-4">
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            className={`w-5 h-5 rounded-full border-2 ${
              i < pin.length ? 'bg-teal border-teal' : 'border-zinc-600'
            }`}
          />
        ))}
      </View>

      {error ? (
        <Text className="text-danger text-sm mb-6 text-center">{error}</Text>
      ) : (
        <View className="h-5 mb-6" />
      )}

      {/* Keypad — extra large touch targets for tablet */}
      <View className="w-full max-w-[360px]">
        {[0, 1, 2, 3].map((row) => (
          <View key={row} className="flex-row justify-center gap-6 mb-5">
            {DIGITS.slice(row * 3, row * 3 + 3).map((digit, idx) => (
              <Pressable
                key={idx}
                onPress={() => handlePress(digit)}
                disabled={digit === ''}
                className={`w-24 h-24 rounded-full items-center justify-center ${
                  digit === '' ? '' : 'bg-zinc-800 active:bg-zinc-700'
                }`}
              >
                <Text className="text-zinc-100 text-3xl font-semibold">
                  {digit}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
