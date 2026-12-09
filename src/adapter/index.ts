/**
 * Public entry point for embedding DesiCharts.
 *
 * Implement `DesiChartsAdapter`, hand it to `<DesiChartsProvider>`, and the
 * terminal runs against your backend — no fork, no patched files.
 */
export { DesiChartsProvider } from "./provider.tsx";
export {
  getAdapter,
  hasAdapter,
  onAdapterChange,
  setAdapter,
} from "./registry.ts";
export type {
  Account,
  CandleRequest,
  Candle,
  ClosedPosition,
  ConnectionState,
  MarketDataSource,
  MarketEvent,
  DesiChartsAdapter,
  Order,
  OrderModification,
  Page,
  PlaceOrderInput,
  Position,
  PositionModification,
  Quote,
  StorageDriver,
  Symbol,
  TradingEvent,
  TradingGateway,
  Unsubscribe,
} from "./types.ts";
