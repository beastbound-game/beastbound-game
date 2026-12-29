/**
 * Poki SDK integration adapter.
 * Organizes all lifecycle hooks cleanly so the game works standalone
 * and activates real Poki SDK calls automatically when hosted on Poki.
 */

interface PokiSDKGlobal {
  init: () => Promise<void>;
  gameLoadingFinished: () => void;
  gameplayStart: () => void;
  gameplayStop: () => void;
  happyTime: (intensity?: number) => void;
  commercialBreak: (cb?: () => void) => Promise<void>;
  rewardedBreak: (cb?: () => void) => Promise<boolean>;
  shareableURL?: (params: Record<string, string>) => Promise<string>;
}

declare global {
  interface Window {
    PokiSDK?: PokiSDKGlobal;
  }
}

class PokiAdapter {
  private initialized = false;
  private isPlaying = false;

  async init(): Promise<boolean> {
    if (this.initialized) return Boolean(window.PokiSDK);
    const sdk = typeof window !== 'undefined' ? window.PokiSDK : undefined;
    if (!sdk) {
      this.initialized = true;
      return false;
    }
    try {
      await sdk.init();
      this.initialized = true;
      return true;
    } catch {
      this.initialized = true;
      return false;
    }
  }

  gameLoadingFinished(): void {
    try {
      window.PokiSDK?.gameLoadingFinished();
    } catch {
      // ignore host SDK errors
    }
  }

  gameplayStart(): void {
    if (this.isPlaying) return;
    this.isPlaying = true;
    try {
      window.PokiSDK?.gameplayStart();
    } catch {
      // ignore host SDK errors
    }
  }

  gameplayStop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    try {
      window.PokiSDK?.gameplayStop();
    } catch {
      // ignore host SDK errors
    }
  }

  happyTime(intensity = 0.5): void {
    try {
      window.PokiSDK?.happyTime(Math.max(0, Math.min(1, intensity)));
    } catch {
      // ignore host SDK errors
    }
  }

  async commercialBreak(onStart?: () => void): Promise<void> {
    const sdk = typeof window !== 'undefined' ? window.PokiSDK : undefined;
    if (!sdk) return;
    try {
      await sdk.commercialBreak(onStart);
    } catch {
      // ignore host SDK errors
    }
  }

  async rewardedBreak(onStart?: () => void): Promise<boolean> {
    const sdk = typeof window !== 'undefined' ? window.PokiSDK : undefined;
    if (!sdk) return false;
    try {
      return await sdk.rewardedBreak(onStart);
    } catch {
      return false;
    }
  }
}

export const pokiSDK = new PokiAdapter();
