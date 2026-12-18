import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import type { Song } from '@/data/songs';
import { useAppInsets } from '@/hooks/use-app-insets';
import { pressFeedback, successFeedback, warningFeedback } from '@/lib/feedback';
import { copySongText, shareSongText } from '@/lib/share';
import { songs } from '@/lib/songs';
import { useDocumentTitle } from '@/lib/use-document-title';
import { useAppSettings } from '@/providers/app-settings';
import { colors, fonts } from '@/theme/tokens';

import { ReadingToolbar } from './ReadingToolbar';
import { SongHero } from './SongHero';
import { SongLyrics } from './SongLyrics';
import { SongNavigation } from './SongNavigation';
import { SongToast, type ToastMessage, type ToastTone } from './SongToast';
import { SongTopBar } from './SongTopBar';
import {
  getTopBarHeight,
  SONG_PAGE_MAX_WIDTH,
  SONG_PAGE_PADDING,
  SONG_PAGE_PADDING_WIDE,
} from './song-layout';
import { useIsWideLayout } from './use-is-wide-layout';
import { useKeepAwakeAvailable } from './use-keep-awake-available';

type SongReaderProps = {
  song: Song;
};

const KEEP_AWAKE_TAG = 'song-reading';

/**
 * The complete reading experience for one song: fixed top bar, evergreen hero,
 * cream paper sheet with the reading toolbar, the full lyrics and the way on
 * to the neighbouring songs.
 */
export function SongReader({ song }: SongReaderProps) {
  // Keep the screen on while this component is mounted. The static tag makes
  // sure leaving the reader (or opening another song) releases it; the hook
  // swallows unsupported-browser and deactivation errors internally.
  useKeepAwake(KEEP_AWAKE_TAG, { suppressDeactivateWarnings: true });
  useDocumentTitle(`${song.title} – Sternenklang`);

  const router = useRouter();
  const insets = useAppInsets();
  const wide = useIsWideLayout();
  const keepAwakeAvailable = useKeepAwakeAvailable();
  const { isFavorite, toggleFavorite } = useAppSettings();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const toastCounter = useRef(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const favorite = isFavorite(song.id);
  const barHeight = getTopBarHeight(insets.top);
  const positionLabel = `LIED ${String(song.number).padStart(2, '0')} / ${String(
    songs.length,
  ).padStart(2, '0')}`;

  // Reset to the top whenever the route is reused for another song.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [song.id]);

  const showToast = useCallback((text: string, tone: ToastTone) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, text, tone });
  }, []);

  const handleDismissToast = useCallback((id: number) => {
    setToast((current) => (current && current.id === id ? null : current));
  }, []);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  const handleToggleFavorite = useCallback(() => {
    pressFeedback();
    toggleFavorite(song.id);
  }, [song.id, toggleFavorite]);

  const handleCopy = useCallback(async () => {
    const result = await copySongText(song);
    if (result === 'copied') {
      successFeedback();
      showToast('Text kopiert', 'success');
    } else {
      warningFeedback();
      showToast('Kopieren nicht möglich', 'warning');
    }
  }, [showToast, song]);

  const handleShare = useCallback(async () => {
    const result = await shareSongText(song);
    if (result === 'copied') {
      successFeedback();
      showToast('Text kopiert', 'success');
    } else if (result === 'failed') {
      warningFeedback();
      showToast('Teilen nicht möglich', 'warning');
    } else if (result === 'shared') {
      successFeedback();
    }
    // 'cancelled': the share sheet was dismissed on purpose – stay quiet.
  }, [showToast, song]);

  return (
    <View style={styles.screen} testID="song-screen">
      <ScrollView
        ref={scrollRef}
        testID="song-scroll"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
      >
        <View style={{ height: barHeight }} />

        <SongHero song={song} wide={wide} />

        <View
          style={[
            styles.sheet,
            wide ? styles.sheetWide : styles.sheetMobile,
            {
              paddingHorizontal: wide ? SONG_PAGE_PADDING_WIDE : SONG_PAGE_PADDING,
              paddingBottom: insets.bottom + 36,
            },
          ]}
        >
          <ReadingToolbar onCopy={handleCopy} onShare={handleShare} />
          <SongLyrics song={song} wide={wide} />
          <SongNavigation song={song} />

          {keepAwakeAvailable ? (
            <View style={styles.keepAwakeNote}>
              <FourPointStar size={8} color={colors.goldText} />
              <Text style={styles.keepAwakeText}>
                Der Bildschirm bleibt beim Lesen automatisch an.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <SongTopBar
        topInset={insets.top}
        label={positionLabel}
        labelAccessibility={`Lied ${song.number} von ${songs.length}`}
        onBack={handleBack}
        favorite={{ selected: favorite, onPress: handleToggleFavorite }}
      />

      <SongToast toast={toast} bottomInset={insets.bottom} onDismiss={handleDismissToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
    backgroundColor: colors.night,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  sheet: {
    width: '100%',
    maxWidth: SONG_PAGE_MAX_WIDTH,
    alignSelf: 'center',
    marginTop: -24,
    backgroundColor: colors.cream,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  sheetMobile: {
    flexGrow: 1,
    paddingTop: 24,
  },
  sheetWide: {
    flexGrow: 0,
    paddingTop: 28,
    marginBottom: 48,
    borderRadius: 32,
    shadowColor: '#081712',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.32,
    shadowRadius: 36,
    elevation: 10,
  },
  keepAwakeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
    marginTop: 26,
    paddingHorizontal: 10,
  },
  keepAwakeText: {
    flexShrink: 1,
    color: colors.inkSoft,
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    letterSpacing: 0.1,
    textAlign: 'center',
  },
});
