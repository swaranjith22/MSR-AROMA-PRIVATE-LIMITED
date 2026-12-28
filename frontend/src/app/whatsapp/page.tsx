'use client';

import * as React from 'react';
import { Copy, ExternalLink, MessageSquare, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiInvoice, ApiOutstanding, ApiPayment, commerceApi } from '@/services/commerce-api';
import {
  ApiCommunicationLog,
  ApiCommunicationTemplate,
  CommunicationCategory,
  communicationsApi,
} from '@/services/communications-api';
import { ApiParty, partiesApi } from '@/services/parties-api';
import { settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

export default function WhatsAppPage() {
  const pushToast = useErpStore((s) => s.pushToast);
  const canEditTemplates = useErpStore((s) => s.currentUser?.permissions?.includes('communications:UPDATE') ?? false);

  const [dealers, setDealers] = React.useState<ApiParty[]>([]);
  const [outstandingList, setOutstandingList] = React.useState<ApiOutstanding[]>([]);
  const [invoices, setInvoices] = React.useState<ApiInvoice[]>([]);
  const [payments, setPayments] = React.useState<ApiPayment[]>([]);
  const [templates, setTemplates] = React.useState<ApiCommunicationTemplate[]>([]);
  const [logs, setLogs] = React.useState<ApiCommunicationLog[]>([]);
  const [companyName, setCompanyName] = React.useState('MSR AROMA PRIVATE LIMITED');

  const [dealerId, setDealerId] = React.useState('');
  const [category, setCategory] = React.useState<CommunicationCategory>('PAYMENT_REMINDER');
  const [templateId, setTemplateId] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [refId, setRefId] = React.useState('');
  const [lastWaUrl, setLastWaUrl] = React.useState('');

  const [tplName, setTplName] = React.useState('');
  const [tplBody, setTplBody] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dealerRows, outRows, invPage, payPage, tplRows, logRows, profile] = await Promise.all([
        partiesApi.list(),
        commerceApi.outstanding().catch(() => [] as ApiOutstanding[]),
        commerceApi.invoices(1, { limit: 100 }).catch(() => ({ data: [] as ApiInvoice[] })),
        commerceApi.payments(1, { limit: 100 }).catch(() => ({ data: [] as ApiPayment[] })),
        communicationsApi.templates(),
        communicationsApi.logs(),
        settingsApi.profile().catch(() => null),
      ]);
      setDealers(dealerRows);
      setOutstandingList(outRows);
      setInvoices(invPage.data);
      setPayments(payPage.data);
      setTemplates(tplRows);
      setLogs(logRows);
      if (profile?.companyName) setCompanyName(profile.companyName);
      if (!dealerId && dealerRows[0]) {
        setDealerId(dealerRows[0].id);
        setPhone(dealerRows[0].mobile ?? '');
      }
      if (!templateId && tplRows[0]) {
        setTemplateId(tplRows[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load WhatsApp preparation workspace.');
    } finally {
      setLoading(false);
    }
  }, [dealerId, templateId]);

  React.useEffect(() => { void load(); }, [load]);

  const selectedDealer = dealers.find((d) => d.id === dealerId);
  const dealerOutstanding = outstandingList.find((o) => o.id === dealerId)?.outstandingPaise ?? '0';
  const dealerInvoices = invoices.filter((i) => i.dealerId === dealerId);
  const dealerPayments = payments.filter((p) => p.dealerId === dealerId);

  const composeFromTemplate = React.useCallback((tpl: ApiCommunicationTemplate | undefined, dealer: ApiParty | undefined) => {
    if (!dealer || !tpl) return;
    const latestInv = dealerInvoices[0];
    const latestPay = dealerPayments[0];
    let refNumber = '';
    let refAmount = formatPaiseStringINR(dealerOutstanding);
    let refDate = new Date().toLocaleDateString('en-IN');
    if (tpl.category === 'INVOICE_SHARE' && latestInv) {
      refNumber = latestInv.invoiceNumber;
      refAmount = formatPaiseStringINR(latestInv.totalPaise);
      refDate = new Date(latestInv.createdAt).toLocaleDateString('en-IN');
      setRefId(latestInv.id);
    } else if (tpl.category === 'RECEIPT_SHARE' && latestPay) {
      refNumber = latestPay.receiptNumber;
      refAmount = formatPaiseStringINR(latestPay.amountPaise);
      refDate = new Date(latestPay.collectedAt).toLocaleDateString('en-IN');
      setRefId(latestPay.id);
    } else {
      setRefId('');
    }
    const text = tpl.body
      .replaceAll('{{dealerName}}', dealer.businessName)
      .replaceAll('{{companyName}}', companyName)
      .replaceAll('{{outstanding}}', formatPaiseStringINR(dealerOutstanding))
      .replaceAll('{{referenceNumber}}', refNumber || '—')
      .replaceAll('{{amount}}', refAmount)
      .replaceAll('{{date}}', refDate);
    setMessage(text);
    setCategory(tpl.category);
  }, [companyName, dealerInvoices, dealerOutstanding, dealerPayments]);

  React.useEffect(() => {
    if (message || !selectedDealer || !templateId) return;
    const tpl = templates.find((t) => t.id === templateId);
    if (tpl) composeFromTemplate(tpl, selectedDealer);
  }, [composeFromTemplate, message, selectedDealer, templateId, templates]);

  const onDealerChange = (id: string) => {
    setDealerId(id);
    const d = dealers.find((p) => p.id === id);
    if (d) {
      setPhone(d.mobile ?? '');
      const tpl = templates.find((t) => t.id === templateId) ?? templates[0];
      composeFromTemplate(tpl, d);
    }
  };

  const onTemplateChange = (id: string) => {
    setTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    composeFromTemplate(tpl, selectedDealer);
  };

  const prepareAndLog = async (launch: boolean) => {
    if (!selectedDealer || !phone.trim() || !message.trim()) {
      setError('Select an authorized dealer, valid phone number, and message text.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const saved = await communicationsApi.createLog({
        dealerId: selectedDealer.id,
        ...(templateId ? { templateId } : {}),
        category,
        recipientPhone: phone.trim(),
        message: message.trim(),
        ...(refId ? { referenceType: category, referenceId: refId } : {}),
        status: launch ? 'LAUNCHED_WHATSAPP' : 'PREPARED',
      });
      setLastWaUrl(saved.waMeUrl);
      pushToast(
        launch ? 'Click-to-chat launched' : 'Communication logged',
        launch
          ? 'Message prepared and logged. External delivery depends on user action in WhatsApp.'
          : 'Message draft logged to PostgreSQL communication history.',
        'success'
      );
      if (launch && saved.waMeUrl) {
        window.open(saved.waMeUrl, '_blank', 'noopener,noreferrer');
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log WhatsApp preparation.');
    } finally {
      setSaving(false);
    }
  };

  const saveNewTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplBody.trim()) return;
    setSaving(true);
    setError('');
    try {
      await communicationsApi.createTemplate({ name: tplName.trim(), category, body: tplBody.trim() });
      setTplName('');
      setTplBody('');
      pushToast('Template saved', 'Communication template stored in PostgreSQL.', 'success');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="outline">COMMUNICATION · USER-INITIATED WHATSAPP</Badge>
        <h1 className="mt-2 font-heading text-2xl font-bold">WhatsApp & Communication Preparation</h1>
        <p className="text-sm text-muted-foreground">
          Prepare messages from authorized PostgreSQL dealer balances, invoices, and receipts. Messages open click-to-chat for manual user confirmation — no automatic external delivery is claimed.
        </p>
      </div>

      {error && <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      {loading ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading dealer contacts & templates…</CardContent></Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MessageSquare className="h-4 w-4" />Compose & Log Message</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label>Authorized Dealer *</Label>
                  <Select value={dealerId} onValueChange={onDealerChange}>
                    <SelectTrigger><SelectValue placeholder="Choose dealer" /></SelectTrigger>
                    <SelectContent>
                      {dealers.map((d) => <SelectItem key={d.id} value={d.id}>{d.dealerCode} · {d.businessName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {selectedDealer && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Outstanding: <strong>{formatPaiseStringINR(dealerOutstanding)}</strong>
                    </p>
                  )}
                </div>
                <div>
                  <Label>Template</Label>
                  <Select value={templateId} onValueChange={onTemplateChange}>
                    <SelectTrigger><SelectValue placeholder="Choose template" /></SelectTrigger>
                    <SelectContent>
                      {templates.filter((t) => t.active).map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name} ({t.category.replaceAll('_', ' ')})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="wa-phone">Recipient Mobile Number *</Label>
                <Input id="wa-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98490 12345" />
              </div>

              <div>
                <Label htmlFor="wa-msg">Message Text *</Label>
                <textarea
                  id="wa-msg"
                  rows={5}
                  className="w-full rounded-md border bg-background p-3 text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button disabled={saving} onClick={() => void prepareAndLog(true)}>
                  <ExternalLink className="h-4 w-4" />Prepare & Open WhatsApp
                </Button>
                <Button variant="outline" disabled={saving} onClick={() => void prepareAndLog(false)}>
                  Save Prepared Log Only
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={async () => {
                    if (!message.trim()) return;
                    await navigator.clipboard.writeText(message.trim());
                    pushToast('Copied', 'Message text copied to clipboard.', 'info');
                  }}
                >
                  <Copy className="h-4 w-4" />Copy
                </Button>
              </div>
              {lastWaUrl && (
                <p className="text-xs text-muted-foreground break-all">
                  Click-to-chat URL prepared: <a href={lastWaUrl} target="_blank" rel="noreferrer" className="text-primary underline">Open link</a>
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader><CardTitle className="text-base">Manage Templates</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              {templates.map((t) => (
                <div key={t.id} className="rounded border p-2.5 space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{t.name}</span>
                    <Badge variant="outline">{t.category}</Badge>
                  </div>
                  <p className="text-muted-foreground">{t.body}</p>
                </div>
              ))}
              {canEditTemplates && (
                <form onSubmit={saveNewTemplate} className="space-y-2 border-t pt-3">
                  <p className="font-semibold flex items-center gap-1"><Plus className="h-3.5 w-3.5" />Add Custom Template</p>
                  <Input placeholder="Template name" required value={tplName} onChange={(e) => setTplName(e.target.value)} />
                  <textarea
                    rows={3}
                    className="w-full rounded-md border bg-background p-2 text-xs"
                    placeholder="Use {{dealerName}}, {{companyName}}, {{outstanding}}, {{referenceNumber}}, {{amount}}, {{date}}"
                    required
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                  />
                  <Button size="sm" type="submit" disabled={saving}>Save Template</Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Persistent Communication Log ({logs.length})</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[780px] text-xs">
            <thead className="bg-muted/40">
              <tr>{['Timestamp', 'Dealer', 'Phone', 'Category', 'Status', 'Message'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No communication logs recorded yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id} className="border-t">
                  <td className="px-3 py-2.5">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5">{l.dealer.businessName}</td>
                  <td className="px-3 py-2.5 font-mono">{l.recipientPhone}</td>
                  <td className="px-3 py-2.5"><Badge variant="outline">{l.category}</Badge></td>
                  <td className="px-3 py-2.5">{l.status}</td>
                  <td className="px-3 py-2.5 max-w-md truncate">{l.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
