import { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatTime, nowJHB } from '@/lib/time';

interface IdleScreenProps {
  onWake: () => void;
}

export function IdleScreen({ onWake }: IdleScreenProps) {
  const [time, setTime] = useState(formatTime());
  const [date, setDate] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = nowJHB();
      setTime(formatTime(now));
      setDate(
        now.toLocaleDateString('en-ZA', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Pressable
      onPress={onWake}
      className="flex-1 bg-zinc-950 items-center justify-center"
    >
      {/* Logo area */}
      <View className="mb-8 items-center">
        <Ionicons name="flame-outline" size={64} color="#14b8a6" />
        <Text className="text-teal text-2xl font-bold mt-2">
          SmashBurger Bar
        </Text>
      </View>

      {/* Large clock */}
      <Text className="text-zinc-100 text-8xl font-bold tracking-wider font-geist-mono">
        {time}
      </Text>
      <Text className="text-zinc-400 text-xl mt-2">{date}</Text>

      {/* Tap prompt */}
      <View className="mt-16 items-center">
        <View className="w-16 h-16 rounded-full border-2 border-teal items-center justify-center mb-3">
          <Ionicons name="finger-print-outline" size={32} color="#14b8a6" />
        </View>
        <Text className="text-zinc-500 text-lg">Tap to start</Text>
      </View>
    </Pressable>
  );
}
