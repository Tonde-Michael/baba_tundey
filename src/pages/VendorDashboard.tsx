import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";

const MARKET_SLUG = 'student-marketplace';

const VendorDashboard = () => {
  const { user, loading, profile } = useAuth();
  const { toast } = useToast();
  const [store, setStore] = useState<any>(null);
  const [category, setCategory] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);

  const approved = profile?.vendor_status === 'approved';

  const load = async () => {
    if (!user) return;
    const { data: cat } = await supabase.from('service_categories').select('*').eq('slug', MARKET_SLUG).maybeSingle();
    setCategory(cat);
    const { data: st } = await supabase.from('stores').select('*').eq('slug', MARKET_SLUG).maybeSingle();
    setStore(st);
    const { data: prods } = await supabase.from('products').select('*').eq('vendor_user_id', user.id).order('created_at', { ascending: false });
    const list = (prods as any[]) || [];
    setProducts(list);
    const ids = list.map(p => p.id);
    if (ids.length) {
      const { data: oi } = await supabase
        .from('order_items')
        .select('*, orders(id, customer_name, status, created_at)')
        .in('product_id', ids);
      setItems((oi as any) || []);
    } else setItems([]);
  };

  useEffect(() => { if (user) load(); }, [user, profile?.vendor_status]);

  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;

  const gross = items.reduce((s, i) => s + Number(i.total_price), 0);
  const units = items.reduce((s, i) => s + Number(i.quantity), 0);
  const earnings = items.reduce((s, i) => {
    const base = Number(products.find(p => p.id === i.product_id)?.base_price || 0);
    return s + base * Number(i.quantity);
  }, 0);

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <h2 className="text-3xl font-display uppercase mb-2">Student Vendor Dashboard</h2>
        <p className="text-muted-foreground mb-6">
          {profile?.full_name} · <span className="font-mono">{profile?.user_code}</span>
          {profile?.student_id && <> · Student ID {profile.student_id}</>}
        </p>

        {!approved ? (
          <Card className="p-8 text-center rounded-2xl space-y-3">
            <Badge variant="secondary" className="uppercase">{profile?.vendor_status === 'rejected' ? 'Application rejected' : 'Awaiting approval'}</Badge>
            <p className="text-muted-foreground max-w-md mx-auto">
              {profile?.vendor_status === 'rejected'
                ? 'Your student vendor application was not approved. Contact the admin for more details.'
                : 'Your student vendor application is pending admin approval. Once approved you can post items and services to the Student Marketplace.'}
            </p>
          </Card>
        ) : (
          <Tabs defaultValue="overview">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="listings">My Listings</TabsTrigger>
              <TabsTrigger value="orders">Orders ({items.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ['Listings', String(products.length)],
                  ['Units sold', String(units)],
                  ['Gross sales', formatCurrency(gross)],
                  ['Your earnings', formatCurrency(earnings)],
                ].map(([l, v]) => (
                  <Card key={l} className="p-4 rounded-2xl">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div>
                    <div className="text-2xl md:text-3xl font-display">{v}</div>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="listings">
              <Card className="p-4 rounded-2xl">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-display uppercase">Items & services</h3>
                  <ListingDialog store={store} category={category} userId={user.id} onSaved={load} />
                </div>
                <Table>
                  <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Live</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {products.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Nothing posted yet.</TableCell></TableRow>}
                    {products.map(p => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell>{formatCurrency(Number(p.base_price))}</TableCell>
                        <TableCell>{p.stock_quantity}</TableCell>
                        <TableCell>
                          <Switch checked={p.is_active} onCheckedChange={async (v) => {
                            const { error } = await supabase.from('products').update({ is_active: v }).eq('id', p.id);
                            if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
                            load();
                          }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="orders">
              <Card className="p-4 rounded-2xl">
                <Table>
                  <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {items.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No orders yet.</TableCell></TableRow>}
                    {items.map(i => (
                      <TableRow key={i.id}>
                        <TableCell>{i.orders?.customer_name}</TableCell>
                        <TableCell>{i.product_name}</TableCell>
                        <TableCell>{i.quantity}</TableCell>
                        <TableCell>{formatCurrency(Number(i.total_price))}</TableCell>
                        <TableCell><Badge>{i.orders?.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
};

const ListingDialog = ({ store, category, userId, onSaved }: any) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(''); const [description, setDescription] = useState('');
  const [price, setPrice] = useState(''); const [stock, setStock] = useState('1');
  const [imageUrl, setImageUrl] = useState(''); const [condition, setCondition] = useState('');
  const { toast } = useToast();

  const save = async () => {
    if (!name || !price) { toast({ title: 'Name and price required', variant: 'destructive' }); return; }
    if (!store || !category) { toast({ title: 'Marketplace not ready', variant: 'destructive' }); return; }
    const { error } = await supabase.from('products').insert({
      store_id: store.id, category_id: category.id, vendor_user_id: userId,
      name, description, image_url: imageUrl || null,
      base_price: parseFloat(price), stock_quantity: parseInt(stock) || 0,
      details: { condition, vendor: true },
    });
    if (error) { toast({ title: 'Failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Listing posted' });
    setOpen(false); setName(''); setDescription(''); setPrice(''); setStock('1'); setImageUrl(''); setCondition('');
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="rounded-full font-bold">+ Post item / service</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New Marketplace Listing</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><Label>Description</Label><Textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Price (GH₵)</Label><Input type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} /></div>
            <div><Label>Quantity</Label><Input type="number" value={stock} onChange={e => setStock(e.target.value)} /></div>
          </div>
          <div><Label>Condition / type</Label><Input value={condition} onChange={e => setCondition(e.target.value)} placeholder="new / used / service" /></div>
          <div><Label>Image URL</Label><Input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://…" /></div>
        </div>
        <DialogFooter><Button onClick={save}>Post</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default VendorDashboard;
