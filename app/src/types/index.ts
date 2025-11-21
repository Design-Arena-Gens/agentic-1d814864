export type EnhancePayload = {
  command: string;
};

export type CommandResult = {
  enhancedPrompt: string;
  imagePrompt: string;
  videoPrompt: string;
  imageUrl: string;
  actionItems: string[];
  tone: string;
};
