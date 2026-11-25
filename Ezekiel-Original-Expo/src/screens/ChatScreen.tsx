/**
 * Chat with AI Agent — interactive chat with the Gas Deck support assistant.
 * Replies come from `sendAssistantMessage` (scripted until the backend phase).
 */
import { Bot, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/layout/PageHeader';
import { MAX_CONTENT_WIDTH } from '@/components/layout/Screen';
import { AppText, Icon, IconTile } from '@/components/ui';
import { ENV } from '@/config/env';
import {
  AGENT_GREETING,
  MAX_MESSAGE_LENGTH,
  QUICK_REPLIES,
  sendAssistantMessage,
  type ChatMessage,
} from '@/services/assistantService';
import { fontFamily, radii, spacing, useTheme } from '@/theme';

let nextId = 0;
const makeId = () => `m${Date.now().toString(36)}_${nextId++}`;

export function ChatScreen() {
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: makeId(), role: 'agent', text: AGENT_GREETING }]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [failed, setFailed] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text || typing) return;
    const history: ChatMessage[] = [...messages, { id: makeId(), role: 'user', text }];
    setMessages(history);
    setDraft('');
    setFailed(false);
    setTyping(true);
    try {
      const reply = await sendAssistantMessage(history);
      if (mounted.current) setMessages((m) => [...m, { id: makeId(), role: 'agent', text: reply }]);
    } catch {
      if (mounted.current) setFailed(true);
    } finally {
      if (mounted.current) setTyping(false);
    }
  };

  const showQuickReplies = messages.length === 1;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.surfaceApp }]}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.column, styles.header]}>
          <PageHeader title="Chat with AI Agent" />
          <View style={[styles.banner, { backgroundColor: colors.surfaceSelected }]}>
            <IconTile icon={Bot} tone="card" size={36} iconSize={20} />
            <View style={styles.flex}>
              <AppText variant="bodySmall" weight="extraBold">
                Gas Deck AI Agent
              </AppText>
              <AppText variant="micro" color="textSecondary">
                {ENV.useMocks
                  ? 'Demo assistant · scripted replies until live support is connected'
                  : 'Gas Deck Support Assistant · live help'}
              </AppText>
            </View>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={[styles.column, styles.list]}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <Bubble message={item} />}
          ListFooterComponent={
            <View style={styles.footer}>
              {typing ? (
                <AppText variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
                  AI Agent is typing…
                </AppText>
              ) : null}
              {failed ? (
                <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
                  Message not delivered. Check your connection and try again.
                </AppText>
              ) : null}
              {showQuickReplies ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  {QUICK_REPLIES.map((q) => (
                    <Pressable
                      key={q}
                      onPress={() => send(q)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ask: ${q}`}
                      style={({ pressed }) => [
                        styles.chip,
                        { backgroundColor: colors.surfaceCard, borderColor: colors.borderSelected },
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <AppText variant="caption" weight="bold" color="actionPrimaryText">
                        {q}
                      </AppText>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>
          }
        />

        <View style={[styles.inputBar, { backgroundColor: colors.navSurface, borderTopColor: colors.navBorder }]}>
          <View style={[styles.column, styles.inputRow]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type your message…"
              placeholderTextColor={colors.textSecondary}
              maxLength={MAX_MESSAGE_LENGTH}
              multiline
              accessibilityLabel="Message to AI agent"
              onSubmitEditing={() => send(draft)}
              submitBehavior="submit"
              returnKeyType="send"
              style={[
                styles.input,
                { color: colors.textPrimary, backgroundColor: colors.surfaceApp, borderColor: colors.borderDefault },
              ]}
              maxFontSizeMultiplier={1.6}
            />
            <Pressable
              onPress={() => send(draft)}
              disabled={!draft.trim() || typing}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              aria-disabled={!draft.trim() || typing}
              style={({ pressed }) => [
                styles.send,
                { backgroundColor: colors.actionPrimary, opacity: !draft.trim() || typing ? 0.5 : pressed ? 0.85 : 1 },
              ]}
            >
              <Icon icon={Send} size={19} color="onActionPrimary" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const { colors } = useTheme();
  const mine = message.role === 'user';
  return (
    <View
      style={[styles.bubbleRow, mine ? styles.mineRow : styles.theirRow]}
      accessible
      accessibilityLabel={`${mine ? 'You' : 'AI agent'}: ${message.text}`}
    >
      <View
        style={[
          styles.bubble,
          mine
            ? { backgroundColor: colors.actionPrimary, borderBottomRightRadius: 6 }
            : { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault, borderWidth: 1, borderBottomLeftRadius: 6 },
        ]}
      >
        <AppText variant="bodySmall" color={mine ? 'onActionPrimary' : 'textPrimary'} selectable>
          {message.text}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  header: { paddingHorizontal: spacing.gutter, paddingTop: 8, gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radii.reassurance },
  flex: { flex: 1 },
  list: { paddingHorizontal: spacing.gutter, paddingVertical: 16, gap: 10, flexGrow: 1 },
  footer: { gap: 10, marginTop: 4 },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: 1, borderRadius: radii.pill, paddingHorizontal: 14, paddingVertical: 8 },
  bubbleRow: { flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  inputBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: spacing.gutter },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: fontFamily.regular,
    fontSize: 14,
  },
  send: { width: 46, height: 46, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center' },
});
