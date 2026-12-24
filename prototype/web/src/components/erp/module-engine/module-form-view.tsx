'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Ban, Lock, Plus, Save, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormField } from '@/components/erp/form-field';
import { FileUploadPreview, UploadedFilePreviewItem } from '@/components/erp/file-upload-preview';
import { EmptyState } from '@/components/erp/states';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { ModuleDefinition, ModuleLineRow } from './types';
import { useErpModuleStore } from './store';

export function ModuleFormView({
  definition,
  mode,
  recordId,
}: {
  definition: ModuleDefinition;
  mode: 'create' | 'edit';
  recordId?: string;
}) {
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const { getRecords, createRecord, updateDraftRecord } = useErpModuleStore();

  const perms = definition.getRolePermissions(persona.role);
  const records = getRecords(definition.slug, definition.initialRecords);
  const existing = mode === 'edit' ? records.find((r) => r.id === recordId) : undefined;

  const [title, setTitle] = React.useState(existing?.title ?? '');
  const [subtitle, setSubtitle] = React.useState(existing?.subtitle ?? '');
  const [date, setDate] = React.useState(existing?.date ?? '2026-12-24');
  const [category, setCategory] = React.useState(
    existing?.category ?? definition.categoryOptions[0]
  );
  const [ownerOrParty, setOwnerOrParty] = React.useState(existing?.ownerOrParty ?? '');
  const [amount, setAmount] = React.useState(String(existing?.amount ?? 25000));
  const [fieldValues, setFieldValues] = React.useState<Record<string, string | number | boolean>>(
    () => {
      if (existing) return { ...existing.fields };
      const init: Record<string, string | number | boolean> = {};
      for (const f of definition.formFields) {
        if (f.type === 'select' && f.options?.length) init[f.key] = f.options[0].value;
        else if (f.type === 'date') init[f.key] = '2026-12-24';
        else if (f.type === 'number') init[f.key] = 0;
        else init[f.key] = '';
      }
      return init;
    }
  );
  const [lines, setLines] = React.useState<ModuleLineRow[]>(
    existing?.lines ??
      (definition.hasLineItems
        ? [
            {
              id: 'ml-1',
              itemLabel: 'MSR Royal Garam Masala 100g',
              codeOrHsn: '09109100',
              qty: 100,
              rate: 68.5,
              taxOrPct: 5,
            },
          ]
        : [])
  );
  const [attachments] = React.useState<UploadedFilePreviewItem[]>(existing?.attachments ?? []);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  if (mode === 'edit' && !existing) {
    return (
      <EmptyState
        title={`${definition.singularName} Not Found`}
        description="The requested draft record does not exist in local prototype state."
        actionLabel={`Back to ${definition.name}`}
        onAction={() => router.push(definition.route)}
      />
    );
  }

  if (mode === 'create' && !perms.canCreate) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">
          403 Restricted — Cannot Create {definition.singularName}
        </h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Role <strong>{persona.title}</strong> is not permitted to create {definition.name} records.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href={definition.route}>Back to {definition.name}</Link>
        </Button>
      </Card>
    );
  }

  if (mode === 'edit' && existing) {
    if (!perms.canEditDraft) {
      return (
        <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
          <Ban className="mx-auto h-8 w-8 text-red-700" />
          <h1 className="text-lg font-bold">403 Restricted — Cannot Edit Draft</h1>
          <p className="text-xs text-muted-foreground">
            Role <strong>{persona.title}</strong> cannot edit drafts in {definition.name}.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link href={`${definition.route}/${existing.id}`}>View Read-Only Details</Link>
          </Button>
        </Card>
      );
    }
    if (existing.status !== 'draft') {
      return (
        <Card className="border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-3">
          <Lock className="mx-auto h-8 w-8 text-primary" />
          <h1 className="text-lg font-bold">
            Record Locked ({existing.status.toUpperCase()})
          </h1>
          <p className="mx-auto max-w-md text-xs text-muted-foreground">
            Only records in <strong>Draft</strong> status can be edited. {existing.code} is{' '}
            <strong>{existing.status}</strong> and protected against direct modification.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link href={`${definition.route}/${existing.id}`}>View Details</Link>
          </Button>
        </Card>
      );
    }
  }

  const computedLineTotal = lines.reduce((acc, l) => acc + l.qty * l.rate, 0);
  const effectiveAmount =
    definition.hasLineItems && lines.length > 0
      ? Math.round(computedLineTotal)
      : Number(amount) || 0;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = `${definition.singularName} title / summary is required.`;
    if (!ownerOrParty.trim()) next.ownerOrParty = 'Responsible party / owner is required.';
    if (!date) next.date = 'Record date is required.';
    for (const f of definition.formFields) {
      if (f.required && !String(fieldValues[f.key] ?? '').trim()) {
        next[f.key] = `${f.label} is required.`;
      }
    }
    if (definition.hasLineItems && lines.length === 0) {
      next.lines = 'Add at least one line item.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (targetStatus: 'draft' | 'submitted' | 'posted') => {
    if (!validate()) {
      notify('Validation Error', 'Please complete all required fields.', 'warning');
      return;
    }

    if (mode === 'edit' && existing) {
      updateDraftRecord(
        definition.slug,
        definition.initialRecords,
        existing.id,
        {
          title: title.trim(),
          subtitle: subtitle.trim() || category,
          date,
          category,
          ownerOrParty: ownerOrParty.trim(),
          amount: effectiveAmount,
          fields: fieldValues,
          lines: definition.hasLineItems ? lines : undefined,
          status: targetStatus,
        },
        persona.name,
        persona.title,
        targetStatus === 'draft' ? 'UPDATED_DRAFT' : 'SUBMITTED_FOR_APPROVAL',
        targetStatus === 'draft'
          ? `Updated draft ${existing.code}.`
          : `Submitted edited draft ${existing.code} for approval.`
      );
      notify(
        targetStatus === 'draft' ? 'Draft Updated (Demo)' : 'Submitted for Approval (Demo)',
        `${existing.code} saved.`,
        'success'
      );
      router.push(`${definition.route}/${existing.id}`);
      return;
    }

    const created = createRecord(
      definition.slug,
      definition.codePrefix,
      definition.initialRecords,
      {
        title: title.trim(),
        subtitle: subtitle.trim() || category,
        date,
        category,
        ownerOrParty: ownerOrParty.trim(),
        amount: effectiveAmount,
        status: targetStatus,
        fields: fieldValues,
        lines: definition.hasLineItems ? lines : undefined,
        attachments,
      },
      persona.name,
      persona.title
    );
    notify(
      targetStatus === 'draft'
        ? `Draft ${created.code} Created (Demo)`
        : `${created.code} Submitted (Demo)`,
      `${definition.singularName} stored in local prototype state.`,
      'success'
    );
    router.push(`${definition.route}/${created.id}`);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="-ml-2 h-7 text-xs">
            <Link
              href={
                mode === 'edit' && existing
                  ? `${definition.route}/${existing.id}`
                  : definition.route
              }
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          <Badge variant="outline">
            {mode === 'edit' ? `Editing Draft · ${existing?.code}` : `New ${definition.singularName}`}
          </Badge>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {mode === 'edit'
            ? `Edit ${definition.singularName} — ${existing?.code}`
            : `Create ${definition.singularName}`}
        </h1>
        <p className="text-sm text-muted-foreground">
          Acting as <strong>{persona.name}</strong> ({persona.title})
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Core {definition.singularName} Details</CardTitle>
          <CardDescription>
            Fields marked with * are validated before saving draft or submitting for approval.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField id="mod-title" label={`${definition.singularName} Title / Subject`} required error={errors.title}>
            <Input
              id="mod-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Enter ${definition.singularName.toLowerCase()} summary`}
            />
          </FormField>

          <FormField id="mod-party" label="Party / Owner / Department" required error={errors.ownerOrParty}>
            <Input
              id="mod-party"
              value={ownerOrParty}
              onChange={(e) => setOwnerOrParty(e.target.value)}
              placeholder="e.g. Kohinoor Super Stockist / Hyderabad Plant"
            />
          </FormField>

          <FormField id="mod-cat" label="Category" required>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="mod-cat">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {definition.categoryOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="mod-date" label={`Date (${formatDateIN(date)})`} required error={errors.date}>
            <Input id="mod-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>

          <FormField id="mod-sub" label="Reference / Short Subtitle">
            <Input
              id="mod-sub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Optional reference or territory"
            />
          </FormField>

          {!definition.hasLineItems && (
            <FormField id="mod-amt" label={definition.amountLabel}>
              <Input
                id="mod-amt"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </FormField>
          )}
        </CardContent>
      </Card>

      {/* Module-Specific Typed Fields */}
      <Card>
        <CardHeader>
          <CardTitle>{definition.singularName} Configuration & Compliance Fields</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {definition.formFields.map((f) => {
            const val = String(fieldValues[f.key] ?? '');
            return (
              <FormField
                key={f.key}
                id={`mf-${f.key}`}
                label={f.type === 'date' && val ? `${f.label} (${formatDateIN(val)})` : f.label}
                required={f.required}
                hint={f.hint}
                error={errors[f.key]}
                className={f.type === 'textarea' ? 'sm:col-span-2' : undefined}
              >
                {f.type === 'select' && f.options ? (
                  <Select
                    value={val}
                    onValueChange={(next) => setFieldValues((prev) => ({ ...prev, [f.key]: next }))}
                  >
                    <SelectTrigger id={`mf-${f.key}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {f.options.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : f.type === 'textarea' ? (
                  <Textarea
                    id={`mf-${f.key}`}
                    value={val}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                    }
                    rows={3}
                  />
                ) : (
                  <Input
                    id={`mf-${f.key}`}
                    type={f.type}
                    min={f.min}
                    max={f.max}
                    value={val}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                    }
                  />
                )}
              </FormField>
            );
          })}
        </CardContent>
      </Card>

      {/* Optional Dynamic Line Items */}
      {definition.hasLineItems && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{definition.lineSectionTitle ?? 'Line Items'}</CardTitle>
              <CardDescription>Computed total: {formatINR(effectiveAmount)}</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    id: `ml-${Date.now()}`,
                    itemLabel: 'MSR Kashmiri Mirch 500g',
                    codeOrHsn: '09042211',
                    qty: 50,
                    rate: 282,
                    taxOrPct: 5,
                  },
                ])
              }
            >
              <Plus className="h-4 w-4" />
              Add Line
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {errors.lines && (
              <p className="text-xs font-medium text-destructive">{errors.lines}</p>
            )}
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-[11px] uppercase text-muted-foreground">
                    <th className="p-2.5">Item / Account / Component</th>
                    <th className="p-2.5">Code / HSN</th>
                    <th className="p-2.5 w-24">Qty</th>
                    <th className="p-2.5 w-28">{definition.lineRateLabel ?? 'Rate (₹)'}</th>
                    <th className="p-2.5 w-24">{definition.lineTaxLabel ?? 'Tax %'}</th>
                    <th className="p-2.5 text-right">Amount</th>
                    <th className="p-2.5 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lines.map((line) => (
                    <tr key={line.id}>
                      <td className="p-2">
                        <Input
                          value={line.itemLabel}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, itemLabel: e.target.value } : l
                              )
                            )
                          }
                          className="h-8 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          value={line.codeOrHsn}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, codeOrHsn: e.target.value } : l
                              )
                            )
                          }
                          className="h-8 font-mono text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, qty: Number(e.target.value) || 0 } : l
                              )
                            )
                          }
                          className="h-8 font-mono text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={line.rate}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, rate: Number(e.target.value) || 0 } : l
                              )
                            )
                          }
                          className="h-8 font-mono text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={line.taxOrPct}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id
                                  ? { ...l, taxOrPct: Number(e.target.value) || 0 }
                                  : l
                              )
                            )
                          }
                          className="h-8 font-mono text-xs"
                        />
                      </td>
                      <td className="p-2 text-right font-mono font-semibold">
                        {formatINR(line.qty * line.rate)}
                      </td>
                      <td className="p-2 text-right">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive"
                          disabled={lines.length <= 1}
                          onClick={() =>
                            setLines((prev) => prev.filter((l) => l.id !== line.id))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Attachments & Submit Bar */}
      <Card>
        <CardHeader>
          <CardTitle>Supporting Document Upload & Workflow Action</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FileUploadPreview
            label={`Attach Supporting Proof for ${definition.singularName}`}
            initialFiles={attachments}
          />
          <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(definition.route)}
            >
              Cancel
            </Button>
            <Button type="button" variant="secondary" onClick={() => handleSave('draft')}>
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
            {perms.canSubmit && (
              <Button type="button" onClick={() => handleSave('submitted')}>
                <Send className="h-4 w-4" />
                Submit for Approval
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
