import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceSimulation,
  computeEconomyMetrics,
  createInitialGameState,
  getAnimalLifeStage,
  sellAllProducts,
} from './engine';
import { AnimalId, ProductId } from '../types/game';

const T0 = 1_700_000_000_000;

test('1. Kısmi ambar taşmasında productCarry ve döngü ilerlemesi sıfır kayıpla korunur', () => {
  // 10 adet Sv.2 Manisa Tavuğu -> döngü başı 10.8 yumurta + 0.9 devreden carry = 11.7 (11 tam, 0.7 carry)
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedStock: 500,
    animals: { ...state.animals, [AnimalId.MANISA_CHICKEN]: 10 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.MANISA_CHICKEN]: Array.from({ length: 10 }, (_, i) => ({
        id: `m-${i}`,
        speciesId: AnimalId.MANISA_CHICKEN,
        level: 2,
        acquiredAt: T0 - 3_600_000,
      })),
    },
    productCarry: { ...state.productCarry, [AnimalId.MANISA_CHICKEN]: 0.9 },
    products: { ...state.products, [ProductId.EGG]: 119 }, // Ambar kapasitesi 120 -> 1 boş yer
    lastTickAt: T0,
  };

  const step1 = advanceSimulation(state, T0 + 3_600_000);
  assert.equal(step1.producedNow, 1);

  const s1 = step1.state;
  const preservedUnits =
    (s1.animalProgress[AnimalId.MANISA_CHICKEN] || 0) * 10.8 +
    (s1.productCarry[AnimalId.MANISA_CHICKEN] || 0);

  // Önceki 11.7 haktan 1 ürün teslim edildi -> tam olarak 10.7 korunmalı
  assert.ok(
    Math.abs(preservedUnits - 10.7) < 1e-6,
    `Beklenen korunan birim 10.7, gerçek: ${preservedUnits}`,
  );
  assert.equal(s1.productCarry[AnimalId.MANISA_CHICKEN] > 0.69, true);

  // Ambar boşaltılıp kalan döngü süresi tamamlandığında toplam üretim tam korunmalı
  const sold = sellAllProducts(s1, T0 + 3_600_000);
  assert.equal(sold.ok, true);

  const remainingCycleMs = Math.ceil((1 - s1.animalProgress[AnimalId.MANISA_CHICKEN]) * 3_600_000);
  const step2 = advanceSimulation(sold.state, T0 + 3_600_000 + remainingCycleMs);

  const earnedInStep2 = (remainingCycleMs / 3_600_000) * 10.8;
  const totalExpected = 0.9 + 10.8 + earnedInStep2;
  const totalActual =
    step1.producedNow +
    step2.producedNow +
    (step2.state.productCarry[AnimalId.MANISA_CHICKEN] || 0);

  assert.ok(
    Math.abs(totalActual - totalExpected) < 1e-4,
    `Toplam ürün korunumu bozuldu: beklenen ${totalExpected}, gerçek ${totalActual}`,
  );
});

test('1b. Ambar tamamen doluyken (0 boş yer) mevcut productCarry ve tamamlanmış ilerleme olduğu gibi korunur', () => {
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedStock: 500,
    animals: { ...state.animals, [AnimalId.MANISA_CHICKEN]: 10 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.MANISA_CHICKEN]: Array.from({ length: 10 }, (_, i) => ({
        id: `mf-${i}`,
        speciesId: AnimalId.MANISA_CHICKEN,
        level: 2,
        acquiredAt: T0 - 3_600_000,
      })),
    },
    animalProgress: { ...state.animalProgress, [AnimalId.MANISA_CHICKEN]: 1 },
    productCarry: { ...state.productCarry, [AnimalId.MANISA_CHICKEN]: 0.9 },
    products: { ...state.products, [ProductId.EGG]: 120 }, // Tam dolu
    lastTickAt: T0,
  };

  const blocked = advanceSimulation(state, T0 + 3_600_000);
  assert.equal(blocked.producedNow, 0);
  assert.equal(blocked.state.animalProgress[AnimalId.MANISA_CHICKEN], 1);
  assert.equal(blocked.state.productCarry[AnimalId.MANISA_CHICKEN], 0.9);

  const sold = sellAllProducts(blocked.state, T0 + 3_600_000);
  const resumed = advanceSimulation(sold.state, T0 + 3_600_001);
  assert.equal(resumed.producedNow, 11);
  assert.ok(Math.abs((resumed.state.productCarry[AnimalId.MANISA_CHICKEN] || 0) - 0.7) < 1e-6);
});

test('1c. Küçük sürü + yüksek carry (1x Sv.2 + 0.95 carry = 2.03) kısmi taşmada kayıp vermemeli', () => {
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedStock: 500,
    animals: { ...state.animals, [AnimalId.MANISA_CHICKEN]: 1 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.MANISA_CHICKEN]: [
        { id: 's1', speciesId: AnimalId.MANISA_CHICKEN, level: 2, acquiredAt: T0 - 3_600_000 },
      ],
    },
    productCarry: { ...state.productCarry, [AnimalId.MANISA_CHICKEN]: 0.95 },
    products: { ...state.products, [ProductId.EGG]: 119 }, // 1 boş yer
    lastTickAt: T0,
  };

  const step1 = advanceSimulation(state, T0 + 3_600_000);
  assert.equal(step1.producedNow, 1);

  const preserved =
    (step1.state.animalProgress[AnimalId.MANISA_CHICKEN] || 0) * 1.08 +
    (step1.state.productCarry[AnimalId.MANISA_CHICKEN] || 0);
  assert.ok(Math.abs(preserved - 1.03) < 1e-6);
});

test('2. 72 saat offline dönüşünde kıdemli yaş bonusu geçmiş 6 saate geriye dönük uygulanmaz', () => {
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedStock: 500,
    animals: { ...state.animals, [AnimalId.ANDALUSIAN_CHICKEN]: 2 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.ANDALUSIAN_CHICKEN]: [
        { id: 'a1', speciesId: AnimalId.ANDALUSIAN_CHICKEN, level: 1, acquiredAt: T0 },
        { id: 'a2', speciesId: AnimalId.ANDALUSIAN_CHICKEN, level: 1, acquiredAt: T0 },
      ],
    },
    lastTickAt: T0,
  };

  const after6h = advanceSimulation(state, T0 + 6 * 3_600_000);
  const after72h = advanceSimulation(state, T0 + 72 * 3_600_000);

  // İlk 6 saatlik üretim, dönüş anı 72 saat olsa bile 6 saatlik sonuçla birebir aynı olmalı
  assert.equal(after6h.producedNow, 36);
  assert.equal(after6h.state.qualityProducts[ProductId.EGG], 0);
  assert.equal(after72h.producedNow, 36);
  assert.equal(after72h.state.products[ProductId.EGG], 36);
  assert.equal(after72h.state.qualityProducts[ProductId.EGG], 0);

  // Ancak 72. saat itibarıyla hayvan gerçek yaş olarak Kıdemli olmalı ve SONRAKİ üretimde bonus almalı
  assert.equal(getAnimalLifeStage(T0, after72h.state.lastTickAt), 'senior');
  const next6hAsSenior = advanceSimulation(after72h.state, T0 + 78 * 3_600_000);
  assert.equal(next6hAsSenior.producedNow, 36);
  assert.equal(next6hAsSenior.state.qualityProducts[ProductId.EGG], 1);
});

test('2b. Çevrimdışı 6 saat içinde 24 saat olgunluk eşiğini geçen hayvan yalnızca eşik sonrası saatlerde bonus alır', () => {
  // t0 anında 20 saatlik 2 Endülüs tavuğu -> +10h sonra dönüldüğünde 6h simüle edilir (20h->26h).
  // İlk 3 saatte (21,22,23h) 0 kalite, son 3 saatte (24,25,26h) 18 * 0.05 = 0.90 kalite birikir (0 tam, 0.9 carry).
  // Eğer tüm 6 saate 26h uygulanmış olsaydı 36 * 0.05 = 1.80 -> 1 kaliteli yumurta üretilirdi.
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedStock: 500,
    animals: { ...state.animals, [AnimalId.ANDALUSIAN_CHICKEN]: 2 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.ANDALUSIAN_CHICKEN]: [
        { id: 'm1', speciesId: AnimalId.ANDALUSIAN_CHICKEN, level: 1, acquiredAt: T0 - 20 * 3_600_000 },
        { id: 'm2', speciesId: AnimalId.ANDALUSIAN_CHICKEN, level: 1, acquiredAt: T0 - 20 * 3_600_000 },
      ],
    },
    lastTickAt: T0,
  };

  const res = advanceSimulation(state, T0 + 10 * 3_600_000);
  assert.equal(res.producedNow, 36);
  assert.equal(res.state.qualityProducts[ProductId.EGG], 0);
  assert.ok(Math.abs((res.state.qualityCarry[AnimalId.ANDALUSIAN_CHICKEN] || 0) - 0.9) < 1e-6);
});

test('3. Normal yem bitip kaliteli yem varken mekanik kaliteli yemi korur ve metrikler seçili stoğu doğru bildirir', () => {
  let state = createInitialGameState(T0);
  state = {
    ...state,
    feedPreference: 'standard',
    feedStock: 0,
    premiumFeedStock: 50,
    animals: { ...state.animals, [AnimalId.MANISA_CHICKEN]: 2 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.MANISA_CHICKEN]: [
        { id: 'f1', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: T0 },
        { id: 'f2', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: T0 },
      ],
    },
    lastTickAt: T0,
  };

  const sim = advanceSimulation(state, T0 + 3_600_000);
  assert.equal(sim.producedNow, 0);
  assert.equal(sim.state.premiumFeedStock, 50);

  const metricsStandard = computeEconomyMetrics(sim.state);
  assert.equal(metricsStandard.pauseReason, 'no_feed');
  assert.equal(metricsStandard.isProducing, false);
  assert.equal(metricsStandard.activeFeedType, 'standard');
  assert.equal(metricsStandard.usableFeedStock, 0);
  assert.equal(metricsStandard.totalFeedStock, 50);
  assert.equal(metricsStandard.estimatedFeedSecondsLeft, 0);

  // Normal yem 10 birim, kaliteli yem 50 birimken normal tercih -> yalnızca normal yemin süresi (10 birim)
  const mixedStandardMetrics = computeEconomyMetrics({
    ...sim.state,
    feedStock: 10,
    premiumFeedStock: 50,
    feedPreference: 'standard',
  });
  assert.equal(mixedStandardMetrics.usableFeedStock, 10);
  assert.equal(mixedStandardMetrics.pauseReason, null);
  // 2 Manisa tavuğu saatte 2 yem tüketir -> 10 yem = 5 saat = 18000 sn
  assert.equal(mixedStandardMetrics.estimatedFeedSecondsLeft, 18_000);

  // Kaliteli tercih edildiğinde önce kaliteli sonra yedek normal kullanıldığı için usableFeedStock = 60
  const mixedPremiumMetrics = computeEconomyMetrics({
    ...sim.state,
    feedStock: 10,
    premiumFeedStock: 50,
    feedPreference: 'premium',
  });
  assert.equal(mixedPremiumMetrics.usableFeedStock, 60);
  assert.equal(mixedPremiumMetrics.estimatedFeedSecondsLeft, 108_000);
});

test('3b. Arayüz bileşenleri normal yem bitip kaliteli yem varken yanıltıcı toplam yem/süre göstermez', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { STORAGE_KEY } = await import('../economy/config');
  const { GameProvider } = await import('../context/GameContext');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { HousingView } = await import('../components/HousingView');
  const { FeedDepotView } = await import('../components/FeedDepotView');

  const now = Date.now();
  let state = createInitialGameState(now);
  state = {
    ...state,
    feedPreference: 'standard',
    feedStock: 0,
    premiumFeedStock: 50,
    animals: { ...state.animals, [AnimalId.MANISA_CHICKEN]: 2 },
    animalRoster: {
      ...state.animalRoster,
      [AnimalId.MANISA_CHICKEN]: [
        { id: 'ui-1', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: now },
        { id: 'ui-2', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: now },
      ],
    },
    lastTickAt: now,
  };

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(state) : null),
      setItem: () => {},
    },
  };

  const html = renderToStaticMarkup(
    React.createElement(
      GameProvider,
      null,
      React.createElement(FarmHomeView),
      React.createElement(HousingView),
      React.createElement(FeedDepotView),
    ),
  );

  // FarmHomeView kartı normal yem (0.0) göstermeli, 50.0'ı kullanılabilir yemmiş gibi sunmamalı
  assert.match(html, /Yem Ambarı · Normal/);
  assert.match(html, /0\.0.*\/ 150/);
  assert.match(html, /Normal tükendi \(50\.0 Kaliteli\)/);
  // HousingView banner'ı seçili yemi ve korunan kaliteli yemi açıkça belirtmeli
  assert.match(html, /Normal Yem tükendiği için üretim duraklatıldı \(Kaliteli Yem korunuyor\)\./);
  assert.match(html, /Normal Yem: 0\.0 birim \(Kaliteli Yem: 50\.0 birim korunuyor\)/);
  assert.doesNotMatch(html, /Kalan Yem: 50\.0 birim/);
  // FeedDepotView uyarı ve süre etiketini net göstermeli
  assert.match(html, /Normal Yem Süresi/);
});
