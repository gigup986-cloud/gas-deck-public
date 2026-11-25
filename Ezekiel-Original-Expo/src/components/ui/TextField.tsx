/**
 * Input recipe (04.1): label sits OUTSIDE the field (12 Bold), field is
 * 51 px high, radius 16, 1 px #EEE8F0 outline, 15 px horizontal padding,
 * 18 px leading icon with a 12 px gap, 14 Regular text.
 *
 * Focus and error styling are "pending design" in the handoff — focus uses
 * the selected-violet outline and errors use the coral illustration role.
 */
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { borders, fontFamily, radii, sizes, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type TextFieldProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label?: string;
  icon?: LucideIcon;
  /** Static prefix such as "+234". */
  prefix?: string;
  error?: string | null;
  /** Renders the show/hide toggle and forces secure entry while hidden. */
  password?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, icon, prefix, error, password = false, ref, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error ? colors.illustrationCoral : focused ? colors.borderSelected : colors.borderDefault;

  return (
    <View style={styles.group}>
      {label ? (
        <AppText variant="fieldLabel" nativeID={inputProps.nativeID ? `${inputProps.nativeID}-label` : undefined}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          { backgroundColor: colors.surfaceCard, borderColor, borderWidth: focused || error ? borders.selected : borders.hairline },
        ]}
      >
        {icon ? <Icon icon={icon} size={sizes.inputIcon} color="textSecondary" /> : null}
        {prefix ? (
          <AppText variant="body" color="textSecondary">
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          ref={ref}
          {...inputProps}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          secureTextEntry={password ? !revealed : inputProps.secureTextEntry}
          // Never let the OS keyboard learn or suggest secrets.
          autoCorrect={password ? false : inputProps.autoCorrect}
          autoCapitalize={password ? 'none' : inputProps.autoCapitalize}
          placeholderTextColor={colors.textSecondary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: colors.textPrimary }]}
          maxFontSizeMultiplier={1.6}
        />
        {password ? (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={12}
          >
            <Icon icon={revealed ? Eye : EyeOff} size={sizes.inputIcon} color="textSecondary" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="micro" color="illustrationCoral" accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 7 },
  field: {
    minHeight: sizes.inputHeight,
    borderRadius: radii.control,
    paddingHorizontal: spacing.inputHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.inputIconText,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    paddingVertical: 14,
    // Removes Android's default extra padding so text centres like the design.
    includeFontPadding: false,
  },
});
