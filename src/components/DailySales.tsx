import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";
import { Trash2 } from "lucide-react";

interface Props {
  storeId: string;
  userId: string;
  products: any[];
  onChange?: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

const DailySales = ({ storeId, userId, products, onChange }: Props) => {
  const { toast } = useToast();
  const [sales, setSales] = useState<any[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [saleDate, setSaleDate] = useState(today());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from("store_sales")
      .select("*")
      .eq("store_id", storeId)
      .order("sale_date", { ascending: false })
      .limit(200);
    setSales((data as any) || []);
  };

  useEffect(() => { if (storeId) load(); }, [storeId]);

  const selected = products.find((p) => p.id === productId);

  const pick = (id: string) => {
    setProductId(id);
    const p = products.find((x) => x.id === id);
    if (p) setUnitPrice(String(p.base_price ?? ""));
  };

  const record = async () => {
    if (!productId) return toast({ title: "Pick an item", variant: "destructive" });
    const qty = parseInt(quantity, 10);
    if (!qty || qty < 1) return toast({ title: "Quantity must be at least 1", variant: "destructive" });
    if (selected && qty > Number(selected.stock_quantity ?? 0)) {
      return toast({ title: "Not enough stock", description: `Only ${selected.stock_quantity} left online.`, variant: "destructive" });
    }
    const price = parseFloat(unitPrice) || 0;
    setSaving(true);
    const { error } = await supabase.from("store_sales").insert({
      store_id: storeId,
      product_id: productId,
      product_name: selected?.name ?? "Item",
      quantity: qty,
      unit_price: price,
      total_amount: price * qty,
      sale_date: saleDate,
      note: note || null,
      recorded_by: userId,
    });
    setSaving(false);
    if (error) return toast({ title: "Could not record", description: error.message, variant: "destructive" });
    toast({ title: "Sale recorded", description: "Online stock has been reduced." });
    setProductId(""); setQuantity("1"); setUnitPrice(""); setNote("");
    load(); onChange?.();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("store_sales").delete().eq("id", id);
    if (error) return toast({ title: "Could not undo", description: error.message, variant: "destructive" });
    toast({ title: "Entry removed", description: "Stock returned to the shop." });
    load(); onChange?.();
  };

  const todays = sales.filter((s) => s.sale_date === today());
  const todayTotal = todays.reduce((s, x) => s + Number(x.total_amount), 0);
  const todayUnits = todays.reduce((s, x) => s + Number(x.quantity), 0);

  return (
    <div className="space-y-4">
      <Card className="p-4 rounded-2xl">
        <h3 className="font-display uppercase mb-1">Record in-store purchase</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Log what customers bought over the counter today — the quantity is automatically subtracted from the online shop stock.
        </p>
        <div className="grid gap-4 md:grid-cols-5">
          <div className="md:col-span-2">
            <Label>Item</Label>
            <Select value={productId} onValueChange={pick}>
              <SelectTrigger><SelectValue placeholder="Choose an item" /></SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name} · {p.stock_quantity} in stock</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Quantity</Label><Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
          <div><Label>Unit price (GH₵)</Label><Input type="number" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} /></div>
          <div><Label>Date</Label><Input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} /></div>
        </div>
        <div className="grid gap-4 md:grid-cols-5 mt-4 items-end">
          <div className="md:col-span-4"><Label>Note (optional)</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. walk-in customer, damaged stock" /></div>
          <Button onClick={record} disabled={saving}>{saving ? "Saving…" : "Record sale"}</Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">Today's entries</div><div className="text-2xl font-display">{todays.length}</div></Card>
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">Units sold today</div><div className="text-2xl font-display">{todayUnits}</div></Card>
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">Takings today</div><div className="text-2xl font-display">{formatCurrency(todayTotal)}</div></Card>
      </div>

      <Card className="p-4 rounded-2xl">
        <h3 className="font-display uppercase mb-4">Purchase log</h3>
        <Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Unit</TableHead><TableHead>Total</TableHead><TableHead>Note</TableHead><TableHead></TableHead></TableRow></TableHeader>
          <TableBody>
            {sales.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No purchases logged yet.</TableCell></TableRow>}
            {sales.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.sale_date}</TableCell>
                <TableCell className="font-medium">{s.product_name}</TableCell>
                <TableCell>{s.quantity}</TableCell>
                <TableCell>{formatCurrency(Number(s.unit_price))}</TableCell>
                <TableCell className="font-semibold">{formatCurrency(Number(s.total_amount))}</TableCell>
                <TableCell className="text-muted-foreground">{s.note || "—"}</TableCell>
                <TableCell><Button size="icon" variant="ghost" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default DailySales;
