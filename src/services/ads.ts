export type RewardedAdMode = 'capacitor_admob' | 'dev_mock' | 'unavailable';

export interface RewardedAdAvailability {
  supported: boolean;
  ready: boolean;
  mode: RewardedAdMode;
  isDevMock: boolean;
  reason: string | null;
}

export interface RewardedAdPlayContext {
  farmerLevel: number;
  expectedGold: number;
}

export type ShowRewardedAdResult =
  | {
      status: 'rewarded';
      callbackId: string;
    }
  | {
      status: 'dismissed';
      errorMessage?: string;
    }
  | {
      status: 'failed' | 'not_ready';
      errorMessage: string;
    };

export interface RewardedAdAdapter {
  readonly mode: RewardedAdMode;
  getAvailability(): RewardedAdAvailability;
  prepare?(): Promise<void>;
  showRewardedAd(context: RewardedAdPlayContext): Promise<ShowRewardedAdResult>;
}

interface CapacitorListenerHandle {
  remove?: () => Promise<void> | void;
}

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  prepareRewardVideoAd?: (options: { adId: string; isTesting?: boolean }) => Promise<unknown>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | void>;
  addListener?: (
    eventName: string,
    listenerFunc: (info?: unknown) => void,
  ) => Promise<CapacitorListenerHandle> | CapacitorListenerHandle;
}

interface CapacitorRuntimeGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    AdMob?: CapacitorAdMobPlugin;
  };
}

declare global {
  interface Window {
    Capacitor?: CapacitorRuntimeGlobal;
  }
}

function getEnvVar(name: string): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    const value = env?.[name];
    return typeof value === 'string' ? value.trim() : '';
  } catch {
    return '';
  }
}

export function isDevMockEnvironment(): boolean {
  try {
    const env = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    return env?.DEV === true && env?.PROD !== true;
  } catch {
    return false;
  }
}

function getConfiguredAndroidRewardedAdUnitId(): string {
  return (
    getEnvVar('VITE_ADMOB_REWARDED_AD_UNIT_ID_ANDROID') ||
    getEnvVar('VITE_ADMOB_REWARDED_AD_UNIT_ID')
  );
}

function getCapacitorAdMobPlugin(): {
  isNativeAndroid: boolean;
  plugin: CapacitorAdMobPlugin | null;
} {
  if (typeof window === 'undefined') {
    return { isNativeAndroid: false, plugin: null };
  }
  const cap = window.Capacitor;
  const isNative = Boolean(cap?.isNativePlatform?.());
  const plugin = cap?.Plugins?.AdMob ?? null;
  return {
    isNativeAndroid: isNative,
    plugin,
  };
}

function generateCallbackId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Android Capacitor + AdMob (@capacitor-community/admob) adaptörü.
 * - Yalnızca gerçek native ödül callback'i (onRewardedVideoAdReward) tetiklenirse ödül döner.
 * - Reklam yüklenemezse, hata verirse veya tamamlanmadan kapatılırsa kesinlikle ödül vermez.
 */
export class CapacitorAdMobRewardedAdapter implements RewardedAdAdapter {
  readonly mode = 'capacitor_admob' as const;
  private initialized = false;
  private readonly overrideAdUnitId?: string;

  constructor(options?: { adUnitId?: string }) {
    this.overrideAdUnitId = options?.adUnitId?.trim() || undefined;
  }

  private resolveAdUnitId(): string {
    return this.overrideAdUnitId || getConfiguredAndroidRewardedAdUnitId();
  }

  getAvailability(): RewardedAdAvailability {
    const { isNativeAndroid, plugin } = getCapacitorAdMobPlugin();
    const adUnitId = this.resolveAdUnitId();

    if (!isNativeAndroid || !plugin) {
      return {
        supported: false,
        ready: false,
        mode: 'capacitor_admob',
        isDevMock: false,
        reason: 'Native AdMob eklentisi algılanmadı.',
      };
    }

    if (!adUnitId) {
      return {
        supported: true,
        ready: false,
        mode: 'capacitor_admob',
        isDevMock: false,
        reason: 'Android AdMob ödüllü reklam birimi (VITE_ADMOB_REWARDED_AD_UNIT_ID_ANDROID) tanımlı değil.',
      };
    }

    if (typeof plugin.prepareRewardVideoAd !== 'function' || typeof plugin.showRewardVideoAd !== 'function') {
      return {
        supported: true,
        ready: false,
        mode: 'capacitor_admob',
        isDevMock: false,
        reason: 'AdMob eklentisi ödüllü video yöntemlerini sağlamıyor.',
      };
    }

    return {
      supported: true,
      ready: true,
      mode: 'capacitor_admob',
      isDevMock: false,
      reason: null,
    };
  }

  async prepare(): Promise<void> {
    const availability = this.getAvailability();
    if (!availability.ready) {
      return;
    }
    const { plugin } = getCapacitorAdMobPlugin();
    const adUnitId = this.resolveAdUnitId();
    if (!plugin || !adUnitId) {
      return;
    }
    if (!this.initialized && typeof plugin.initialize === 'function') {
      await plugin.initialize();
      this.initialized = true;
    }
    await plugin.prepareRewardVideoAd?.({ adId: adUnitId });
  }

  async showRewardedAd(): Promise<ShowRewardedAdResult> {
    const availability = this.getAvailability();
    if (!availability.ready) {
      return {
        status: 'not_ready',
        errorMessage: availability.reason || 'Reklam henüz hazır değil.',
      };
    }

    const { plugin } = getCapacitorAdMobPlugin();
    const adUnitId = this.resolveAdUnitId();
    if (!plugin || !adUnitId) {
      return {
        status: 'not_ready',
        errorMessage: 'AdMob eklentisi hazır değil.',
      };
    }

    const handles: CapacitorListenerHandle[] = [];
    let rewardEarned = false;
    let failureReason: string | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let graceTimerId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = async () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (graceTimerId !== null) {
        clearTimeout(graceTimerId);
        graceTimerId = null;
      }
      await Promise.all(
        handles.map(async (handle) => {
          try {
            await handle?.remove?.();
          } catch {
            // Ignore cleanup failure
          }
        }),
      );
    };

    try {
      if (!this.initialized && typeof plugin.initialize === 'function') {
        await plugin.initialize();
        this.initialized = true;
      }

      const addListener = plugin.addListener?.bind(plugin);
      let resolveDismissed!: () => void;
      const dismissedOrTimeout = new Promise<void>((resolve) => {
        resolveDismissed = resolve;
      });

      if (addListener) {
        const rewardEvents = ['onRewardedVideoAdReward', 'rewardedVideoAdReward'];
        for (const evt of rewardEvents) {
          const handle = await addListener(evt, () => {
            rewardEarned = true;
          });
          if (handle) handles.push(handle);
        }

        const dismissEvents = ['onRewardedVideoAdDismissed', 'rewardedVideoAdDismissed'];
        for (const evt of dismissEvents) {
          const handle = await addListener(evt, () => {
            resolveDismissed();
          });
          if (handle) handles.push(handle);
        }

        const failEvents = [
          'onRewardedVideoAdFailedToLoad',
          'onRewardedVideoAdFailedToShow',
          'rewardedVideoAdFailedToLoad',
          'rewardedVideoAdFailedToShow',
        ];
        for (const evt of failEvents) {
          const handle = await addListener(evt, () => {
            failureReason = 'Reklam yüklenemedi veya gösterilemedi.';
            resolveDismissed();
          });
          if (handle) handles.push(handle);
        }
      }

      await plugin.prepareRewardVideoAd!({ adId: adUnitId });

      const showPromise = plugin.showRewardVideoAd!();
      const timeoutPromise = new Promise<void>((resolve) => {
        timeoutId = setTimeout(resolve, 90_000);
      });

      const showResult = await showPromise;
      // Only treat inline showResult as reward if plugin resolved with a positive reward object
      if (
        showResult &&
        typeof showResult === 'object' &&
        typeof showResult.amount === 'number' &&
        showResult.amount > 0
      ) {
        rewardEarned = true;
      }

      if (!rewardEarned && !failureReason && addListener) {
        await Promise.race([
          dismissedOrTimeout,
          new Promise<void>((resolve) => {
            graceTimerId = setTimeout(resolve, 1500);
          }),
          timeoutPromise,
        ]);
      }

      if (failureReason) {
        return {
          status: 'failed',
          errorMessage: failureReason,
        };
      }

      if (!rewardEarned) {
        return {
          status: 'dismissed',
          errorMessage: 'Reklam tamamlanmadan kapatıldı.',
        };
      }

      return {
        status: 'rewarded',
        callbackId: generateCallbackId('admob'),
      };
    } catch {
      return {
        status: 'failed',
        errorMessage: 'Reklam yüklenemedi veya oynatılamadı.',
      };
    } finally {
      await cleanup();
    }
  }
}

/**
 * Üretim web ortamı: Gerçek reklam sağlayıcısı yoksa asla reklam izlenmiş gibi altın vermez.
 */
export class UnavailableWebAdAdapter implements RewardedAdAdapter {
  readonly mode = 'unavailable' as const;

  getAvailability(): RewardedAdAvailability {
    return {
      supported: false,
      ready: false,
      mode: 'unavailable',
      isDevMock: false,
      reason: 'Web sürümünde aktif ödüllü reklam sağlayıcısı yok. Android sürümünde AdMob ile çalışır.',
    };
  }

  async showRewardedAd(): Promise<ShowRewardedAdResult> {
    return {
      status: 'not_ready',
      errorMessage: 'Ödüllü reklam bu ortamda kullanılamıyor.',
    };
  }
}

/**
 * Yalnızca açıkça geliştirme / test ortamında kullanılabilen mock reklam adaptörü.
 */
export class DevMockRewardedAdAdapter implements RewardedAdAdapter {
  readonly mode = 'dev_mock' as const;
  private readonly outcome: 'rewarded' | 'dismissed' | 'failed';
  private readonly delayMs: number;

  constructor(options?: { outcome?: 'rewarded' | 'dismissed' | 'failed'; delayMs?: number }) {
    this.outcome = options?.outcome ?? 'rewarded';
    this.delayMs = options?.delayMs ?? 900;
  }

  getAvailability(): RewardedAdAvailability {
    return {
      supported: true,
      ready: true,
      mode: 'dev_mock',
      isDevMock: true,
      reason: null,
    };
  }

  async showRewardedAd(): Promise<ShowRewardedAdResult> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }

    if (this.outcome === 'dismissed') {
      return {
        status: 'dismissed',
        errorMessage: 'Test reklamı tamamlanmadan kapatıldı.',
      };
    }

    if (this.outcome === 'failed') {
      return {
        status: 'failed',
        errorMessage: 'Test reklamı yüklenemedi.',
      };
    }

    return {
      status: 'rewarded',
      callbackId: generateCallbackId('devmock'),
    };
  }
}

const capacitorAdapter = new CapacitorAdMobRewardedAdapter();
const unavailableWebAdapter = new UnavailableWebAdAdapter();
const devMockAdapter = new DevMockRewardedAdAdapter();

let customTestAdapter: RewardedAdAdapter | null = null;

export function setRewardedAdAdapter(adapter: RewardedAdAdapter | null): void {
  customTestAdapter = adapter;
}

export function resolveRewardedAdAdapter(): RewardedAdAdapter {
  if (customTestAdapter) {
    return customTestAdapter;
  }

  const capAvailability = capacitorAdapter.getAvailability();
  if (capAvailability.supported) {
    return capacitorAdapter;
  }

  if (isDevMockEnvironment()) {
    return devMockAdapter;
  }

  return unavailableWebAdapter;
}

export function getRewardedAdAvailability(): RewardedAdAvailability {
  return resolveRewardedAdAdapter().getAvailability();
}

export async function prepareRewardedAd(): Promise<void> {
  const adapter = resolveRewardedAdAdapter();
  if (adapter.prepare) {
    await adapter.prepare();
  }
}

export async function showRewardedAd(
  context: RewardedAdPlayContext,
): Promise<ShowRewardedAdResult> {
  const adapter = resolveRewardedAdAdapter();
  const availability = adapter.getAvailability();
  if (!availability.ready) {
    return {
      status: 'not_ready',
      errorMessage: availability.reason || 'Ödüllü reklam şu anda hazır değil.',
    };
  }
  return adapter.showRewardedAd(context);
}
