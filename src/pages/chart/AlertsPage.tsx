import { useState } from "react";
import type { DrawingLine } from "../trading/constants.ts";

interface AlertsPageProps {
  symbol: string;
  digits: number;
  drawings: DrawingLine[];
  onCreate: (price: number, message?: string) => void;
  onUpdate: (drawing: DrawingLine) => void;
}

export function AlertsPage({ symbol, digits, drawings, onCreate, onUpdate }: AlertsPageProps) {
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const alerts = drawings.filter(drawing => drawing.alertEnabled !== undefined);
  const step = 10 ** -digits;

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3" aria-label="Price alerts">
      <div>
        <h2 className="text-sm font-semibold">Price alerts</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {symbol} · Alerts are monitored while this chart is open.
        </p>
      </div>
      <form className="grid gap-2 rounded-lg border border-border bg-background p-2.5" onSubmit={event => {
        event.preventDefault();
        const level = Number(price);
        if (!Number.isFinite(level) || level < step) return;
        onCreate(level, message.trim() || undefined);
        setPrice("");
        setMessage("");
      }}>
        <label className="grid gap-1 text-xs font-medium">
          Crossing price
          <input className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm"
            type="number" step={step} min={step} value={price} required
            onChange={event => setPrice(event.target.value)} />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          Message (optional)
          <input className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm"
            value={message} maxLength={160} onChange={event => setMessage(event.target.value)} />
        </label>
        <button className="w-fit rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground" type="submit">
          Create price alert
        </button>
      </form>
      {alerts.length === 0 && <p className="text-xs text-muted-foreground">No alerts on this symbol.</p>}
      <ul className="grid gap-2">
        {alerts.map(drawing => (
          <li key={drawing.id} className="grid min-w-0 gap-1.5 rounded-lg border border-border p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <strong>{drawing.price != null ? drawing.price.toFixed(digits) : "Trend line"}</strong>
              <span className="text-muted-foreground">{drawing.alertEnabled ? "Active" : "Paused"}</span>
            </div>
            {drawing.alertMessage && <p className="break-words text-xs">{drawing.alertMessage}</p>}
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button className="rounded border border-border px-2 py-1 hover:bg-secondary" type="button"
                onClick={() => onUpdate({ ...drawing, alertEnabled: !drawing.alertEnabled })}>
                {drawing.alertEnabled ? "Pause alert" : "Resume alert"}
              </button>
              <button className="rounded border border-border px-2 py-1 hover:bg-secondary" type="button"
                onClick={() => onUpdate({ ...drawing, alertEnabled: undefined, alertMessage: undefined })}>
                Remove alert
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
