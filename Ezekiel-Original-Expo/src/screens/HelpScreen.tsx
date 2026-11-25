/**
 * Help — three support routes (shared by the customer Help tab and the
 * merchant Account › Help & support):
 *   1. Chat with AI Agent   → in-app chat (help/chat)
 *   2. Customer Care Line   → opens the phone dialler (tel:)
 *   3. Company Email        → opens the mail app (mailto:)
 *
 * Not in the original Figma; built from the existing card, icon-tile and
 * notice recipes.
 */
import { router, type Href } from 'expo-router';
import { Bot, Mail, Phone } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { HelpOption } from '@/components/help/HelpOption';
import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui';
import { SUPPORT } from '@/config/support';

export function HelpScreen({ chatHref, showHeader = false }: { chatHref: Href; showHeader?: boolean }) {
  const [notice, setNotice] = useState<string | null>(null);

  /** Opens a tel:/mailto: link, or explains why it couldn't (e.g. no mail app). */
  const openLink = async (url: string, fallback: string) => {
    setNotice(null);
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) throw new Error('unsupported');
      await Linking.openURL(url);
    } catch {
      setNotice(fallback);
    }
  };

  const subject = encodeURIComponent('Gas Deck support request');

  return (
    <Screen>
      {showHeader ? <PageHeader title="Help & support" /> : null}
      <View style={styles.intro}>
        <AppText variant="refillTitle" accessibilityRole="header">
          How can we help?
        </AppText>
        <AppText variant="caption" color="textSecondary">
          Choose how you’d like to reach Gas Deck support.
        </AppText>
      </View>

      <View style={styles.options}>
        <HelpOption
          featured
          icon={Bot}
          tone="lavender"
          title="Chat with AI Agent"
          detail="Instant answers about refills, delivery and payments"
          caption="Available 24/7"
          actionLabel="Chat"
          accessibilityHint="Opens the Gas Deck AI assistant chat"
          onPress={() => router.push(chatHref)}
        />
        <HelpOption
          icon={Phone}
          tone="success"
          title="Customer Care Line"
          detail={SUPPORT.phoneDisplay}
          caption={SUPPORT.hours}
          actionLabel="Call"
          accessibilityHint="Opens your phone app to call Gas Deck customer care"
          onPress={() => openLink(`tel:${SUPPORT.phoneDial}`, `Calling isn’t available on this device. Dial ${SUPPORT.phoneDisplay}.`)}
        />
        <HelpOption
          icon={Mail}
          tone="peach"
          title="Company Email"
          detail={SUPPORT.email}
          caption="We reply within 24 hours"
          actionLabel="Email"
          accessibilityHint="Opens your email app with a message to Gas Deck support"
          onPress={() => openLink(`mailto:${SUPPORT.email}?subject=${subject}`, `No email app found. Write to ${SUPPORT.email}.`)}
        />
      </View>

      {notice ? (
        <AppText variant="caption" color="textSecondary" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {notice}
        </AppText>
      ) : null}

      <AppText variant="micro" color="textSecondary">
        Smell gas? Turn off the cylinder valve, open windows, avoid switches or flames, and leave the area before calling for help.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 4, marginTop: 8 },
  options: { gap: 12 },
});
