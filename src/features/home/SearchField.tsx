import { Search, X } from 'lucide-react-native';
import { useEffect, useState, type RefObject } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { colors, fonts, radii, shadows } from '@/theme/tokens';

import { FocusRing } from './FocusRing';
import type { HomeLayout } from './use-responsive';

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  onClear: () => void;
  inputRef: RefObject<TextInputInstance | null>;
  layout: HomeLayout;
  overlap: number;
};

/**
 * Floating pill search over the paper edge. Live, accent-insensitive search is
 * driven by the parent; this component owns focus, hover and the desktop "/"
 * shortcut plus the keyboard-accessible clear button.
 */
export function SearchField({
  value,
  onChangeText,
  onClear,
  inputRef,
  layout,
  overlap,
}: SearchFieldProps) {
  const { searchHeight, showKeyHint, isCompact, isDesktop } = layout;
  const [focused, setFocused] = useState(false);
  const [clearHovered, setClearHovered] = useState(false);
  const [clearFocused, setClearFocused] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || target?.isContentEditable) return;
      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputRef]);

  /**
   * The page-wide `input:focus-visible` rule paints a rectangular outline
   * around the inner text field, cutting across the pill between the icon and
   * the clear button. The pill itself shows the gold focus ring, so the inner
   * field opts out of that global outline (scoped to this screen only).
   */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const styleId = 'sternenklang-home-search-focus';
    if (document.getElementById(styleId)) return undefined;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent =
      '[data-testid="search-input"]:focus, [data-testid="search-input"]:focus-visible { outline: none !important; }';
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, []);

  const hasValue = value.length > 0;
  const showHint = showKeyHint && !hasValue && !focused;

  return (
    <View
      style={[
        styles.field,
        shadows.floating,
        {
          borderRadius: radii.pill,
          height: searchHeight,
          marginTop: -overlap,
          paddingLeft: isCompact ? 14 : 17,
          paddingRight: hasValue || showHint ? 6 : isCompact ? 14 : 18,
        },
        focused && styles.fieldFocused,
      ]}
    >
      <View aria-hidden pointerEvents="none" style={styles.iconWrap}>
        <Search
          size={isCompact ? 18 : 19}
          color={focused ? colors.goldText : colors.inkSoft}
          strokeWidth={2.1}
        />
      </View>

      <TextInput
        ref={inputRef}
        testID="search-input"
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === 'Escape') {
            if (hasValue) onClear();
            else inputRef.current?.blur();
          }
        }}
        placeholder="Lied oder Zeile suchen …"
        placeholderTextColor={colors.inkSoft}
        accessibilityLabel="Weihnachtslieder durchsuchen"
        accessibilityHint="Nach Titel, Liedzeile oder Kategorie suchen"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        clearButtonMode="never"
        inputMode="search"
        returnKeyType="search"
        selectionColor={colors.goldText}
        style={[styles.input, { fontSize: isCompact ? 15.5 : isDesktop ? 16.5 : 16 }]}
      />

      {hasValue ? (
        <Pressable
          testID="search-clear"
          accessibilityRole="button"
          accessibilityLabel="Suche leeren"
          onPress={onClear}
          onHoverIn={() => setClearHovered(true)}
          onHoverOut={() => setClearHovered(false)}
          onFocus={() => setClearFocused(true)}
          onBlur={() => setClearFocused(false)}
          style={({ pressed }) => [
            styles.clearButton,
            (clearHovered || clearFocused || pressed) && styles.clearButtonActive,
            pressed && styles.clearButtonPressed,
          ]}
        >
          <X
            size={17}
            color={clearHovered || clearFocused ? colors.ink : colors.inkSoft}
            strokeWidth={2.2}
          />
          <FocusRing visible={clearFocused} />
        </Pressable>
      ) : showHint ? (
        <View
          pointerEvents="none"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.keyHint}
        >
          <Text style={styles.keyHintText}>/</Text>
        </View>
      ) : null}

      <FocusRing visible={focused} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderWidth: 1,
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
    zIndex: 4,
  },
  fieldFocused: {
    borderColor: colors.gold,
    elevation: 10,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.42,
    shadowRadius: 18,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: {
    alignSelf: 'stretch',
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.ui,
    letterSpacing: 0.1,
    minWidth: 0,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  clearButton: {
    alignItems: 'center',
    borderRadius: 999,
    height: 44,
    justifyContent: 'center',
    marginLeft: 2,
    position: 'relative',
    width: 44,
  },
  clearButtonActive: {
    backgroundColor: colors.paperWarm,
  },
  clearButtonPressed: {
    backgroundColor: colors.sand,
  },
  keyHint: {
    alignItems: 'center',
    backgroundColor: colors.paperWarm,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    height: 26,
    justifyContent: 'center',
    marginLeft: 4,
    marginRight: 10,
    width: 26,
  },
  keyHintText: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 12,
    lineHeight: 15,
  },
});
