import { useEffect, useMemo, useState } from 'react';
import { ActivityPanel } from './components/ActivityPanel';
import { ChatBubble } from './components/ChatBubble';
import { Header } from './components/Header';
import { MessageInput } from './components/MessageInput';
import { sendMessage, ACTIVITY_STATE_LABELS, formatAuditInfo, formatResponseData } from './services/agentService';
import { useTheme } from './hooks/useTheme';
import type { ChatMessage } from './types';
import type { ChatResponse } from './services/agentService';

const initialMessages: ChatMessage[] = [
  {
    id: 'system-1',
    role: 'assistant',
    text: 'Agent online. Ask me anything about your secure transaction workflow.',
  },
];

// All possible activity states
const activityStates = [
  'thinking',
  'provider_selected',
  'risk_check',
  'payment_required',
  'payment_authorizing',
  'paid',
  'retrieving',
  'audited',
  'final',
];

function getActivityStepsFromResponse(response: ChatResponse): string[] {
  // Map backend response to activity steps
  const stateToIndex: Record<string, number> = {};
  activityStates.forEach((state, index) => {
    stateToIndex[state] = index;
  });
  
  const currentStateIndex = stateToIndex[response.activity_state] ?? activityStates.length - 1;
  
  // Return steps up to and including current state
  return activityStates.slice(0, currentStateIndex + 1)
    .map(state => ACTIVITY_STATE_LABELS[state] || state);
}

function App() {
  const { theme, toggleTheme } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [activityIndex, setActivityIndex] = useState<number>(-1);
  const [currentActivitySteps, setCurrentActivitySteps] = useState<string[]>([]);
  const [sessionId] = useState<string>(`S${Date.now()}`);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const activeSteps = useMemo(
    () => currentActivitySteps.map((step, index) => ({ label: step, active: index <= activityIndex })),
    [activityIndex, currentActivitySteps],
  );

  const formatResponseMessage = (response: ChatResponse): string => {
    let text = `🔍 **Intent Detected**: ${response.intent}\n`;
    text += `🏢 **Provider**: ${response.provider}\n`;
    text += `📋 **Request ID**: ${response.request_id}\n`;
    text += `📊 **Status**: ${response.status}\n`;
    
    if (Object.keys(response.parameters).length > 0) {
      text += `\n**Parameters**:\n${Object.entries(response.parameters)
        .map(([key, value]) => `  • ${key}: ${value}`)
        .join('\n')}`;
    }
    
    if (response.payment_required) {
      text += `\n\n💳 **Payment Required**:\n`;
      if (response.payment_required.amount) {
        text += `  • Amount: ${response.payment_required.amount} ${response.payment_required.currency || 'USDC'}\n`;
      }
      if (response.payment_required.reason) {
        text += `  • Reason: ${response.payment_required.reason}\n`;
      }
      if (response.message) {
        text += `\n⚠️ ${response.message}`;
      }
    }
    
    if (response.data && Object.keys(response.data).length > 0) {
      text += `\n\n📦 **Data**:\n${formatResponseData(response.data)}`;
    }
    
    if (response.audit) {
      text += formatAuditInfo(response.audit);
    }
    
    if (response.error) {
      text += `\n\n❌ **Error**: ${response.error}`;
    }
    
    return text.trim();
  };

  const onSend = async (messageText: string) => {
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: messageText,
    };

    setMessages((current) => [...current, userMessage]);
    setIsLoading(true);
    setActivityIndex(0);

    try {
      // Send message to backend API
      const response = await sendMessage(sessionId, messageText);

      // Update activity steps based on response
      const steps = getActivityStepsFromResponse(response);
      setCurrentActivitySteps(steps);

      // Animate through the activity steps
      for (let index = 0; index < steps.length; index += 1) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        setActivityIndex(index);
      }

      // Format and display the response
      const assistantText = formatResponseMessage(response);

      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: assistantText,
        },
      ]);

      setActivityIndex(steps.length - 1);
    } catch (error) {
      console.error('Error sending message:', error);
      setCurrentActivitySteps(['Understanding request...', 'Error occurred']);
      setActivityIndex(1);
      
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          text: '❌ Error communicating with backend. Please check if the API is running on http://localhost:4022',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <Header theme={theme} toggleTheme={toggleTheme} />

        <main className="mt-6 grid flex-1 gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-3xl border border-slate-200 bg-white/90 shadow-soft backdrop-blur-xl dark:border-slate-700 dark:bg-slate-950/90">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-700">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Agent chat</p>
                <h1 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">Secure transaction assistant</h1>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                Demo mode
              </div>
            </div>

            <div className="flex min-h-[420px] flex-col gap-4 px-6 py-5">
              <div className="flex-1 space-y-4 overflow-y-auto pr-2 pb-3">
                {messages.map((message) => (
                  <ChatBubble key={message.id} message={message} />
                ))}
                {isLoading && (
                  <div className="animate-pulse px-4 py-3 text-sm text-slate-500 dark:text-slate-400">Agent is composing a secure response…</div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 px-6 py-5 dark:border-slate-700">
              <MessageInput onSend={onSend} disabled={isLoading} />
            </div>
          </section>

          <aside className="space-y-6 rounded-3xl border border-slate-200 bg-slate-100/90 p-6 shadow-soft backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Agent activity</p>
              <h2 className="mt-3 text-xl font-semibold text-slate-900 dark:text-slate-100">Workflow progress</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">This panel shows the staged secure agent operations during the request.</p>
            </div>
            <ActivityPanel steps={activeSteps} currentIndex={activityIndex} />
          </aside>
        </main>
      </div>
    </div>
  );
}

export default App;
