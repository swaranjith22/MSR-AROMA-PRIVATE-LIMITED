'use client';

import * as React from 'react';
import {
  CheckCircle2,
  CloudOff,
  MapPin,
  RefreshCw,
  ShoppingCart,
  Smartphone,
  Truck,
  Wallet,
  Wifi,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatINR } from '@/lib/formatters';

interface OutboxItem {
  id: string;
  idempotencyKey: string;
  kind: 'Sales Order' | 'Collection' | 'Delivery POD';
  summary: string;
  amountLabel: string;
  synced: boolean;
}

export default function MobilePreviewPage() {
  const { notify } = usePrototypeToast();
  const [offlineMode, setOfflineMode] = React.useState(true);
  const [tab, setTab] = React.useState<'orders' | 'collect' | 'pod'>('orders');
  const [orderQty, setOrderQty] = React.useState('10');
  const [outbox, setOutbox] = React.useState<OutboxItem[]>([
    {
      id: 'mob-1',
      idempotencyKey: 'idem-8a1f-9921',
      kind: 'Collection',
      summary: 'Shree Mahavir Stores · Cash Proof Attached',
      amountLabel: '₹ 14,500.00',
      synced: false,
    },
    {
      id: 'mob-2',
      idempotencyKey: 'idem-4c02-7740',
      kind: 'Delivery POD',
      summary: 'DC-1284 · Signed Challan Photo',
      amountLabel: '840 Units',
      synced: false,
    },
  ]);

  const queueAction = (kind: OutboxItem['kind'], summary: string, amountLabel: string) => {
    const item: OutboxItem = {
      id: `mob-${Date.now()}`,
      idempotencyKey: `idem-${Math.random().toString(16).slice(2, 10)}`,
      kind,
      summary,
      amountLabel,
      synced: !offlineMode,
    };
    setOutbox((prev) => [item, ...prev]);
    notify(
      offlineMode ? 'Queued in Android Local Outbox' : 'Synced to NestJS API (Demo)',
      `${kind}: ${summary} (${item.idempotencyKey})`,
      offlineMode ? 'warning' : 'success'
    );
  };

  const syncAll = () => {
    if (offlineMode) {
      setOfflineMode(false);
    }
    setOutbox((prev) => prev.map((item) => ({ ...item, synced: true })));
    notify(
      'Offline Outbox Synced (Demo)',
      'All queued Android commands replayed with Idempotency-Key & validated server-side.',
      'success'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Module 18 · Flutter Android Application</Badge>
            <Badge variant="spice">Shared NestJS REST Backend & Offline Sync</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Android Companion Preview</h1>
          <p className="text-sm text-muted-foreground">
            Interactive mobile preview demonstrating field sales orders, collections, POD, and offline outbox synchronization.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border bg-white px-3.5 py-2 text-xs shadow-sm">
          <span className="flex items-center gap-1.5 font-medium">
            {offlineMode ? (
              <>
                <CloudOff className="h-4 w-4 text-spice-600" />
                Simulated Offline Mode
              </>
            ) : (
              <>
                <Wifi className="h-4 w-4 text-emerald-700" />
                Online · Connected to /api/v1
              </>
            )}
          </span>
          <Switch checked={offlineMode} onCheckedChange={setOfflineMode} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Android Phone Mockup */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[360px] rounded-[2.2rem] border-[8px] border-slate-900 bg-slate-50 shadow-2xl overflow-hidden">
            {/* Phone Status Bar */}
            <div className="flex items-center justify-between bg-forest-950 px-5 py-2.5 text-[11px] text-white">
              <span className="font-semibold">MSR Field · Flutter</span>
              <span className="flex items-center gap-1">
                {offlineMode ? (
                  <Badge variant="spice" className="text-[9px] px-1.5 py-0">
                    OFFLINE
                  </Badge>
                ) : (
                  <Badge variant="success" className="text-[9px] px-1.5 py-0">
                    ONLINE
                  </Badge>
                )}
              </span>
            </div>

            {/* App Header */}
            <div className="bg-primary px-4 py-3 text-white">
              <p className="text-[10px] uppercase tracking-wider text-forest-100">
                Ramesh Kumar · Hyderabad West
              </p>
              <p className="text-sm font-bold">Beat: Madhapur & Kukatpally</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-forest-100">
                <MapPin className="h-3 w-3 text-spice-500" />
                14 outlets scheduled · 24/12/2026
              </p>
            </div>

            {/* Mobile Module Switch */}
            <div className="grid grid-cols-3 border-b bg-white text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`flex flex-col items-center gap-1 py-2.5 ${
                  tab === 'orders' ? 'border-b-2 border-primary text-primary font-semibold' : 'text-muted-foreground'
                }`}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Order
              </button>
              <button
                type="button"
                onClick={() => setTab('collect')}
                className={`flex flex-col items-center gap-1 py-2.5 ${
                  tab === 'collect' ? 'border-b-2 border-primary text-primary font-semibold' : 'text-muted-foreground'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                Collect
              </button>
              <button
                type="button"
                onClick={() => setTab('pod')}
                className={`flex flex-col items-center gap-1 py-2.5 ${
                  tab === 'pod' ? 'border-b-2 border-primary text-primary font-semibold' : 'text-muted-foreground'
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                POD
              </button>
            </div>

            {/* Phone Body */}
            <div className="p-4 space-y-3 min-h-[280px]">
              {tab === 'orders' && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border bg-white p-3">
                    <p className="font-semibold">Balaji Super Market</p>
                    <p className="text-[11px] text-muted-foreground">
                      Credit Limit: {formatINR(100000)} · Bal: {formatINR(41200)}
                    </p>
                  </div>
                  <div className="rounded-xl border bg-white p-3 space-y-2">
                    <p className="font-semibold">MSR Royal Garam Masala 100g</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Cases (50u):</span>
                      <Input
                        type="number"
                        min={1}
                        value={orderQty}
                        onChange={(e) => setOrderQty(e.target.value)}
                        className="h-8 w-20 text-right font-mono"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Final GST & price computed server-side upon sync.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      queueAction(
                        'Sales Order',
                        `Balaji Super Market · ${orderQty} Cases Garam Masala`,
                        `${Number(orderQty || 1) * 50} Units`
                      )
                    }
                  >
                    {offlineMode ? 'Save to Offline Outbox' : 'Submit Order Now'}
                  </Button>
                </div>
              )}

              {tab === 'collect' && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border bg-white p-3 space-y-1">
                    <p className="font-semibold">Agarwal Distributors</p>
                    <p className="text-[11px] text-muted-foreground">
                      Receivable Due: {formatINR(182560)}
                    </p>
                    <p className="text-[10px] text-spice-700 font-medium">
                      Note: Submitted collections do not reduce balance until approved by Accounts.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="spice"
                    className="w-full"
                    onClick={() =>
                      queueAction(
                        'Collection',
                        'Agarwal Distributors · UPI Proof Captured',
                        '₹ 25,000.00'
                      )
                    }
                  >
                    Capture ₹25,000 UPI Collection
                  </Button>
                </div>
              )}

              {tab === 'pod' && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border bg-white p-3 space-y-1">
                    <p className="font-mono font-semibold">DC-1284 · Prakash Enterprises</p>
                    <p className="text-[11px] text-muted-foreground">
                      840 units · Warangal Route · Photo + OTP ready
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      queueAction(
                        'Delivery POD',
                        'DC-1284 · Receiver OTP + Photo Verified',
                        '840 Units'
                      )
                    }
                  >
                    Capture POD & Stamp
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Outbox Sync Queue & Architecture Notes */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary" />
                  Android Offline Outbox Queue
                </CardTitle>
                <CardDescription>
                  Every offline action carries a deterministic UUID <code className="font-mono">Idempotency-Key</code> to prevent duplicate invoices or payments.
                </CardDescription>
              </div>
              <Button size="sm" onClick={syncAll}>
                <RefreshCw className="h-3.5 w-3.5" />
                Reconnect & Sync All
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {outbox.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-slate-50/70 p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {item.kind}
                      </Badge>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {item.idempotencyKey}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold">{item.summary}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{item.amountLabel}</span>
                    {item.synced ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" /> Synced
                      </Badge>
                    ) : (
                      <Badge variant="spice">Queued</Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mobile Scope Pending Client Confirmation (Q24)</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>• Confirm exact mobile roles: Field Sales, Collection Exec, Warehouse/Delivery POD, and/or Super Stockist/Distributor self-ordering.</p>
              <p>• Confirm hardware requirements: barcode scanning, GPS beat check-in, and Bluetooth thermal receipt printing.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
