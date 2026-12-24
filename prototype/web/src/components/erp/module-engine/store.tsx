'use client';

import * as React from 'react';
import { UploadedFilePreviewItem } from '@/components/erp/file-upload-preview';
import { ModuleRecord, ModuleSlug } from './types';

interface CreatePayload {
  title: string;
  subtitle: string;
  date: string;
  amount: number;
  amountDisplay?: string;
  category: string;
  ownerOrParty: string;
  status: ModuleRecord['status'];
  fields: Record<string, string | number | boolean>;
  lines?: ModuleRecord['lines'];
  attachments: UploadedFilePreviewItem[];
}

interface ErpModuleStoreValue {
  getRecords: (slug: ModuleSlug, fallback: ModuleRecord[]) => ModuleRecord[];
  createRecord: (
    slug: ModuleSlug,
    codePrefix: string,
    fallback: ModuleRecord[],
    payload: CreatePayload,
    actorName: string,
    actorRole: string
  ) => ModuleRecord;
  updateDraftRecord: (
    slug: ModuleSlug,
    fallback: ModuleRecord[],
    id: string,
    updates: Partial<ModuleRecord>,
    actorName: string,
    actorRole: string,
    actionLabel?: string,
    note?: string
  ) => void;
  decideRecord: (
    slug: ModuleSlug,
    fallback: ModuleRecord[],
    id: string,
    decision: 'approved' | 'rejected',
    remarks: string,
    actorName: string,
    actorRole: string
  ) => void;
  postRecord: (
    slug: ModuleSlug,
    fallback: ModuleRecord[],
    id: string,
    actorName: string,
    actorRole: string
  ) => void;
  reopenToDraft: (
    slug: ModuleSlug,
    fallback: ModuleRecord[],
    id: string,
    actorName: string,
    actorRole: string
  ) => void;
}

const ErpModuleStoreContext = React.createContext<ErpModuleStoreValue | null>(null);

export function ErpModuleStoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = React.useState<Partial<Record<ModuleSlug, ModuleRecord[]>>>({});

  const getRecords = React.useCallback(
    (slug: ModuleSlug, fallback: ModuleRecord[]) => store[slug] ?? fallback,
    [store]
  );

  const createRecord = React.useCallback(
    (
      slug: ModuleSlug,
      codePrefix: string,
      fallback: ModuleRecord[],
      payload: CreatePayload,
      actorName: string,
      actorRole: string
    ) => {
      const current = store[slug] ?? fallback;
      const code = `${codePrefix}-${101 + current.length}`;
      const newRec: ModuleRecord = {
        id: `${slug}-${Date.now()}`,
        code,
        title: payload.title,
        subtitle: payload.subtitle,
        date: payload.date,
        amount: payload.amount,
        amountDisplay: payload.amountDisplay,
        category: payload.category,
        ownerOrParty: payload.ownerOrParty,
        status: payload.status,
        fields: payload.fields,
        lines: payload.lines,
        attachments: payload.attachments,
        history: [
          {
            id: `h-${Date.now()}`,
            timestamp: '24/12/2026, Just Now',
            actor: actorName,
            role: actorRole,
            action:
              payload.status === 'draft'
                ? 'CREATED_DRAFT'
                : payload.status === 'submitted'
                ? 'SUBMITTED_FOR_APPROVAL'
                : 'POSTED_RECORD',
            note:
              payload.status === 'draft'
                ? 'Saved as editable draft record.'
                : 'Submitted into governed approval workflow.',
          },
        ],
      };
      setStore((prev) => ({ ...prev, [slug]: [newRec, ...current] }));
      return newRec;
    },
    [store]
  );

  const updateDraftRecord = React.useCallback(
    (
      slug: ModuleSlug,
      fallback: ModuleRecord[],
      id: string,
      updates: Partial<ModuleRecord>,
      actorName: string,
      actorRole: string,
      actionLabel = 'UPDATED_DRAFT',
      note = 'Edited draft record fields.'
    ) => {
      setStore((prev) => {
        const current = prev[slug] ?? fallback;
        return {
          ...prev,
          [slug]: current.map((rec) =>
            rec.id === id
              ? {
                  ...rec,
                  ...updates,
                  history: [
                    ...rec.history,
                    {
                      id: `h-${Date.now()}`,
                      timestamp: '24/12/2026, Just Now',
                      actor: actorName,
                      role: actorRole,
                      action: actionLabel,
                      note,
                    },
                  ],
                }
              : rec
          ),
        };
      });
    },
    []
  );

  const decideRecord = React.useCallback(
    (
      slug: ModuleSlug,
      fallback: ModuleRecord[],
      id: string,
      decision: 'approved' | 'rejected',
      remarks: string,
      actorName: string,
      actorRole: string
    ) => {
      setStore((prev) => {
        const current = prev[slug] ?? fallback;
        return {
          ...prev,
          [slug]: current.map((rec) =>
            rec.id === id
              ? {
                  ...rec,
                  status: decision,
                  rejectionReason: decision === 'rejected' ? remarks : undefined,
                  history: [
                    ...rec.history,
                    {
                      id: `h-${Date.now()}`,
                      timestamp: '24/12/2026, Just Now',
                      actor: actorName,
                      role: actorRole,
                      action: decision === 'approved' ? 'APPROVED' : 'SENT_BACK',
                      note: remarks,
                    },
                  ],
                }
              : rec
          ),
        };
      });
    },
    []
  );

  const postRecord = React.useCallback(
    (
      slug: ModuleSlug,
      fallback: ModuleRecord[],
      id: string,
      actorName: string,
      actorRole: string
    ) => {
      setStore((prev) => {
        const current = prev[slug] ?? fallback;
        return {
          ...prev,
          [slug]: current.map((rec) =>
            rec.id === id
              ? {
                  ...rec,
                  status: 'posted',
                  history: [
                    ...rec.history,
                    {
                      id: `h-${Date.now()}`,
                      timestamp: '24/12/2026, Just Now',
                      actor: actorName,
                      role: actorRole,
                      action: 'POSTED_AND_LOCKED',
                      note: 'Posted and locked against direct mutation.',
                    },
                  ],
                }
              : rec
          ),
        };
      });
    },
    []
  );

  const reopenToDraft = React.useCallback(
    (
      slug: ModuleSlug,
      fallback: ModuleRecord[],
      id: string,
      actorName: string,
      actorRole: string
    ) => {
      setStore((prev) => {
        const current = prev[slug] ?? fallback;
        return {
          ...prev,
          [slug]: current.map((rec) =>
            rec.id === id
              ? {
                  ...rec,
                  status: 'draft',
                  history: [
                    ...rec.history,
                    {
                      id: `h-${Date.now()}`,
                      timestamp: '24/12/2026, Just Now',
                      actor: actorName,
                      role: actorRole,
                      action: 'REOPENED_AS_DRAFT',
                      note: 'Returned record reopened as editable draft.',
                    },
                  ],
                }
              : rec
          ),
        };
      });
    },
    []
  );

  return (
    <ErpModuleStoreContext.Provider
      value={{
        getRecords,
        createRecord,
        updateDraftRecord,
        decideRecord,
        postRecord,
        reopenToDraft,
      }}
    >
      {children}
    </ErpModuleStoreContext.Provider>
  );
}

export function useErpModuleStore() {
  const ctx = React.useContext(ErpModuleStoreContext);
  if (!ctx) {
    throw new Error('useErpModuleStore must be used inside ErpModuleStoreProvider');
  }
  return ctx;
}
