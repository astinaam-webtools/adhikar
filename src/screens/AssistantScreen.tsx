import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Send,
  MessageCircle,
  AlertTriangle,
  Sparkles,
} from 'lucide-react-native';
import { Header } from '../components/Header';
import { LawDetailScreen } from './LawDetailScreen';
import { ModelSetupScreen } from './ModelSetupScreen';
import { askAssistant } from '../ai/askAssistant';
import { isSlmNativeAvailable, useAdhikarLLM, SlmHandle } from '../ai/slm';
import { AssistantReply } from '../ai/composeFallback';
import { Law } from '../types';
import {
  getModelSkip,
  getModelDownloaded,
  setModelDownloaded,
} from '../utils/storage';
import { colors } from '../theme/colors';

const SUGGESTIONS = [
  { label: 'গ্রেপ্তার', query: 'গ্রেপ্তার হলে কি করব' },
  { label: 'arrest', query: 'what to do if arrested' },
  { label: 'রিমান্ড', query: 'রিমান্ড কী এবং আমার অধিকার' },
  { label: 'ফোন তল্লাশি', query: 'পুলিশ কি আমার ফোন চেক করতে পারে' },
  { label: 'phone search', query: 'can police search my phone' },
  { label: 'ব্যাজ', query: 'অফিসারের ব্যাজ নম্বর চাইতে পারি কি' },
];

const DISCLAIMER =
  'এটি সাধারণ তথ্য; আনুষ্ঠানিক আইনি পরামর্শ নয়। জরুরি অবস্থায় এসওএস ব্যবহার করুন।';

type ChatRole = 'user' | 'assistant';

type ChatBubble = {
  id: string;
  role: ChatRole;
  text: string;
  citations?: Law[];
  usedFallback?: boolean;
  streaming?: boolean;
};

interface AssistantScreenProps {
  navigation?: any;
}

function AssistantChat({
  navigation,
  llm,
  useSlm,
}: {
  navigation?: any;
  llm: SlmHandle | null;
  useSlm: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [sending, setSending] = useState(false);
  const [detailLaw, setDetailLaw] = useState<Law | null>(null);
  const listRef = useRef<FlatList<ChatBubble>>(null);
  const streamTargetId = useRef<string | null>(null);

  // Stream tokens into the latest assistant bubble when available
  useEffect(() => {
    if (!llm || !streamTargetId.current || !llm.response) return;
    const id = streamTargetId.current;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, text: llm.response, streaming: llm.isGenerating } : m
      )
    );
  }, [llm?.response, llm?.isGenerating]);

  const scrollToEnd = () => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  const pushUserAndReply = useCallback(
    async (query: string) => {
      const trimmed = query.trim();
      if (!trimmed || sending) return;

      const userId = `u-${Date.now()}`;
      const assistantId = `a-${Date.now()}`;
      setInput('');
      setSending(true);
      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', text: trimmed },
        {
          id: assistantId,
          role: 'assistant',
          text: '',
          streaming: true,
        },
      ]);
      streamTargetId.current = assistantId;
      scrollToEnd();

      try {
        const generate =
          useSlm && llm?.isReady
            ? (msgs: Parameters<NonNullable<Parameters<typeof askAssistant>[1]>>[0]) =>
                llm.generate(msgs)
            : undefined;

        const reply: AssistantReply = await askAssistant(trimmed, generate);

        streamTargetId.current = null;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: reply.text,
                  citations: reply.citations,
                  usedFallback: reply.usedFallback,
                  streaming: false,
                }
              : m
          )
        );
      } catch (e) {
        console.error('[Assistant] ask failed:', e);
        streamTargetId.current = null;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: 'দুঃখিত, উত্তর তৈরি করতে সমস্যা হয়েছে। আইন ট্যাবে ধারা খুঁজে দেখুন।',
                  streaming: false,
                  usedFallback: true,
                }
              : m
          )
        );
      } finally {
        setSending(false);
        scrollToEnd();
      }
    },
    [sending, useSlm, llm]
  );

  const openSos = () => {
    if (navigation?.navigate) {
      navigation.navigate('EmergencySOS');
    }
  };

  const renderMessage = ({ item }: { item: ChatBubble }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.bubbleWrap, isUser ? styles.bubbleUserWrap : styles.bubbleAssistWrap]}>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssist]}>
          {item.streaming && !item.text ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>{item.text}</Text>
          )}
          {item.usedFallback && !isUser ? (
            <Text style={styles.fallbackTag}>টেমপ্লেট উত্তর</Text>
          ) : null}
        </View>
        {item.citations && item.citations.length > 0 ? (
          <View style={styles.citeRow}>
            {item.citations.map((law) => (
              <TouchableOpacity
                key={law.id}
                style={styles.citeChip}
                onPress={() => setDetailLaw(law)}
                activeOpacity={0.75}
              >
                <Text style={styles.citeChipText}>
                  {law.act_name} · {law.section}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <Header subtitle="অফলাইন আইনি সহায়ক — পরিস্থিতি জিজ্ঞাসা করুন" />

      <View style={styles.disclaimer}>
        <AlertTriangle size={14} color={colors.warning} />
        <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
      </View>

      <TouchableOpacity style={styles.sosLink} onPress={openSos} activeOpacity={0.8}>
        <AlertTriangle size={16} color={colors.danger} />
        <Text style={styles.sosLinkText}>এসওএস খুলুন</Text>
      </TouchableOpacity>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={[
          styles.listContent,
          messages.length === 0 && styles.listEmpty,
        ]}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <MessageCircle size={40} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>কী সাহায্য লাগবে?</Text>
            <Text style={styles.emptySub}>
              গ্রেপ্তার, রিমান্ড, তল্লাশি বা ব্যাজ সম্পর্কে জিজ্ঞাসা করুন — উত্তর স্থানীয় আইন থেকে।
            </Text>
          </View>
        }
        onContentSizeChange={scrollToEnd}
      />

      <View style={styles.chipsWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={SUGGESTIONS}
          keyExtractor={(item) => item.label}
          contentContainerStyle={styles.chipsContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.chip}
              onPress={() => pushUserAndReply(item.query)}
              disabled={sending}
              activeOpacity={0.75}
            >
              <Text style={styles.chipText}>{item.label}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={[styles.inputRow, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="প্রশ্ন লিখুন (বাংলা / English)…"
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={800}
          editable={!sending}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
          onPress={() => pushUserAndReply(input)}
          disabled={!input.trim() || sending}
          activeOpacity={0.8}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Send size={18} color={colors.white} />
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={!!detailLaw}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDetailLaw(null)}
      >
        {detailLaw ? (
          <LawDetailScreen law={detailLaw} onBack={() => setDetailLaw(null)} />
        ) : null}
      </Modal>
    </KeyboardAvoidingView>
  );
}

function AssistantWithSlm({
  navigation,
  showSetup,
  onSetupDone,
}: {
  navigation?: any;
  showSetup: boolean;
  onSetupDone: (mode: 'ready' | 'skip') => void;
}) {
  const llm = useAdhikarLLM();

  useEffect(() => {
    if (llm.isReady) {
      setModelDownloaded(true);
    }
  }, [llm.isReady]);

  if (showSetup && !llm.isReady) {
    return (
      <ModelSetupScreen
        llm={llm}
        onReady={() => onSetupDone('ready')}
        onSkip={() => onSetupDone('skip')}
      />
    );
  }

  return (
    <AssistantChat
      navigation={navigation}
      llm={llm}
      useSlm={llm.isReady}
    />
  );
}

export const AssistantScreen: React.FC<AssistantScreenProps> = ({ navigation }) => {
  const native = isSlmNativeAvailable();
  const [booting, setBooting] = useState(true);
  const [skipped, setSkipped] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [setupDismissed, setSetupDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [skip, dl] = await Promise.all([getModelSkip(), getModelDownloaded()]);
      if (!cancelled) {
        setSkipped(skip);
        setDownloaded(dl);
        setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSetupDone = (mode: 'ready' | 'skip') => {
    if (mode === 'skip') setSkipped(true);
    if (mode === 'ready') setDownloaded(true);
    setSetupDismissed(true);
  };

  if (booting) {
    return (
      <View style={styles.boot}>
        <Sparkles size={28} color={colors.primary} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }

  const needsSetup = native && !skipped && !downloaded && !setupDismissed;

  if (native && !skipped) {
    return (
      <AssistantWithSlm
        navigation={navigation}
        showSetup={needsSetup}
        onSetupDone={handleSetupDone}
      />
    );
  }

  return <AssistantChat navigation={navigation} llm={null} useSlm={false} />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.warningGlow,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  disclaimerText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  sosLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.dangerGlow,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  sosLinkText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySub: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  bubbleWrap: {
    marginBottom: 12,
    maxWidth: '92%',
  },
  bubbleUserWrap: {
    alignSelf: 'flex-end',
  },
  bubbleAssistWrap: {
    alignSelf: 'flex-start',
  },
  bubble: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: colors.primaryGlow,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  bubbleAssist: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  bubbleText: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 21,
  },
  bubbleTextUser: {
    fontWeight: '500',
  },
  fallbackTag: {
    marginTop: 6,
    fontSize: 11,
    color: colors.textMuted,
  },
  citeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  citeChip: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  citeChipText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  chipsWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    paddingVertical: 8,
  },
  chipsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
