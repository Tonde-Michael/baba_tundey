import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";
import { Trash2 } from "lucide-react";

interface Props {
  stores: any[];
  reload: () => void;
}

const StoreFinance = ({ stores, reload }: Props) => {
  const { toast } = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const [{ data: prods }, { data: oi }, { data: ss }] = await Promise.all([
      supabase.from("products").select("id, name, store_id, base_price"),
      supabase.from("order_items").select("product_id, quantity, total_price"),
      supabase.from("store_sales").select("store_id, quantity, total_amount, sale_date"),
    ]);
    setProducts((prods as any) || []);
    setRows((oi as any) || []);
    setSales((ss as any) || []);
  };

  useEffect(() => { load(); }, []);

  const productById = new Map(products.map((p: any) => [p.id, p]));

  const statement = (storeId: string) => {
    const lines = rows.filter((r: any) => productById.get(r.product_id)?.store_id === storeId);
    const onlineGross = lines.reduce((s, r) => s + Number(r.total_price), 0);
    const storeEarnings = lines.reduce((s, r) => s + Number(productById.get(r.product_id)?.base_price || 0) * Number(r.quantity), 0);
    const commission = onlineGross - storeEarnings;
    const units = lines.reduce((s, r) => s + Number(r.quantity), 0);
    const counter = sales.filter((s: any) => s.store_id === storeId);
    const counterTotal = counter.reduce((s, x) => s + Number(x.total_amount), 0);
    const counterUnits = counter.reduce((s, x) => s + Number(x.quantity), 0);
    const productCount = products.filter((p: any) => p.store_id === storeId).length;
    return { onlineGross, storeEarnings, commission, units, counterTotal, counterUnits, productCount };
  };

  const totals = stores.reduce((acc: any, st: any) => {
    const s = statement(st.id);
    acc.onlineGross += s.onlineGross; acc.commission += s.commission; acc.counterTotal += s.counterTotal;
    return acc;
  }, { onlineGross: 0, commission: 0, counterTotal: 0 });

  const resetStore = async (storeId: string, name: string) => {
    setBusy(storeId);
    const { error: sErr } = await supabase.from("store_sales").delete().eq("store_id", storeId);
    const { error } = await supabase.from("products").delete().eq("store_id", storeId);
    setBusy(null);
    if (error || sErr) {
      toast({ title: "Reset failed", description: (error || sErr)!.message, variant: "destructive" });
      return;
    }
    toast({ title: `${name} reset`, description: "All products and sales records were removed." });
    load(); reload();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">Online gross</div><div className="text-2xl font-display">{formatCurrency(totals.onlineGross)}</div></Card>
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">Platform commission</div><div className="text-2xl font-display">{formatCurrency(totals.commission)}</div></Card>
        <Card className="p-4 rounded-2xl"><div className="text-xs uppercase text-muted-foreground">In-store takings</div><div className="text-2xl font-display">{formatCurrency(totals.counterTotal)}</div></Card>
      </div>

      <Card className="p-4">
        <h3 className="font-semibold mb-1">Financial statement by store</h3>
        <p className="text-sm text-muted-foreground mb-4">Online gross is what customers paid; store earnings use the manager's base price and the difference is the platform's contract commission. Resetting a store deletes every product and sales record it owns.</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Store</TableHead><TableHead>Items</TableHead><TableHead>Units (online)</TableHead>
              <TableHead>Online gross</TableHead><TableHead>Store earnings</TableHead><TableHead>Commission</TableHead>
              <TableHead>In-store takings</TableHead><TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stores.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No stores yet.</TableCell></TableRow>}
            {stores.map((st: any) => {
              const s = statement(st.id);
              return (
                <TableRow key={st.id}>
                  <TableCell className="font-medium">{st.name}<div className="text-xs text-muted-foreground">{st.service_categories?.name}</div></TableCell>
                  <TableCell>{s.productCount}</TableCell>
                  <TableCell>{s.units}</TableCell>
                  <TableCell>{formatCurrency(s.onlineGross)}</TableCell>
                  <TableCell>{formatCurrency(s.storeEarnings)}</TableCell>
                  <TableCell className="font-semibold">{formatCurrency(s.commission)}</TableCell>
                  <TableCell>{formatCurrency(s.counterTotal)}<div className="text-xs text-muted-foreground">{s.counterUnits} units</div></TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" disabled={busy === st.id}>
                          <Trash2 className="h-4 w-4 mr-1" /> Reset
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Reset {st.name}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This permanently removes all {s.productCount} products and every in-store sales record for this store. Past customer orders are kept for the records. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => resetStore(st.id, st.name)}>Yes, reset store</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default StoreFinance;
