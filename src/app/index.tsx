import type { Metadata } from 'expo-router/server';

import HomeScreen from '@/features/home/HomeScreen';

export function generateMetadata(): Metadata {
  return {
    title: 'Sternenklang – Weihnachtslieder zum Mitsingen',
    description:
      'Sternenklang ist dein Weihnachtsliederbuch für stille Abende: 20 bekannte deutsche Weihnachtslieder mit allen Strophen – zum Mitsingen, Innehalten und Teilen, auch offline.',
  };
}

export default HomeScreen;
