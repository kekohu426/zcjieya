/// <reference types="vite/client" />

declare global {
  interface Window {
    __AI_KEY__?: string;
    __ZHIPU_KEY__?: string;
  }
}

export {};
