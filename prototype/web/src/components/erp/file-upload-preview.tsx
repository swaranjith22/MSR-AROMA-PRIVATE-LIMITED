'use client';

import * as React from 'react';
import { Eye, FileText, Image as ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ModalDialog } from './dialogs';
import { usePrototypeToast } from './prototype-toast';

export interface UploadedFilePreviewItem {
  id: string;
  name: string;
  sizeLabel: string;
  kind: 'pdf' | 'image';
  uploadedAt: string;
  note: string;
}

export function FileUploadPreview({
  label = 'Supporting Proof / Attachment (Simulated Private S3 Upload)',
  initialFiles = [],
}: {
  label?: string;
  initialFiles?: UploadedFilePreviewItem[];
}) {
  const [files, setFiles] = React.useState<UploadedFilePreviewItem[]>(initialFiles);
  const [previewItem, setPreviewItem] = React.useState<UploadedFilePreviewItem | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const { notify } = usePrototypeToast();

  const handleSimulatedSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');
    const newItem: UploadedFilePreviewItem = {
      id: `att-${Date.now()}`,
      name: file.name,
      sizeLabel: `${Math.max(12, Math.round(file.size / 1024))} KB`,
      kind: isPdf ? 'pdf' : 'image',
      uploadedAt: '24/12/2026',
      note: 'Client-side preview only (production uses presigned private S3 upload)',
    };
    setFiles((prev) => [...prev, newItem]);
    notify('File staged in prototype', `${file.name} added to preview list (no server upload).`, 'success');
    e.target.value = '';
  };

  const addSampleFile = () => {
    const sample: UploadedFilePreviewItem = {
      id: `att-${Date.now()}`,
      name: 'UPI_Receipt_MSR_Sample.pdf',
      sizeLabel: '148 KB',
      kind: 'pdf',
      uploadedAt: '24/12/2026',
      note: 'Simulated sample attachment for client walkthrough',
    };
    setFiles((prev) => [...prev, sample]);
    notify('Sample proof attached', 'Simulated presigned S3 attachment added.', 'info');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <Badge variant="outline" className="text-[10px]">
          Presigned S3 Simulation
        </Badge>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-input bg-slate-50/70 px-4 py-4 text-center">
        <UploadCloud className="h-6 w-6 text-primary" />
        <p className="mt-1.5 text-xs font-medium text-foreground">
          Drop bill, cheque photo, POD, or GST ARN PDF here
        </p>
        <p className="text-[11px] text-muted-foreground">
          Prototype preview only — files stay in browser memory
        </p>
        <div className="mt-2.5 flex flex-wrap justify-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={handleSimulatedSelect}
          />
          <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
            Choose Local File
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={addSampleFile}>
            Attach Sample Proof
          </Button>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-1.5">
          {files.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-forest-50 text-primary">
                  {item.kind === 'pdf' ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.sizeLabel} · Uploaded {item.uploadedAt}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  aria-label={`Preview ${item.name}`}
                  onClick={() => setPreviewItem(item)}
                >
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => setFiles((prev) => prev.filter((f) => f.id !== item.id))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={previewItem !== null}
        onOpenChange={(open) => !open && setPreviewItem(null)}
        title={previewItem?.name ?? 'Attachment Preview'}
        description="Simulated short-lived signed URL viewer (Demonstration Only)"
      >
        {previewItem && (
          <div className="space-y-3 rounded-xl border bg-slate-50 p-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm text-primary">
              {previewItem.kind === 'pdf' ? (
                <FileText className="h-7 w-7" />
              ) : (
                <ImageIcon className="h-7 w-7" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{previewItem.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{previewItem.note}</p>
              <p className="mt-2 font-mono text-[11px] text-primary">
                Object Key: private/msr-aroma/2026-12/{previewItem.id} · Signed TTL: 300s
              </p>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
