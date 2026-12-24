'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';
export default function PaymentDetailPage(){const params=useParams<{id:string}>();const payments=useErpStore((s)=>s.payments);const p=payments.find((x)=>x.id===params.id);if(!p)return <Card><CardContent className="p-6">Payment not found.</CardContent></Card>;return <div className="space-y-5"><Button variant="ghost" size="sm" asChild><Link href="/receive-payments"><ArrowLeft className="h-4 w-4"/>Payments</Link></Button><h1 className="text-2xl font-bold">{p.receiptNumber}</h1><Card><CardContent className="grid gap-3 p-4 text-sm md:grid-cols-3"><p>Dealer<br/><strong>{p.dealerName}</strong></p><p>Amount<br/><strong>{formatPaiseINR(p.amountPaise)}</strong></p><p>Status<br/><strong>{p.status}</strong></p></CardContent></Card></div>}
