/**
 * DesiCharts — an embeddable trading terminal.
 *
 * ```tsx
 * import { DesiChartsProvider, Terminal } from "desicharts";
 * import { createDemoAdapter } from "desicharts/demo";
 * import "desicharts/style.css";
 *
 * <DesiChartsProvider adapter={createDemoAdapter()}>
 *   <Terminal />
 * </DesiChartsProvider>;
 * ```
 *
 * Point it at your own backend by implementing `DesiChartsAdapter`, and compose
 * your own layout from the individual panels. Neither requires forking.
 */
export * from "./adapter/index.ts";
export * from "./terminal/index.ts";
export type { DesiChartsProviderProps } from "./adapter/provider.tsx";
export { onNotification, type Notification } from "./notifications.ts";
export type { Candle, Order, Position, Symbol, PlaceOrderInput } from "./services/schemas.ts";
