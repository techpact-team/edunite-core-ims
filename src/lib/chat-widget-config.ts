// EMIS chatbot widget configuration.
// Persisted from the chat_widget integration selection. All five values are required.
export const chatWidgetConfig = {
  chatWidgetId: "6b1692b120c8e21475e1d9bc",
  locationId: "o0yDH16zlcp15lTc9YBu",
  coreUrl: "https://widgets.leadconnectorhq.com/chat-widget-core/core.esm.js",
  marketplaceUrl: "https://services.leadconnectorhq.com",
  source: "ai-studio-native",
  chatType: "liveChat" as const,
};

// Cache the dynamic import of the headless chat core so it loads once.
let corePromise: Promise<any> | null = null;
export const loadChatCore = (url: string) => (corePromise ??= import(/* @vite-ignore */ url));
