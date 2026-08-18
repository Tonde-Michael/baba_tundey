import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Landmark, Smartphone, Wallet } from "lucide-react";

export interface PayoutDetails {
  payout_method: string;
  bank_name: string;
  bank_branch: string;
  account_name: string;
  account_number: string;
  momo_provider: string;
  momo_number: string;
  notes: string;
  swift_code?: string;
}

const empty: PayoutDetails = {
  payout_method: "momo",
  bank_name: "",
  bank_branch: "",
  account_name: "",
  account_number: "",
  momo_provider: "",
  momo_number: "",
  notes: "",
};

const MOMO_PROVIDERS = ["MTN MoMo", "Telecel Cash", "AirtelTigo Money"];

const clean = (row: any): PayoutDetails => ({
  ...empty,
  ...Object.fromEntries(Object.entries(row || {}).map(([k, v]) => [k, v ?? ""])),
} as PayoutDetails);

export const maskAccount = (value?: string | null) => {
  const v = (value || "").trim();
  if (!v) return "—";
  return v.length <= 4 ? v : `•••• ${v.slice(-4)}`;
};

/* ---------------- shared form fields ---------------- */
const PayoutFields = ({
  value,
  onChange,
  showSwift = false,
}: {
  value: PayoutDetails;
  onChange: (v: PayoutDetails) => void;
  showSwift?: boolean;
}) => {
  const set = (patch: Partial<PayoutDetails>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-4">
      <div>
        <Label>Payout method</Label>
        <Select value={value.payout_method} onValueChange={(v) => set({ payout_method: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="momo">Mobile money / e-cash</SelectItem>
            <SelectItem value="bank">Bank account</SelectItem>
            <SelectItem value="both">Both</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {(value.payout_method === "momo" || value.payout_method === "both") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Mobile money provider</Label>
            <Select value={value.momo_provider || undefined} onValueChange={(v) => set({ momo_provider: v })}>
              <SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger>
              <SelectContent>
                {MOMO_PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Mobile money number</Label>
            <Input value={value.momo_number} onChange={(e) => set({ momo_number: e.target.value })} placeholder="024 000 0000" />
          </div>
        </div>
      )}

      {(value.payout_method === "bank" || value.payout_method === "both") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Bank name</Label>
            <Input value={value.bank_name} onChange={(e) => set({ bank_name: e.target.value })} />
          </div>
          <div>
            <Label>Branch</Label>
            <Input value={value.bank_branch} onChange={(e) => set({ bank_branch: e.target.value })} />
          </div>
          {showSwift && (
            <div>
              <Label>SWIFT / sort code</Label>
              <Input value={value.swift_code || ""} onChange={(e) => set({ swift_code: e.target.value })} />
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Account name</Label>
          <Input value={value.account_name} onChange={(e) => set({ account_name: e.target.value })} placeholder="Name on the account" />
        </div>
        <div>
          <Label>Account number</Label>
          <Input value={value.account_number} onChange={(e) => set({ account_number: e.target.value })} />
        </div>
      </div>

      <div>
        <Label>Notes</Label>
        <Textarea value={value.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Settlement instructions, payout frequency, etc." />
      </div>
    </div>
  );
};

const summary = (d?: PayoutDetails | null) => {
  if (!d) return "Not set up";
  if (d.payout_method === "bank") return `${d.bank_name || "Bank"} · ${maskAccount(d.account_number)}`;
  if (d.payout_method === "both") return `${d.momo_provider || "MoMo"} ${maskAccount(d.momo_number)} · ${d.bank_name || "Bank"} ${maskAccount(d.account_number)}`;
  return `${d.momo_provider || "Mobile money"} · ${maskAccount(d.momo_number)}`;
};

/* ---------------- manager: single store ---------------- */
export const StorePayoutForm = ({ storeId, storeName }: { storeId: string; storeName?: string }) => {
  const { toast } = useToast();
  const [value, setValue] = useState<PayoutDetails>(empty);
  const [saving, setSaving] = useState(false);
  const [exists, setExists] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("store_payout_accounts").select("*").eq("store_id", storeId).maybeSingle();
      if (data) { setValue(clean(data)); setExists(true); }
    })();
  }, [storeId]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("store_payout_accounts").upsert({ store_id: storeId, ...value } as any);
    setSaving(false);
    if (error) { toast({ title: "Could not save", description: error.message, variant: "destructive" }); return; }
    setExists(true);
    toast({ title: "Payout details saved", description: "Your shop will be settled to this account." });
  };

  return (
    <Card className="p-5 rounded-2xl max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5" />
        <div>
          <h3 className="font-semibold">Payout account{storeName ? ` — ${storeName}` : ""}</h3>
          <p className="text-sm text-muted-foreground">Where your shop receives money from online sales, after the platform commission.</p>
        </div>
        {exists && <Badge variant="secondary" className="ml-auto">Set up</Badge>}
      </div>
      <PayoutFields value={value} onChange={setValue} />
      <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save payout details"}</Button>
    </Card>
  );
};

/* ---------------- admin: all stores + platform account ---------------- */
const PayoutAccounts = ({ stores }: { stores: any[] }) => {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Record<string, PayoutDetails>>({});
  const [platform, setPlatform] = useState<PayoutDetails>({ ...empty, payout_method: "bank" });
  const [draft, setDraft] = useState<PayoutDetails>(empty);
  const [editing, setEditing] = useState<any | null>(null);
  const [platformOpen, setPlatformOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [{ data: rows }, { data: plat }] = await Promise.all([
      supabase.from("store_payout_accounts").select("*"),
      supabase.from("platform_payout_account").select("*").maybeSingle(),
    ]);
    const map: Record<string, PayoutDetails> = {};
    ((rows as any[]) || []).forEach((r) => { map[r.store_id] = clean(r); });
    setAccounts(map);
    if (plat) setPlatform(clean(plat));
  };

  useEffect(() => { load(); }, []);

  const openStore = (store: any) => {
    setEditing(store);
    setDraft(accounts[store.id] || empty);
  };

  const saveStore = async () => {
    if (!editing) return;
    setSaving(true);
    const { error } = await supabase.from("store_payout_accounts").upsert({ store_id: editing.id, ...draft } as any);
    setSaving(false);
    if (error) { toast({ title: "Could not save", description: error.message, variant: "destructive" }); return; }
    toast({ title: `${editing.name} payout updated` });
    setEditing(null);
    load();
  };

  const savePlatform = async () => {
    setSaving(true);
    const { error } = await supabase.from("platform_payout_account").upsert({ id: true, ...platform } as any);
    setSaving(false);
    if (error) { toast({ title: "Could not save", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Platform account updated", description: "Markup commission will settle here." });
    setPlatformOpen(false);
    load();
  };

  const configured = Object.keys(accounts).length;

  return (
    <div className="space-y-4">
      <Card className="p-5 rounded-2xl">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5" />
            <div>
              <h3 className="font-semibold">Platform commission account</h3>
              <p className="text-sm text-muted-foreground">All markup percentages collected across every service accumulate into this account.</p>
            </div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-sm font-medium">{platform.account_name || "No account name"}</div>
            <div className="text-sm text-muted-foreground">{summary(platform)}</div>
          </div>
          <Dialog open={platformOpen} onOpenChange={setPlatformOpen}>
            <DialogTrigger asChild><Button variant="secondary">Edit</Button></DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Platform commission account</DialogTitle></DialogHeader>
              <PayoutFields value={platform} onChange={setPlatform} showSwift />
              <DialogFooter>
                <Button onClick={savePlatform} disabled={saving}>{saving ? "Saving…" : "Save account"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-1">Shop payout accounts</h3>
        <p className="text-sm text-muted-foreground mb-4">
          {configured} of {stores.length} shops have payout details. Managers can also maintain their own shop's account; account numbers are only visible to the shop's manager and admins.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Shop</TableHead><TableHead>Method</TableHead><TableHead>Account name</TableHead>
              <TableHead>Destination</TableHead><TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stores.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No stores yet.</TableCell></TableRow>}
            {stores.map((st: any) => {
              const acc = accounts[st.id];
              return (
                <TableRow key={st.id}>
                  <TableCell className="font-medium">{st.name}<div className="text-xs text-muted-foreground">{st.service_categories?.name}</div></TableCell>
                  <TableCell>
                    {acc ? (
                      <Badge variant="secondary" className="gap-1">
                        {acc.payout_method === "bank" ? <Landmark className="h-3 w-3" /> : <Smartphone className="h-3 w-3" />}
                        {acc.payout_method === "bank" ? "Bank" : acc.payout_method === "both" ? "Bank + MoMo" : "Mobile money"}
                      </Badge>
                    ) : <Badge variant="outline">Not set</Badge>}
                  </TableCell>
                  <TableCell>{acc?.account_name || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{acc ? summary(acc) : "—"}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => openStore(st)}>{acc ? "Edit" : "Add"}</Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Payout details — {editing?.name}</DialogTitle></DialogHeader>
          <PayoutFields value={draft} onChange={setDraft} />
          <DialogFooter>
            <Button onClick={saveStore} disabled={saving}>{saving ? "Saving…" : "Save payout details"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PayoutAccounts;
