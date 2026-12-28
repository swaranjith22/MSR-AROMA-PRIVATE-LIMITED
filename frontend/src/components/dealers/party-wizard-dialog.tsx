'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  ApiDealerType,
  ApiOpeningBalanceDirection,
  ApiParty,
  ApiPriceChannel,
  partiesApi,
} from '@/services/parties-api';
import { useErpStore } from '@/store/use-erp-store';

export interface PartyAssigneeOption {
  id: string;
  name: string;
  employeeId?: string | null;
}

interface PartyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingParty?: ApiParty | null;
  allParties: ApiParty[];
  assignees: PartyAssigneeOption[];
  currentUserId: string;
  onSaved: (party: ApiParty) => void;
}

function paiseToRupeesStr(paise: string | undefined) {
  if (!paise) return '0';
  const val = BigInt(paise);
  const whole = val / 100n;
  const rem = val % 100n;
  return rem === 0n ? whole.toString() : `${whole}.${rem.toString().padStart(2, '0')}`;
}

function rupeesStrToPaise(value: string): number {
  const cleaned = value.trim() || '0';
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    throw new Error('Enter a valid non-negative rupee amount with up to two decimals.');
  }
  const [w, f = ''] = cleaned.split('.');
  const paise = Number(w) * 100 + Number(f.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new Error('Rupee amount is out of range.');
  }
  return paise;
}

const DEALER_TYPES: ApiDealerType[] = ['SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER', 'DIRECT_CUSTOMER'];
const PRICE_CHANNELS: ApiPriceChannel[] = ['SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER', 'DIRECT_CUSTOMER'];

export function PartyFormDialog({
  open,
  onOpenChange,
  editingParty,
  allParties,
  assignees,
  currentUserId,
  onSaved,
}: PartyFormDialogProps) {
  const pushToast = useErpStore((s) => s.pushToast);
  const isEdit = Boolean(editingParty);

  const [businessName, setBusinessName] = React.useState('');
  const [contactPerson, setContactPerson] = React.useState('');
  const [dealerType, setDealerType] = React.useState<ApiDealerType>('RETAILER');
  const [pricingCategory, setPricingCategory] = React.useState<ApiPriceChannel>('RETAILER');
  const [mobile, setMobile] = React.useState('');
  const [alternateMobile, setAlternateMobile] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [gstin, setGstin] = React.useState('');
  const [billingAddress, setBillingAddress] = React.useState('');
  const [shippingAddress, setShippingAddress] = React.useState('');
  const [sameAsBilling, setSameAsBilling] = React.useState(true);
  const [state, setState] = React.useState('');
  const [district, setDistrict] = React.useState('');
  const [city, setCity] = React.useState('');
  const [pincode, setPincode] = React.useState('');
  const [territory, setTerritory] = React.useState('');
  const [assignedTo, setAssignedTo] = React.useState(currentUserId);
  const [parentPartyId, setParentPartyId] = React.useState('NONE');
  const [openingBalanceRupees, setOpeningBalanceRupees] = React.useState('0');
  const [openingDirection, setOpeningDirection] = React.useState<ApiOpeningBalanceDirection>('DEBIT');
  const [openingDate, setOpeningDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [creditLimitRupees, setCreditLimitRupees] = React.useState('50000');
  const [paymentTermsDays, setPaymentTermsDays] = React.useState('15');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const initializedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      initializedRef.current = null;
      return;
    }
    const targetKey = editingParty ? `edit:${editingParty.id}` : 'create';
    if (initializedRef.current === targetKey) return;
    initializedRef.current = targetKey;
    setError('');
    if (editingParty) {
      setBusinessName(editingParty.businessName);
      setContactPerson(editingParty.contactPerson ?? '');
      setDealerType(editingParty.dealerType);
      setPricingCategory(editingParty.pricingCategory);
      setMobile(editingParty.mobile ?? '');
      setAlternateMobile(editingParty.alternateMobile ?? '');
      setEmail(editingParty.email ?? '');
      setGstin(editingParty.gstin ?? '');
      setBillingAddress(editingParty.billingAddress ?? '');
      setShippingAddress(editingParty.shippingAddress ?? '');
      setSameAsBilling(
        !editingParty.shippingAddress || editingParty.shippingAddress === editingParty.billingAddress
      );
      setState(editingParty.state ?? '');
      setDistrict(editingParty.district ?? '');
      setCity(editingParty.city ?? '');
      setPincode(editingParty.pincode ?? '');
      setTerritory(editingParty.territory ?? '');
      setAssignedTo(editingParty.assignedTo || currentUserId);
      setParentPartyId(editingParty.parentPartyId ?? 'NONE');
      setOpeningBalanceRupees(paiseToRupeesStr(editingParty.openingBalancePaise));
      setOpeningDirection(editingParty.openingBalanceDirection);
      setOpeningDate(
        editingParty.openingBalanceDate
          ? editingParty.openingBalanceDate.slice(0, 10)
          : new Date().toISOString().slice(0, 10)
      );
      setCreditLimitRupees(paiseToRupeesStr(editingParty.creditLimitPaise));
      setPaymentTermsDays(String(editingParty.paymentTermsDays ?? 0));
    } else {
      setBusinessName('');
      setContactPerson('');
      setDealerType('RETAILER');
      setPricingCategory('RETAILER');
      setMobile('');
      setAlternateMobile('');
      setEmail('');
      setGstin('');
      setBillingAddress('');
      setShippingAddress('');
      setSameAsBilling(true);
      setState('');
      setDistrict('');
      setCity('');
      setPincode('');
      setTerritory('');
      setAssignedTo(assignees[0]?.id || currentUserId);
      setParentPartyId('NONE');
      setOpeningBalanceRupees('0');
      setOpeningDirection('DEBIT');
      setOpeningDate(new Date().toISOString().slice(0, 10));
      setCreditLimitRupees('50000');
      setPaymentTermsDays('15');
    }
  }, [assignees, currentUserId, editingParty, open]);

  React.useEffect(() => {
    if (open && !editingParty && !assignedTo && assignees[0]?.id) {
      setAssignedTo(assignees[0].id);
    }
  }, [assignedTo, assignees, editingParty, open]);

  const parentCandidates = React.useMemo(
    () => allParties.filter((p) => p.active && p.id !== editingParty?.id),
    [allParties, editingParty?.id]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (businessName.trim().length < 2) {
      setError('Business name must be at least 2 characters.');
      return;
    }
    let creditLimitPaise: number;
    let openingBalancePaise: number;
    try {
      creditLimitPaise = rupeesStrToPaise(creditLimitRupees);
      openingBalancePaise = rupeesStrToPaise(openingBalanceRupees);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid financial amount.');
      return;
    }
    const termsNum = Number(paymentTermsDays || '0');
    if (!Number.isInteger(termsNum) || termsNum < 0 || termsNum > 365) {
      setError('Payment terms must be between 0 and 365 days.');
      return;
    }

    setSaving(true);
    try {
      const common = {
        businessName: businessName.trim(),
        contactPerson: contactPerson.trim(),
        dealerType,
        pricingCategory,
        ...(mobile.trim() ? { mobile: mobile.trim() } : {}),
        ...(alternateMobile.trim() ? { alternateMobile: alternateMobile.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
        billingAddress: billingAddress.trim(),
        shippingAddress: (sameAsBilling ? billingAddress : shippingAddress).trim(),
        ...(state.trim() ? { state: state.trim() } : {}),
        ...(district.trim() ? { district: district.trim() } : {}),
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
        ...(territory.trim() ? { territory: territory.trim() } : {}),
        assignedTo: assignedTo || undefined,
        ...(parentPartyId !== 'NONE' ? { parentPartyId } : {}),
        creditLimitPaise,
        paymentTermsDays: termsNum,
      };

      const saved = isEdit && editingParty
        ? await partiesApi.update(editingParty.id, {
            version: editingParty.version,
            ...common,
          })
        : await partiesApi.create({
            ...common,
            openingBalancePaise,
            openingBalanceDirection: openingDirection,
            openingBalanceDate: openingBalancePaise > 0 ? openingDate : undefined,
          });

      pushToast(
        isEdit ? 'Dealer updated' : 'Dealer registered',
        `${saved.businessName} (${saved.dealerCode}) was saved to PostgreSQL.`,
        'success'
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save dealer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit Dealer · ${editingParty?.dealerCode}` : 'Register New Dealer'}</DialogTitle>
          <DialogDescription>
            Persisted directly via the Party Master API with optimistic locking and hierarchy cycle checks.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5 text-sm">
          {error && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="party-name">Business Name *</Label>
              <Input id="party-name" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Sri Lakshmi Spice Agencies" />
            </div>
            <div>
              <Label htmlFor="party-contact">Contact Person</Label>
              <Input id="party-contact" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Srinivas Rao" />
            </div>
            <div>
              <Label>Dealer Type</Label>
              <Select value={dealerType} onValueChange={(v) => { setDealerType(v as ApiDealerType); if (!isEdit) setPricingCategory(v as ApiPriceChannel); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEALER_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t.replaceAll('_', ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Pricing Category</Label>
              <Select value={pricingCategory} onValueChange={(v) => setPricingCategory(v as ApiPriceChannel)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRICE_CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>{c.replaceAll('_', ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="party-mobile">Mobile Number</Label>
              <Input id="party-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 98490 12345" />
            </div>
            <div>
              <Label htmlFor="party-alt">Alternate Mobile</Label>
              <Input id="party-alt" value={alternateMobile} onChange={(e) => setAlternateMobile(e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <Label htmlFor="party-email">Email Address</Label>
              <Input id="party-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="orders@dealer.in" />
            </div>
            <div>
              <Label htmlFor="party-gstin">GSTIN (15-char Indian GST)</Label>
              <Input id="party-gstin" value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="36AABCU9603R1ZM" />
            </div>
          </div>

          <div className="grid gap-3 border-t pt-4 md:grid-cols-3">
            <div className="md:col-span-3 flex items-center justify-between gap-2">
              <p className="font-medium">Address & Distribution</p>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={sameAsBilling} onChange={(e) => setSameAsBilling(e.target.checked)} />
                Shipping same as billing
              </label>
            </div>
            <div className="md:col-span-3">
              <Label htmlFor="party-bill">Billing Address</Label>
              <Input id="party-bill" value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} placeholder="Door no, Street, Market area" />
            </div>
            {!sameAsBilling && (
              <div className="md:col-span-3">
                <Label htmlFor="party-ship">Shipping Address</Label>
                <Input id="party-ship" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="Delivery godown address" />
              </div>
            )}
            <div>
              <Label htmlFor="party-city">City</Label>
              <Input id="party-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Hyderabad" />
            </div>
            <div>
              <Label htmlFor="party-district">District</Label>
              <Input id="party-district" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Hyderabad" />
            </div>
            <div>
              <Label htmlFor="party-state">State</Label>
              <Input id="party-state" value={state} onChange={(e) => setState(e.target.value)} placeholder="Telangana" />
            </div>
            <div>
              <Label htmlFor="party-pin">Pincode (6 digits)</Label>
              <Input id="party-pin" value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="500001" />
            </div>
            <div>
              <Label htmlFor="party-territory">Territory</Label>
              <Input id="party-territory" value={territory} onChange={(e) => setTerritory(e.target.value)} placeholder="Hyderabad West" />
            </div>
            <div>
              <Label>Parent Dealer (Hierarchy)</Label>
              <Select value={parentPartyId} onValueChange={setParentPartyId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Direct (Company Supplied)</SelectItem>
                  {parentCandidates.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.dealerCode} · {p.businessName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-3">
              <Label>Assigned Employee</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  {assignees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name}{emp.employeeId ? ` (${emp.employeeId})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 border-t pt-4 md:grid-cols-3">
            <div className="md:col-span-3">
              <p className="font-medium">Commercial & Opening Balance</p>
              {isEdit && (
                <p className="text-xs text-muted-foreground">
                  Opening balance ({paiseToRupeesStr(editingParty?.openingBalancePaise)} ₹ {editingParty?.openingBalanceDirection}) is immutable after creation.
                </p>
              )}
            </div>
            {!isEdit && (
              <>
                <div>
                  <Label htmlFor="party-ob">Opening Balance (₹)</Label>
                  <Input id="party-ob" value={openingBalanceRupees} onChange={(e) => setOpeningBalanceRupees(e.target.value)} />
                </div>
                <div>
                  <Label>Opening Balance Type</Label>
                  <Select value={openingDirection} onValueChange={(v) => setOpeningDirection(v as ApiOpeningBalanceDirection)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DEBIT">Debit (Receivable)</SelectItem>
                      <SelectItem value="CREDIT">Credit (Advance)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="party-ob-date">Opening Balance Date</Label>
                  <Input id="party-ob-date" type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} />
                </div>
              </>
            )}
            <div>
              <Label htmlFor="party-credit">Credit Limit (₹)</Label>
              <Input id="party-credit" value={creditLimitRupees} onChange={(e) => setCreditLimitRupees(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="party-terms">Credit Period (Days)</Label>
              <Input id="party-terms" type="number" min={0} max={365} value={paymentTermsDays} onChange={(e) => setPaymentTermsDays(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Dealer'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
