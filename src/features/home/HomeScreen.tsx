import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type TextInputInstance,
} from 'react-native';

import { useAppInsets } from '@/hooks/use-app-insets';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { pressFeedback, tapFeedback } from '@/lib/feedback';
import { FILTERS, filterSongs, getSongCountLabel, songs, type HomeFilter } from '@/lib/songs';
import { useDocumentTitle } from '@/lib/use-document-title';
import { useAppSettings } from '@/providers/app-settings';
import { colors, shadows } from '@/theme/tokens';

import { EmptyState, type EmptyKind } from './EmptyState';
import { FilterChips } from './FilterChips';
import { HomeFooter } from './HomeFooter';
import { HomeHero } from './HomeHero';
import { SearchField } from './SearchField';
import { SongbookHeader } from './SongbookHeader';
import { SongRow } from './SongRow';
import { createHomeLayout, useViewportWidth } from './use-responsive';

function getSectionTitle(filter: HomeFilter, searching: boolean): string {
  if (searching) return 'Suchergebnisse';
  if (filter === 'all') return 'Alle Lieder';
  if (filter === 'favorites') return 'Deine Favoriten';
  return FILTERS.find((item) => item.id === filter)?.label ?? 'Alle Lieder';
}

/**
 * The home screen: a winter-night hero over a warm paper songbook. All state
 * (query, active filter) is local; favourites come from persisted app settings
 * and combine with the query via `filterSongs`.
 */
export default function HomeScreen() {
  useDocumentTitle('Sternenklang – Weihnachtslieder zum Mitsingen');

  const router = useRouter();
  const insets = useAppInsets();
  const reducedMotion = useReducedMotion();
  const { favoriteIds, favoriteCount, isFavorite, toggleFavorite } = useAppSettings();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HomeFilter>('all');
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const searchInputRef = useRef<TextInputInstance>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const viewportWidth = useViewportWidth();
  const width = measuredWidth > 0 ? measuredWidth : viewportWidth;
  const layout = useMemo(() => createHomeLayout(width), [width]);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;
  const visibleSongs = useMemo(
    () => filterSongs(songs, { query: trimmedQuery, filter, favoriteIds }),
    [trimmedQuery, filter, favoriteIds],
  );

  const totalCount = songs.length;
  const hasResults = visibleSongs.length > 0;
  // An empty favourites collection stays the primary message even while a
  // query is typed: there is nothing to search until songs are saved.
  const favoritesEmpty = filter === 'favorites' && favoriteCount === 0;
  const emptyKind: EmptyKind = favoritesEmpty ? 'favorites' : 'no-results';

  const sectionTitle = favoritesEmpty ? 'Deine Favoriten' : getSectionTitle(filter, isSearching);
  const countLabel =
    filter === 'all' && !isSearching
      ? getSongCountLabel(totalCount)
      : `${visibleSongs.length} von ${totalCount} Liedern`;

  const handlePageLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setMeasuredWidth((current) => (Math.abs(current - nextWidth) > 1 ? nextWidth : current));
    }
  }, []);

  const handleChangeText = useCallback((next: string) => {
    setQuery(next);
  }, []);

  const handleClearSearch = useCallback(() => {
    setQuery('');
    tapFeedback();
    searchInputRef.current?.focus();
  }, []);

  /**
   * Returning from an empty state removes the focused button from the DOM.
   * On web the browser finishes its asynchronous focus fix-up a few frames
   * later, so the search field is focused once the transition has settled;
   * native focuses immediately.
   */
  const focusSearchWhenSettled = useCallback(() => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    if (Platform.OS === 'web') {
      focusTimerRef.current = setTimeout(() => {
        focusTimerRef.current = null;
        searchInputRef.current?.focus();
      }, 120);
    } else {
      searchInputRef.current?.focus();
    }
  }, []);

  useEffect(
    () => () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    },
    [],
  );

  const handleSelectFilter = useCallback((next: HomeFilter) => {
    tapFeedback();
    setFilter(next);
  }, []);

  const handleToggleFavorite = useCallback(
    (songId: string) => {
      tapFeedback();
      toggleFavorite(songId);
    },
    [toggleFavorite],
  );

  const handleOpenSong = useCallback(
    (songId: string) => {
      pressFeedback();
      router.push({ pathname: '/lied/[id]', params: { id: songId } });
    },
    [router],
  );

  const handleRandom = useCallback(() => {
    if (visibleSongs.length === 0) return;
    pressFeedback();
    const picked = visibleSongs[Math.floor(Math.random() * visibleSongs.length)];
    if (picked) {
      router.push({ pathname: '/lied/[id]', params: { id: picked.id } });
    }
  }, [router, visibleSongs]);

  const handleEmptyAction = useCallback(() => {
    tapFeedback();
    if (emptyKind === 'favorites') {
      setFilter('all');
      if (isSearching) setQuery('');
      focusSearchWhenSettled();
      return;
    }
    setQuery('');
    if (filter === 'favorites' && favoriteCount === 0) {
      setFilter('all');
    }
    focusSearchWhenSettled();
  }, [emptyKind, favoriteCount, filter, focusSearchWhenSettled, isSearching]);

  return (
    <ScrollView
      testID="home-scroll"
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
    >
      <View testID="home-screen" style={styles.page} onLayout={handlePageLayout}>
        <HomeHero layout={layout} topInset={insets.top} />

        <View
          style={[
            styles.sheet,
            shadows.floating,
            {
              borderBottomLeftRadius: layout.isDesktop ? layout.sheetRadius : 0,
              borderBottomRightRadius: layout.isDesktop ? layout.sheetRadius : 0,
              borderTopLeftRadius: layout.sheetRadius,
              borderTopRightRadius: layout.sheetRadius,
              marginTop: -layout.sheetOverlap,
              width: layout.sheetWidth,
            },
          ]}
        >
          <View style={{ paddingHorizontal: layout.gutter }}>
            <SearchField
              value={query}
              onChangeText={handleChangeText}
              onClear={handleClearSearch}
              inputRef={searchInputRef}
              layout={layout}
              overlap={layout.sheetOverlap}
            />
          </View>

          <View style={{ marginTop: layout.chipsTopGap }}>
            <FilterChips
              active={filter}
              favoriteCount={favoriteCount}
              onSelect={handleSelectFilter}
              layout={layout}
            />
          </View>

          <View style={{ paddingHorizontal: layout.gutter }}>
            <SongbookHeader
              title={sectionTitle}
              countLabel={countLabel}
              showRandom={hasResults}
              onRandom={handleRandom}
              layout={layout}
            />

            {hasResults ? (
              <View testID="song-list" style={[styles.list, { marginTop: layout.listTopGap }]}>
                {visibleSongs.map((song, index) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    query={trimmedQuery}
                    isFavorite={isFavorite(song.id)}
                    reducedMotion={reducedMotion}
                    showDivider={index < visibleSongs.length - 1}
                    layout={layout}
                    onOpen={handleOpenSong}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </View>
            ) : (
              <EmptyState kind={emptyKind} onAction={handleEmptyAction} layout={layout} />
            )}

            <HomeFooter
              layout={layout}
              bottomInset={insets.bottom}
              topGap={hasResults ? (layout.isDesktop ? 46 : 40) : 16}
            />
          </View>
        </View>

        {layout.isDesktop ? <View style={styles.desktopBuffer} /> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    backgroundColor: colors.night,
    flex: 1,
  },
  scrollContent: {
    backgroundColor: colors.night,
    flexGrow: 1,
  },
  page: {
    alignItems: 'center',
    backgroundColor: colors.night,
    flexGrow: 1,
    width: '100%',
  },
  sheet: {
    alignSelf: 'center',
    backgroundColor: colors.cream,
    position: 'relative',
    zIndex: 2,
  },
  list: {
    width: '100%',
  },
  desktopBuffer: {
    backgroundColor: colors.night,
    height: 56,
    width: '100%',
  },
});
