'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEMO_ACCOUNTS } from '@/constants/roles';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR, fromPaise, toPaise } from '@/lib/money';
import {
  generateNextDealerCode,
  wouldCreateCircularHierarchy,
} from '@/services/dealer.service';
import { useErpStore } from '@/store/use-erp-store';
import { DealerDocumentRecord, DealerRecord } from '@/types/dealers';
import { cn } from '@/lib/utils';

const EMPLOYEE_ASSIGNEES = [
  { accountId: 'acc-emp-a', name: 'Ramesh Kumar', territory: 'Hyderabad West', manager: 'Ananya Nair' },
  { accountId: 'acc-emp-b', name: 'Priya K.', territory: 'Warangal & Karimnagar', manager: 'Ananya Nair' },
  { accountId: 'acc-rsm', name: 'Ananya Nair', territory: 'Hyderabad Central', manager: 'Siddharth Rao' },
  { accountId: 'acc-mgr-vikram', name: 'Vikram S.', territory: 'Coastal Andhra', manager: 'Ananya Nair' },
  { accountId: 'acc-mgr-karthik', name: 'Karthik Rao', territory: 'Karnataka South', manager: 'Siddharth Rao' },
];

const wizardSchema = z.object({
  dealerCode: z.string().trim().min(4, 'Dealer ID is required (e.g., MSR-D0033).'),
  businessName: z.string().trim().min(2, 'Business Name is required.'),
  tradeName: z.string().trim().min(2, 'Trade Name is required.'),
  contactPerson: z.string().trim().min(2, 'Contact Person is required.'),
  dealerType: z.enum(['Super Stockist', 'Distributor', 'Retailer', 'Direct Customer']),
  mobile: z.string().trim().min(10, 'Valid mobile number is required.'),
  alternateMobile: z.string().optional(),
  email: z.string().trim().email('Valid email address is required.'),
  registrationDate: z.string().min(1, 'Registration date is required.'),
  gstStatus: z.enum(['Registered', 'Unregistered', 'Composition']),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  status: z.enum(['Active', 'Inactive']),

  billingAddress: z.string().trim().min(4, 'Billing address is required.'),
  sameAsBilling: z.boolean(),
  shippingAddress: z.string().optional(),
  landmark: z.string().optional(),
  pincode: z.string().trim().min(5, 'Valid pincode is required.'),
  city: z.string().trim().min(2, 'City is required.'),
  district: z.string().trim().min(2, 'District is required.'),
  state: z.string().trim().min(2, 'State is required.'),
  country: z.string().trim().default('India'),
  territory: z.string().trim().min(2, 'Territory is required.'),

  parentSuperStockistId: z.string().optional(),
  parentDistributorId: z.string().optional(),
  assignedEmployeeAccountId: z.string().min(1, 'Assigned employee is required.'),
  assignedManagerName: z.string().min(1, 'Sales manager is required.'),
  pricingCategory: z.enum([
    'Tier-1 Super Stockist',
    'Tier-2 Wholesale Distributor',
    'Tier-3 Retail MRP-Linked',
    'Direct Factory Rate',
  ]),
  monthlySalesTargetRupees: z.coerce.number().min(0),

  openingBalanceRupees: z.coerce.number().min(0),
  openingBalanceSign: z.enum(['Debit', 'Credit']),
  openingBalanceDate: z.string().min(1, 'Opening balance date is required.'),
  creditLimitRupees: z.coerce.number().min(0),
  creditPeriodDays: z.coerce.number().int().min(0),
  paymentTerms: z.string().min(2, 'Payment terms are required.'),
  defaultPriceList: z.string().min(2, 'Price list is required.'),
  preferredPaymentMethod: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Cheque']),
  specialDiscountEligible: z.boolean(),
});

type WizardValues = z.infer<typeof wizardSchema>;

const STEPS = [
  'Business Info',
  'Address',
  'Distribution',
  'Financials',
  'Documents',
  'Review & Save',
] as const;

export function DealerFormWizardDialog({
  open,
  editingDealer,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  editingDealer: DealerRecord | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (dealer: DealerRecord) => void;
}) {
  const dealers = useErpStore((s) => s.dealers);
  const currentUser = useErpStore((s) => s.currentUser);
  const addDealer = useErpStore((s) => s.addDealer);
  const updateDealer = useErpStore((s) => s.updateDealer);
  const pushToast = useErpStore((s) => s.pushToast);

  const [step, setStep] = React.useState(0);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [docs, setDocs] = React.useState<DealerDocumentRecord[]>([]);
  const [newDocTitle, setNewDocTitle] = React.useState('GST Registration Certificate');
  const [newDocKind, setNewDocKind] =
    React.useState<DealerDocumentRecord['docKind']>('GST Certificate');

  const autoCode = React.useMemo(() => generateNextDealerCode(dealers), [dealers]);

  const form = useForm<WizardValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      dealerCode: autoCode,
      businessName: '',
      tradeName: '',
      contactPerson: '',
      dealerType: 'Distributor',
      mobile: '+91 ',
      alternateMobile: '',
      email: '',
      registrationDate: '2026-12-24',
      gstStatus: 'Registered',
      gstin: '',
      pan: '',
      status: 'Active',
      billingAddress: '',
      sameAsBilling: true,
      shippingAddress: '',
      landmark: '',
      pincode: '500016',
      city: 'Hyderabad',
      district: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      territory: 'Hyderabad West',
      parentSuperStockistId: 'dlr-ent-1',
      parentDistributorId: '',
      assignedEmployeeAccountId:
        currentUser?.role === 'SALES_EMPLOYEE' ? currentUser.id : DEMO_ACCOUNTS[2].id,
      assignedManagerName: 'Ananya Nair',
      pricingCategory: 'Tier-2 Wholesale Distributor',
      monthlySalesTargetRupees: 40000,
      openingBalanceRupees: 0,
      openingBalanceSign: 'Debit',
      openingBalanceDate: '2026-12-01',
      creditLimitRupees: 60000,
      creditPeriodDays: 21,
      paymentTerms: 'Net 21 Days',
      defaultPriceList: 'Telangana Wholesale PL-2026',
      preferredPaymentMethod: 'UPI',
      specialDiscountEligible: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    setStep(0);
    setStepError(null);

    if (editingDealer) {
      setDocs(editingDealer.documents);
      form.reset({
        dealerCode: editingDealer.dealerCode,
        businessName: editingDealer.businessName,
        tradeName: editingDealer.tradeName,
        contactPerson: editingDealer.contactPerson,
        dealerType: editingDealer.dealerType,
        mobile: editingDealer.mobile,
        alternateMobile: editingDealer.alternateMobile ?? '',
        email: editingDealer.email,
        registrationDate: editingDealer.registrationDate,
        gstStatus: editingDealer.gstStatus,
        gstin: editingDealer.gstin ?? '',
        pan: editingDealer.pan ?? '',
        status: editingDealer.status,
        billingAddress: editingDealer.billingAddress,
        sameAsBilling: editingDealer.sameAsBilling,
        shippingAddress: editingDealer.shippingAddress,
        landmark: editingDealer.landmark ?? '',
        pincode: editingDealer.pincode,
        city: editingDealer.city,
        district: editingDealer.district,
        state: editingDealer.state,
        country: editingDealer.country || 'India',
        territory: editingDealer.territory,
        parentSuperStockistId: editingDealer.parentSuperStockistId ?? '',
        parentDistributorId: editingDealer.parentDistributorId ?? '',
        assignedEmployeeAccountId: editingDealer.assignedEmployeeAccountId,
        assignedManagerName: editingDealer.assignedManagerName,
        pricingCategory: editingDealer.pricingCategory,
        monthlySalesTargetRupees: fromPaise(editingDealer.monthlySalesTargetPaise),
        openingBalanceRupees: fromPaise(Math.abs(editingDealer.openingBalancePaise)),
        openingBalanceSign: editingDealer.openingBalancePaise < 0 ? 'Credit' : 'Debit',
        openingBalanceDate: editingDealer.openingBalanceDate,
        creditLimitRupees: fromPaise(editingDealer.creditLimitPaise),
        creditPeriodDays: editingDealer.creditPeriodDays,
        paymentTerms: editingDealer.paymentTerms,
        defaultPriceList: editingDealer.defaultPriceList,
        preferredPaymentMethod: editingDealer.preferredPaymentMethod,
        specialDiscountEligible: editingDealer.specialDiscountEligible,
      });
    } else {
      setDocs([
        {
          id: `dd-demo-${Date.now()}`,
          title: 'GST Registration Certificate (Demo)',
          docKind: 'GST Certificate',
          fileName: `${autoCode.toLowerCase()}-gst-cert.pdf`,
          referenceNo: `DOC-${autoCode}`,
          uploadedAt: '24/12/2026',
          previewNote: 'Placeholder KYC document preview for client approval.',
        },
      ]);
      form.reset({
        dealerCode: autoCode,
        businessName: '',
        tradeName: '',
        contactPerson: '',
        dealerType: 'Distributor',
        mobile: '+91 ',
        alternateMobile: '',
        email: '',
        registrationDate: '2026-12-24',
        gstStatus: 'Registered',
        gstin: '',
        pan: '',
        status: 'Active',
        billingAddress: '',
        sameAsBilling: true,
        shippingAddress: '',
        landmark: '',
        pincode: '500016',
        city: 'Hyderabad',
        district: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        territory: 'Hyderabad West',
        parentSuperStockistId: 'dlr-ent-1',
        parentDistributorId: '',
        assignedEmployeeAccountId:
          currentUser?.role === 'SALES_EMPLOYEE' ? currentUser.id : DEMO_ACCOUNTS[2].id,
        assignedManagerName: 'Ananya Nair',
        pricingCategory: 'Tier-2 Wholesale Distributor',
        monthlySalesTargetRupees: 40000,
        openingBalanceRupees: 0,
        openingBalanceSign: 'Debit',
        openingBalanceDate: '2026-12-01',
        creditLimitRupees: 60000,
        creditPeriodDays: 21,
        paymentTerms: 'Net 21 Days',
        defaultPriceList: 'Telangana Wholesale PL-2026',
        preferredPaymentMethod: 'UPI',
        specialDiscountEligible: true,
      });
    }
  }, [autoCode, currentUser, editingDealer, form, open]);

  const watchDealerType = form.watch('dealerType');
  const watchGstStatus = form.watch('gstStatus');
  const watchSameAsBilling = form.watch('sameAsBilling');
  const allValues = form.watch();

  const superStockistOptions = dealers.filter(
    (d) => d.dealerType === 'Super Stockist' && d.id !== editingDealer?.id
  );
  const distributorOptions = dealers.filter(
    (d) => d.dealerType === 'Distributor' && d.id !== editingDealer?.id
  );

  const validateCurrentStep = async (): Promise<boolean> => {
    setStepError(null);
    if (step === 0) {
      const ok = await form.trigger([
        'dealerCode',
        'businessName',
        'tradeName',
        'contactPerson',
        'dealerType',
        'mobile',
        'email',
        'gstStatus',
      ]);
      if (!ok) return false;
      const code = form.getValues('dealerCode').trim().toLowerCase();
      if (
        !editingDealer &&
        dealers.some((d) => d.dealerCode.toLowerCase() === code)
      ) {
        setStepError(`Duplicate Dealer ID "${form.getValues('dealerCode')}" already exists.`);
        return false;
      }
      const gst = form.getValues('gstin')?.trim();
      if (form.getValues('gstStatus') === 'Registered') {
        if (!gst || gst.length < 15) {
          setStepError('Valid 15-character GSTIN is required for Registered dealers.');
          return false;
        }
        if (
          dealers.some(
            (d) =>
              d.id !== editingDealer?.id &&
              d.gstin &&
              d.gstin.toLowerCase() === gst.toLowerCase()
          )
        ) {
          setStepError(`Duplicate GSTIN "${gst}" belongs to another existing dealer.`);
          return false;
        }
      }
      return true;
    }

    if (step === 1) {
      const ok = await form.trigger(['billingAddress', 'pincode', 'city', 'district', 'state', 'territory']);
      if (!ok) return false;
      if (!form.getValues('sameAsBilling') && !form.getValues('shippingAddress')?.trim()) {
        setStepError('Enter Shipping Address or check "Same as billing address".');
        return false;
      }
      return true;
    }

    if (step === 2) {
      const proposedParent =
        form.getValues('parentDistributorId') || form.getValues('parentSuperStockistId');
      if (
        editingDealer &&
        wouldCreateCircularHierarchy(editingDealer.id, proposedParent, dealers)
      ) {
        setStepError('Circular distribution parent assignment is not allowed.');
        return false;
      }
      return true;
    }

    if (step === 3) {
      return await form.trigger([
        'openingBalanceRupees',
        'creditLimitRupees',
        'creditPeriodDays',
        'paymentTerms',
        'defaultPriceList',
      ]);
    }

    return true;
  };

  const handleNext = async () => {
    const valid = await validateCurrentStep();
    if (!valid) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleFinalSave = form.handleSubmit((vals) => {
    setStepError(null);
    const emp =
      EMPLOYEE_ASSIGNEES.find((e) => e.accountId === vals.assignedEmployeeAccountId) ??
      EMPLOYEE_ASSIGNEES[0];

    const rawOpening = toPaise(vals.openingBalanceRupees);
    const signedOpeningPaise =
      vals.openingBalanceSign === 'Credit' ? -Math.abs(rawOpening) : Math.abs(rawOpening);

    const payload = {
      dealerCode: vals.dealerCode.trim().toUpperCase(),
      businessName: vals.businessName.trim(),
      tradeName: vals.tradeName.trim(),
      contactPerson: vals.contactPerson.trim(),
      dealerType: vals.dealerType,
      mobile: vals.mobile.trim(),
      alternateMobile: vals.alternateMobile?.trim() || undefined,
      email: vals.email.trim(),
      registrationDate: vals.registrationDate,
      gstStatus: vals.gstStatus,
      gstin: vals.gstStatus === 'Unregistered' ? undefined : vals.gstin?.trim().toUpperCase(),
      pan: vals.pan?.trim().toUpperCase() || undefined,
      status: vals.status,
      billingAddress: vals.billingAddress.trim(),
      sameAsBilling: vals.sameAsBilling,
      shippingAddress: vals.sameAsBilling
        ? vals.billingAddress.trim()
        : (vals.shippingAddress?.trim() || vals.billingAddress.trim()),
      landmark: vals.landmark?.trim() || undefined,
      pincode: vals.pincode.trim(),
      city: vals.city.trim(),
      district: vals.district.trim(),
      state: vals.state.trim(),
      country: vals.country.trim() || 'India',
      territory: vals.territory.trim(),
      parentSuperStockistId:
        vals.dealerType === 'Distributor' || vals.dealerType === 'Retailer'
          ? vals.parentSuperStockistId || undefined
          : undefined,
      parentDistributorId:
        vals.dealerType === 'Retailer' ? vals.parentDistributorId || undefined : undefined,
      assignedEmployeeAccountId: emp.accountId,
      assignedEmployeeName: emp.name,
      assignedManagerName: vals.assignedManagerName,
      pricingCategory: vals.pricingCategory,
      monthlySalesTargetPaise: toPaise(vals.monthlySalesTargetRupees),
      openingBalancePaise: signedOpeningPaise,
      openingBalanceDate: vals.openingBalanceDate,
      creditLimitPaise: toPaise(vals.creditLimitRupees),
      creditPeriodDays: vals.creditPeriodDays,
      paymentTerms: vals.paymentTerms.trim(),
      defaultPriceList: vals.defaultPriceList.trim(),
      preferredPaymentMethod: vals.preferredPaymentMethod,
      specialDiscountEligible: vals.specialDiscountEligible,
      overdueDays: editingDealer?.overdueDays ?? 0,
      documents: docs,
    };

    if (editingDealer) {
      const res = updateDealer(editingDealer.id, payload);
      if (!res.ok) {
        setStepError(res.error);
        return;
      }
      pushToast('Dealer Updated', `${payload.businessName} (${payload.dealerCode}) updated.`, 'success');
      onOpenChange(false);
    } else {
      const res = addDealer(payload);
      if (!res.ok) {
        setStepError(res.error);
        return;
      }
      pushToast('Dealer Registered', `${res.dealer.businessName} (${res.dealer.dealerCode}) added.`, 'success');
      onSaved?.(res.dealer);
      onOpenChange(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>
              {editingDealer
                ? `Edit Dealer · ${editingDealer.dealerCode}`
                : 'Add New Dealer / Customer'}
            </DialogTitle>
            <Badge variant="gold">Step {step + 1} of {STEPS.length}</Badge>
          </div>
          <DialogDescription>
            {STEPS[step]} — Mock registration with unique ID, GSTIN & hierarchy validation.
          </DialogDescription>
        </DialogHeader>

        {/* Stepper Header */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 border-y py-2.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx < step && setStep(idx)}
              className={cn(
                'rounded px-2 py-1 text-left text-[10px] font-semibold transition-colors',
                idx === step
                  ? 'bg-primary text-primary-foreground'
                  : idx < step
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-secondary text-muted-foreground'
              )}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>

        {stepError && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/35 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{stepError}</span>
          </div>
        )}

        <form onSubmit={handleFinalSave} className="space-y-4 text-xs">
          {/* STEP A: BUSINESS INFORMATION */}
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Dealer ID *</Label>
                <Input {...form.register('dealerCode')} readOnly={!!editingDealer} className="font-mono" />
                {form.formState.errors.dealerCode && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.dealerCode.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Dealer Type *</Label>
                <Select
                  value={allValues.dealerType}
                  onValueChange={(v) => form.setValue('dealerType', v as WizardValues['dealerType'])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['Super Stockist', 'Distributor', 'Retailer', 'Direct Customer'].map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Business Name *</Label>
                <Input {...form.register('businessName')} placeholder="e.g. Sri Lakshmi Spices" />
                {form.formState.errors.businessName && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.businessName.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Trade Name *</Label>
                <Input {...form.register('tradeName')} placeholder="Legal / Shop board name" />
              </div>
              <div className="space-y-1">
                <Label>Contact Person *</Label>
                <Input {...form.register('contactPerson')} placeholder="Proprietor / Buyer name" />
                {form.formState.errors.contactPerson && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.contactPerson.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Mobile Number *</Label>
                <Input {...form.register('mobile')} placeholder="+91 98480 12345" />
                {form.formState.errors.mobile && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.mobile.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Alternate Mobile</Label>
                <Input {...form.register('alternateMobile')} placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <Label>Email Address *</Label>
                <Input {...form.register('email')} type="email" placeholder="accounts@dealer.in" />
                {form.formState.errors.email && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Registration Date</Label>
                <Input type="date" {...form.register('registrationDate')} />
              </div>
              <div className="space-y-1">
                <Label>GST Registration Status</Label>
                <Select
                  value={watchGstStatus}
                  onValueChange={(v) => form.setValue('gstStatus', v as WizardValues['gstStatus'])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['Registered', 'Unregistered', 'Composition'].map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {watchGstStatus !== 'Unregistered' && (
                <div className="space-y-1">
                  <Label>GSTIN {watchGstStatus === 'Registered' ? '*' : ''}</Label>
                  <Input {...form.register('gstin')} placeholder="36AABCA1234F1Z5" className="font-mono uppercase" />
                </div>
              )}
              <div className="space-y-1">
                <Label>PAN</Label>
                <Input {...form.register('pan')} placeholder="AABCA1234F" className="font-mono uppercase" />
              </div>
              <div className="space-y-1">
                <Label>Business Status</Label>
                <Select
                  value={allValues.status}
                  onValueChange={(v) => form.setValue('status', v as 'Active' | 'Inactive')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* STEP B: ADDRESS INFORMATION */}
          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-1">
                <Label>Billing Address *</Label>
                <Input {...form.register('billingAddress')} placeholder="Door No, Street, Market Area" />
                {form.formState.errors.billingAddress && (
                  <p className="text-[11px] text-red-600">{form.formState.errors.billingAddress.message}</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={watchSameAsBilling}
                    onChange={(e) => form.setValue('sameAsBilling', e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>Shipping address same as billing address</span>
                </label>
              </div>
              {!watchSameAsBilling && (
                <div className="sm:col-span-2 space-y-1">
                  <Label>Shipping / Godown Address *</Label>
                  <Input {...form.register('shippingAddress')} placeholder="Delivery warehouse address" />
                </div>
              )}
              <div className="space-y-1">
                <Label>Landmark</Label>
                <Input {...form.register('landmark')} placeholder="Near Chowrasta / Market" />
              </div>
              <div className="space-y-1">
                <Label>Pincode *</Label>
                <Input {...form.register('pincode')} />
              </div>
              <div className="space-y-1">
                <Label>City *</Label>
                <Input {...form.register('city')} />
              </div>
              <div className="space-y-1">
                <Label>District *</Label>
                <Input {...form.register('district')} />
              </div>
              <div className="space-y-1">
                <Label>State *</Label>
                <Select
                  value={allValues.state}
                  onValueChange={(v) => form.setValue('state', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['Telangana', 'Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Tamil Nadu'].map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Country</Label>
                <Input {...form.register('country')} readOnly />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Sales Territory *</Label>
                <Input {...form.register('territory')} placeholder="e.g. Hyderabad West" />
              </div>
            </div>
          )}

          {/* STEP C: DISTRIBUTION INFORMATION */}
          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(watchDealerType === 'Distributor' || watchDealerType === 'Retailer') && (
                <div className="space-y-1">
                  <Label>Parent Super Stockist</Label>
                  <Select
                    value={allValues.parentSuperStockistId || 'NONE'}
                    onValueChange={(v) =>
                      form.setValue('parentSuperStockistId', v === 'NONE' ? '' : v)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Direct (Company HQ)</SelectItem>
                      {superStockistOptions.map((ss) => (
                        <SelectItem key={ss.id} value={ss.id}>
                          {ss.businessName} ({ss.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {watchDealerType === 'Retailer' && (
                <div className="space-y-1">
                  <Label>Parent Distributor</Label>
                  <Select
                    value={allValues.parentDistributorId || 'NONE'}
                    onValueChange={(v) =>
                      form.setValue('parentDistributorId', v === 'NONE' ? '' : v)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">None (Under Super Stockist)</SelectItem>
                      {distributorOptions.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.businessName} ({d.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <Label>Assigned Sales Employee *</Label>
                <Select
                  value={allValues.assignedEmployeeAccountId}
                  onValueChange={(v) => {
                    form.setValue('assignedEmployeeAccountId', v);
                    const found = EMPLOYEE_ASSIGNEES.find((e) => e.accountId === v);
                    if (found) {
                      form.setValue('assignedManagerName', found.manager);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYEE_ASSIGNEES.map((e) => (
                      <SelectItem key={e.accountId} value={e.accountId}>
                        {e.name} ({e.territory})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Assigned Sales Manager</Label>
                <Input {...form.register('assignedManagerName')} />
              </div>

              <div className="space-y-1">
                <Label>Pricing Category</Label>
                <Select
                  value={allValues.pricingCategory}
                  onValueChange={(v) =>
                    form.setValue('pricingCategory', v as WizardValues['pricingCategory'])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      'Tier-1 Super Stockist',
                      'Tier-2 Wholesale Distributor',
                      'Tier-3 Retail MRP-Linked',
                      'Direct Factory Rate',
                    ].map((pc) => (
                      <SelectItem key={pc} value={pc}>
                        {pc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Monthly Sales Target (₹)</Label>
                <Input type="number" step="500" {...form.register('monthlySalesTargetRupees')} />
              </div>
            </div>
          )}

          {/* STEP D: FINANCIAL INFORMATION */}
          {step === 3 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Opening Balance (₹)</Label>
                <Input type="number" step="0.01" min="0" {...form.register('openingBalanceRupees')} />
              </div>
              <div className="space-y-1">
                <Label>Opening Balance Type</Label>
                <Select
                  value={allValues.openingBalanceSign}
                  onValueChange={(v) =>
                    form.setValue('openingBalanceSign', v as 'Debit' | 'Credit')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Debit">Debit (Receivable from Dealer)</SelectItem>
                    <SelectItem value="Credit">Credit (Advance Paid by Dealer)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Opening Balance Date</Label>
                <Input type="date" {...form.register('openingBalanceDate')} />
              </div>
              <div className="space-y-1">
                <Label>Credit Limit (₹)</Label>
                <Input type="number" step="1000" min="0" {...form.register('creditLimitRupees')} />
              </div>
              <div className="space-y-1">
                <Label>Credit Period (Days)</Label>
                <Input type="number" min="0" {...form.register('creditPeriodDays')} />
              </div>
              <div className="space-y-1">
                <Label>Payment Terms</Label>
                <Input {...form.register('paymentTerms')} placeholder="e.g. Net 21 Days" />
              </div>
              <div className="space-y-1">
                <Label>Default Price List</Label>
                <Input {...form.register('defaultPriceList')} />
              </div>
              <div className="space-y-1">
                <Label>Preferred Payment Method</Label>
                <Select
                  value={allValues.preferredPaymentMethod}
                  onValueChange={(v) =>
                    form.setValue(
                      'preferredPaymentMethod',
                      v as WizardValues['preferredPaymentMethod']
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['UPI', 'Bank Transfer', 'Cheque', 'Cash'].map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allValues.specialDiscountEligible}
                    onChange={(e) => form.setValue('specialDiscountEligible', e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>Eligible for special festive/volume discount requests</span>
                </label>
              </div>
            </div>
          )}

          {/* STEP E: DOCUMENTS (FICTIONAL PROTOTYPE PREVIEWS) */}
          {step === 4 && (
            <div className="space-y-3">
              <div className="rounded-md border border-dashed bg-secondary/25 p-3 text-muted-foreground">
                Prototype Notice: Attach fictional placeholder document previews only. Do not upload real confidential KYC files.
              </div>

              <div className="grid gap-2 sm:grid-cols-3 items-end">
                <div className="space-y-1">
                  <Label>Document Kind</Label>
                  <Select
                    value={newDocKind}
                    onValueChange={(v) =>
                      setNewDocKind(v as DealerDocumentRecord['docKind'])
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GST Certificate">GST Certificate</SelectItem>
                      <SelectItem value="Business Registration">Business Registration</SelectItem>
                      <SelectItem value="Supporting Document">Supporting Document</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Document Label</Label>
                  <Input
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!newDocTitle.trim()) return;
                    setDocs((prev) => [
                      ...prev,
                      {
                        id: `dd-add-${Date.now()}`,
                        title: newDocTitle.trim(),
                        docKind: newDocKind,
                        fileName: `${allValues.dealerCode.toLowerCase()}-${prev.length + 1}.pdf`,
                        referenceNo: `REF-${prev.length + 101}`,
                        uploadedAt: '24/12/2026',
                        previewNote: `Demo preview for ${newDocTitle.trim()}`,
                      },
                    ]);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Mock Doc
                </Button>
              </div>

              <div className="space-y-2">
                {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-md border bg-secondary/35 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-primary" />
                      <div>
                        <p className="font-semibold text-foreground">{doc.title}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {doc.docKind} · {doc.fileName}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-red-600"
                      onClick={() => setDocs((prev) => prev.filter((x) => x.id !== doc.id))}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP F: REVIEW AND SAVE */}
          {step === 5 && (
            <div className="space-y-3 rounded-lg border bg-secondary/25 p-4">
              <div className="flex items-center gap-2 text-primary font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                <span>Review Dealer Onboarding Summary</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Identity</span>
                  <p className="font-semibold">
                    {allValues.businessName} ({allValues.dealerCode}) · {allValues.dealerType}
                  </p>
                  <p className="text-muted-foreground">
                    {allValues.contactPerson} · {allValues.mobile}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Location & Territory</span>
                  <p className="font-semibold">
                    {allValues.city}, {allValues.state} ({allValues.territory})
                  </p>
                  <p className="text-muted-foreground">
                    Reg Date: {formatDateIN(allValues.registrationDate)} · GST: {allValues.gstStatus}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Hierarchy & Assignment</span>
                  <p className="font-semibold">
                    Exec:{' '}
                    {EMPLOYEE_ASSIGNEES.find(
                      (e) => e.accountId === allValues.assignedEmployeeAccountId
                    )?.name ?? 'Ramesh Kumar'}
                  </p>
                  <p className="text-muted-foreground">
                    Pricing: {allValues.pricingCategory} · {docs.length} mock document(s)
                  </p>
                </div>
                <div className="tabular-nums">
                  <span className="text-muted-foreground">Credit & Opening Balance</span>
                  <p className="font-semibold">
                    Credit Limit: {formatPaiseINR(toPaise(allValues.creditLimitRupees))} ({allValues.creditPeriodDays}d)
                  </p>
                  <p className="text-muted-foreground">
                    Opening ({allValues.openingBalanceSign}):{' '}
                    {formatPaiseINR(toPaise(allValues.openingBalanceRupees))}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setStep((s) => s - 1)}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button type="button" size="sm" onClick={handleNext}>
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button type="submit" size="sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save Dealer
                </Button>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
