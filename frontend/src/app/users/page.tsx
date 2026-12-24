'use client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DEMO_ACCOUNTS } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
export default function UsersPage(){const push=useErpStore((s)=>s.pushToast);return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">SYSTEM</Badge><h1 className="mt-2 text-2xl font-bold">User Management</h1></div><Button onClick={()=>push('Demo user','User creation is available only through demo account configuration.','info')}>Create Demo User</Button></div><Card><CardHeader><CardTitle className="text-base">Demo accounts</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[850px] text-xs"><thead className="bg-muted/40"><tr>{['Name','Role','Email','Territory','Status'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{DEMO_ACCOUNTS.map((u)=><tr key={u.id} className="border-t"><td className="px-3 py-3">{u.name}</td><td className="px-3 py-3">{u.roleLabel}</td><td className="px-3 py-3">{u.email}</td><td className="px-3 py-3">{u.territory}</td><td className="px-3 py-3"><Badge variant="success">Demo Active</Badge></td></tr>)}</tbody></table></CardContent></Card></div>}
