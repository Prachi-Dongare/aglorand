export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

export type ActivityStep = {
  label: string;
  active: boolean;
};
