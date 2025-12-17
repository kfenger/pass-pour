import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PlayerColors, Colors } from '@/constants/colors';

interface PlayerAvatarProps {
  name: string;
  colorIndex: number;
  size?: 'small' | 'medium' | 'large';
}

export function PlayerAvatar({ name, colorIndex, size = 'medium' }: PlayerAvatarProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const backgroundColor = PlayerColors[colorIndex % PlayerColors.length];
  
  const sizeStyles = {
    small: { width: 40, height: 40, fontSize: 16 },
    medium: { width: 56, height: 56, fontSize: 20 },
    large: { width: 72, height: 72, fontSize: 28 },
  };

  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor,
          width: sizeStyles[size].width,
          height: sizeStyles[size].height,
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize: sizeStyles[size].fontSize }]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.background,
  },
  initials: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
});
