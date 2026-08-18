import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";
import ImageUploader from "@/components/ImageUploader";
import LocationPicker from "@/components/LocationPicker";
import { emptyPoint, fareFor, tripDistanceKm, FARE_PER_KM, GeoPoint } from "@/utils/distance";
import { Pencil, Trash2, Truck } from "lucide-react";
import DailySales from "@/components/DailySales";
import { StorePayoutForm } from "@/components/PayoutAccounts";

// Per-category dynamic fields
const detailFields: Record<string, { key: string; label: string; type?: 'text' | 'number' | 'switch' }[]> = {
  food: [
    { key: 'prep_time_min', label: 'Prep time (minutes)', type: 'number' },
    { key: 'ingredients', label: 'Ingredients' },
    { key: 'spicy', label: 'Spicy', type: 'switch' },
    { key: 'vegetarian', label: 'Vegetarian', type: 'switch' },
  ],
  pharmacy: [
    { key: 'dosage', label: 'Dosage' },
    { key: 'active_ingredient', label: 'Active ingredient' },
    { key: 'prescription_required', label: 'Prescription required', type: 'switch' },
    { key: 'expiry_date', label: 'Expiry (YYYY-MM-DD)' },
  ],
  laundry: [
    { key: 'service_type', label: 'Service type (wash/iron/dry-clean)' },
    { key: 'pricing_unit', label: 'Pricing unit (per item / per kg)' },
    { key: 'turnaround_hours', label: 'Turnaround (hours)', type: 'number' },
  ],
  'hair-salon': [
    { key: 'duration_min', label: 'Duration (minutes)', type: 'number' },
    { key: 'stylist', label: 'Stylist' },
    { key: 'gender_scope', label: 'Gender (any/male/female)' },
  ],
  hostel: [
    { key: 'room_type', label: 'Room type (single/shared/suite)' },
    { key: 'capacity', label: 'Capacity', type: 'number' },
    { key: 'gender', label: 'Gender (male/female/mixed)' },
    { key: 'rate_period', label: 'Rate period (semester/month)' },
    { key: 'amenities', label: 'Amenities (comma-separated)' },
  ],
  boutique: [
    { key: 'size', label: 'Size' }, { key: 'color', label: 'Color' },
    { key: 'gender', label: 'Gender' }, { key: 'material', label: 'Material' },
  ],
  'sports-wear': [
    { key: 'size', label: 'Size' }, { key: 'color', label: 'Color' },
    { key: 'gender', label: 'Gender' }, { key: 'sport', label: 'Sport' },
  ],
  provisions: [{ key: 'brand', label: 'Brand' }, { key: 'unit', label: 'Unit (e.g. 500g)' }, { key: 'expiry_date', label: 'Expiry (optional)' }],
  'home-accessories': [{ key: 'brand', label: 'Brand' }, { key: 'model', label: 'Model' }, { key: 'warranty_months', label: 'Warranty (months)', type: 'number' }],
  'student-marketplace': [{ key: 'condition', label: 'Condition (new/used)' }, { key: 'item_type', label: 'Item or service' }],
};

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'] as const;

const ManagerDashboard = () => {
  const { user, loading, profile, hasRole } = useAuth();
  const [store, setStore] = useState<any>(null);
  const [category, setCategory] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [contract, setContract] = useState<{ markup: number; discount: number; discountActive: boolean }>({ markup: 0, discount: 0, discountActive: false });
  const { toast } = useToast();

  const load = async () => {
    if (!user) return;
    const { data: link } = await supabase.from('store_managers').select('store_id').eq('user_id', user.id).maybeSingle();
    if (!link) return;
    const storeId = (link as any).store_id;
    const { data: st } = await supabase.from('stores').select('*, service_categories(*)').eq('id', storeId).maybeSingle();
    setStore(st);
    const cat = (st as any)?.service_categories;
    setCategory(cat);
    const { data: prods } = await supabase.from('products_display').select('*').eq('store_id', storeId);
    const list = (prods as any[]) || [];
    setProducts(list);

    if (cat) {
      const [{ data: m }, { data: d }] = await Promise.all([
        supabase.from('category_markups').select('*').eq('category_id', cat.id).maybeSingle(),
        supabase.from('category_discounts').select('*').eq('category_id', cat.id).maybeSingle(),
      ]);
      setContract({
        markup: Number((m as any)?.markup_pct || 0),
        discount: Number((d as any)?.discount_pct || 0),
        discountActive: !!(d as any)?.is_active,
      });
    }

    const { data: dr } = await supabase.from('delivery_requests').select('*').eq('store_id', storeId);
    setDeliveries((dr as any) || []);

    const ids = list.map((p: any) => p.id);
    if (ids.length) {
      const { data: oi } = await supabase
        .from('order_items')
        .select('*, orders(id, customer_user_id, customer_name, customer_phone, status, created_at, notes)')
        .in('product_id', ids);
      setItems((oi as any) || []);
    } else {
      setItems([]);
    }
  };

  useEffect(() => { if (user) load(); }, [user]);

  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!hasRole('manager')) return <Navigate to="/" replace />;

  const baseOf = (productId: string) => Number(products.find(p => p.id === productId)?.base_price || 0);

  const gross = items.reduce((s, i) => s + Number(i.total_price), 0);
  const storeEarnings = items.reduce((s, i) => s + baseOf(i.product_id) * Number(i.quantity), 0);
  const platformCommission = gross - storeEarnings;
  const unitsSold = items.reduce((s, i) => s + Number(i.quantity), 0);

  const orderMap = new Map<string, any>();
  items.forEach(i => {
    const o = i.orders;
    if (!o) return;
    const cur = orderMap.get(o.id) || { ...o, lines: [] as any[], total: 0 };
    cur.lines.push(i);
    cur.total += Number(i.total_price);
    orderMap.set(o.id, cur);
  });
  const orders = Array.from(orderMap.values()).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const pendingOrders = orders.filter(o => !['completed', 'cancelled'].includes(o.status)).length;
  const lowStock = products.filter(p => Number(p.stock_quantity) <= Number(p.low_stock_threshold ?? 5));
  const deliveryFor = (orderId: string) => deliveries.find(d => d.order_id === orderId);

  const setStatus = async (orderId: string, status: string) => {
    await supabase.from('orders').update({ status: status as any }).eq('id', orderId);
    load();
  };

  const removeProduct = async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) toast({ title: 'Could not remove', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Product removed' }); load(); }
  };

  const Stat = ({ label, value, hint }: { label: string; value: string | number; hint?: string }) => (
    <Card className="p-4 rounded-2xl">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-2xl md:text-3xl font-display">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <h2 className="text-3xl font-display uppercase mb-2">Store Dashboard</h2>
        {store ? (
          <>
            <p className="text-muted-foreground mb-6">
              Managing <strong>{store.name}</strong> under <strong>{category?.name}</strong> · Signed in as {profile?.user_code}
            </p>

            <Tabs defaultValue="overview">
              <TabsList className="flex-wrap h-auto">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="products">Products</TabsTrigger>
                <TabsTrigger value="orders">Orders ({orders.length})</TabsTrigger>
                <TabsTrigger value="sales">Daily Sales</TabsTrigger>
                <TabsTrigger value="reports">Reports</TabsTrigger>
                <TabsTrigger value="payout">Payout</TabsTrigger>
              </TabsList>

              {/* OVERVIEW */}
              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Stat label="Items listed" value={products.length} hint={`${products.filter(p => p.is_active).length} active`} />
                  <Stat label="Units sold" value={unitsSold} />
                  <Stat label="Open orders" value={pendingOrders} />
                  <Stat label="Your earnings" value={formatCurrency(storeEarnings)} hint="At your base prices" />
                </div>
                <Card className="p-4 rounded-2xl">
                  <h3 className="font-display uppercase mb-2">Contract for {category?.name}</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div><div className="text-muted-foreground">Platform markup</div><div className="text-xl font-bold">{contract.markup}%</div></div>
                    <div><div className="text-muted-foreground">Discount</div><div className="text-xl font-bold">{contract.discountActive ? `${contract.discount}%` : 'Off'}</div></div>
                    <div><div className="text-muted-foreground">Commission earned by platform</div><div className="text-xl font-bold">{formatCurrency(platformCommission)}</div></div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">You set the base price. The admin's contract adds the markup and applies any active discount before customers see the price.</p>
                </Card>
                <Card className="p-4 rounded-2xl">
                  <h3 className="font-display uppercase mb-2">Store pickup location</h3>
                  <p className="text-sm text-muted-foreground">{store.location_address || 'Not set yet — ask the admin to set your store location so delivery distances are accurate.'}</p>
                </Card>
                {lowStock.length > 0 && (
                  <Card className="p-4 rounded-2xl border-destructive/40">
                    <h3 className="font-display uppercase mb-2">Low stock</h3>
                    <div className="flex flex-wrap gap-2">
                      {lowStock.map(p => <Badge key={p.id} variant="destructive">{p.name} · {p.stock_quantity}</Badge>)}
                    </div>
                  </Card>
                )}
              </TabsContent>

              {/* PRODUCTS */}
              <TabsContent value="products">
                <Card className="p-4 rounded-2xl">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-display uppercase">Products & Services</h3>
                    <ProductDialog store={store} category={category} onSaved={load} />
                  </div>
                  <Table>
                    <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Base Price</TableHead><TableHead>Customer Price</TableHead><TableHead>Stock</TableHead><TableHead>Active</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {products.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No products yet. Click "+ Add" to create one.</TableCell></TableRow>}
                      {products.map(p => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell>{formatCurrency(Number(p.base_price))}</TableCell>
                          <TableCell className="font-semibold text-primary">{formatCurrency(Number(p.display_price))}</TableCell>
                          <TableCell>{p.stock_quantity}</TableCell>
                          <TableCell><Switch checked={p.is_active} onCheckedChange={async (v) => { await supabase.from('products').update({ is_active: v }).eq('id', p.id); load(); }} /></TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <ProductDialog store={store} category={category} product={p} onSaved={load} />
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button size="icon" variant="ghost" aria-label={`Remove ${p.name}`}><Trash2 className="w-4 h-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Remove {p.name}?</AlertDialogTitle>
                                    <AlertDialogDescription>This permanently removes the listing from your store. Past orders are not affected.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => removeProduct(p.id)}>Remove</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>

              {/* ORDERS */}
              <TabsContent value="orders">
                <Card className="p-4 rounded-2xl">
                  <h3 className="font-display uppercase mb-4">Orders containing your items</h3>
                  <Table>
                    <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead>Your total</TableHead><TableHead>Status</TableHead><TableHead>Delivery</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {orders.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No orders yet.</TableCell></TableRow>}
                      {orders.map(o => {
                        const dr = deliveryFor(o.id);
                        return (
                          <TableRow key={o.id}>
                            <TableCell>
                              <div className="font-medium">{o.customer_name}</div>
                              <div className="text-xs text-muted-foreground">{o.customer_phone}</div>
                            </TableCell>
                            <TableCell className="text-xs">{o.lines.map((l: any) => `${l.quantity}× ${l.product_name}`).join(', ')}</TableCell>
                            <TableCell className="font-semibold">{formatCurrency(o.total)}</TableCell>
                            <TableCell>
                              <Select value={o.status} onValueChange={(v) => setStatus(o.id, v)}>
                                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                                <SelectContent>{ORDER_STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              {dr ? (
                                <div className="text-xs space-y-1">
                                  <Badge variant="secondary">{dr.status}</Badge>
                                  {dr.distance_km && <div>{dr.distance_km} km · {formatCurrency(Number(dr.fare || 0))}</div>}
                                </div>
                              ) : (
                                <RaiseDeliveryDialog store={store} order={o} onSaved={load} />
                              )}
                            </TableCell>
                            <TableCell className="text-xs">{new Date(o.created_at).toLocaleString()}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>

              {/* DAILY SALES */}
              <TabsContent value="sales">
                <DailySales storeId={store.id} userId={user.id} products={products} onChange={load} />
              </TabsContent>

              {/* PAYOUT */}
              <TabsContent value="payout">
                <StorePayoutForm storeId={store.id} storeName={store.name} />
              </TabsContent>


              {/* REPORTS */}
              <TabsContent value="reports" className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Stat label="Gross sales" value={formatCurrency(gross)} hint="What customers paid" />
                  <Stat label="Your earnings" value={formatCurrency(storeEarnings)} hint="Base price × quantity" />
                  <Stat label="Platform commission" value={formatCurrency(platformCommission)} hint={`Contract markup ${contract.markup}%`} />
                  <Stat label="Avg. order value" value={formatCurrency(orders.length ? gross / orders.length : 0)} />
                </div>
                <Card className="p-4 rounded-2xl">
                  <h3 className="font-display uppercase mb-4">Per-item performance</h3>
                  <Table>
                    <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Units</TableHead><TableHead>Gross</TableHead><TableHead>Your earnings</TableHead><TableHead>Commission</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {products.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nothing to report yet.</TableCell></TableRow>}
                      {products.map(p => {
                        const lines = items.filter(i => i.product_id === p.id);
                        const units = lines.reduce((s, i) => s + Number(i.quantity), 0);
                        const g = lines.reduce((s, i) => s + Number(i.total_price), 0);
                        const earn = units * Number(p.base_price);
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{p.name}</TableCell>
                            <TableCell>{units}</TableCell>
                            <TableCell>{formatCurrency(g)}</TableCell>
                            <TableCell className="text-primary font-semibold">{formatCurrency(earn)}</TableCell>
                            <TableCell>{formatCurrency(g - earn)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <Card className="p-8 text-center text-muted-foreground">You are not linked to any store yet. Ask the admin to assign you.</Card>
        )}
      </main>
    </div>
  );
};

const ProductDialog = ({ store, category, product, onSaved }: any) => {
  const editing = !!product;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(product?.name || '');
  const [description, setDescription] = useState(product?.description || '');
  const [basePrice, setBasePrice] = useState(product ? String(product.base_price) : '');
  const [stock, setStock] = useState(product ? String(product.stock_quantity ?? 0) : '');
  const [images, setImages] = useState<string[]>(product?.image_urls?.length ? product.image_urls : (product?.image_url ? [product.image_url] : []));
  const [details, setDetails] = useState<Record<string, any>>(product?.details || {});
  const { toast } = useToast();

  const fields = detailFields[category?.slug] || [];

  const save = async () => {
    if (!name || !basePrice) { toast({ title: 'Name and price required', variant: 'destructive' }); return; }
    const payload = {
      name, description, image_url: images[0] || null, image_urls: images,
      base_price: parseFloat(basePrice),
      stock_quantity: parseInt(stock) || 0,
      details,
    };
    const { error } = editing
      ? await supabase.from('products').update(payload as any).eq('id', product.id)
      : await supabase.from('products').insert({ store_id: store.id, category_id: category.id, ...payload } as any);
    if (error) { toast({ title: 'Failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: editing ? 'Product updated' : 'Product added' });
    setOpen(false);
    if (!editing) { setName(''); setDescription(''); setBasePrice(''); setStock(''); setImages([]); setDetails({}); }
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {editing
          ? <Button size="icon" variant="ghost" aria-label={`Edit ${product.name}`}><Pencil className="w-4 h-4" /></Button>
          : <Button className="rounded-full font-bold">+ Add Product / Service</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editing ? `Edit — ${product.name}` : `New Item — ${category?.name}`}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><Label>Description</Label><Textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Base Price (GH₵)</Label><Input type="number" step="0.01" value={basePrice} onChange={e => setBasePrice(e.target.value)} /></div>
            <div><Label>Stock</Label><Input type="number" value={stock} onChange={e => setStock(e.target.value)} /></div>
          </div>
          <div>
            <Label>Photos (up to 4)</Label>
            <ImageUploader value={images} onChange={setImages} />
          </div>
          {fields.length > 0 && (
            <div className="pt-2 border-t">
              <p className="text-sm font-medium mb-2">{category?.name}-specific details</p>
              <div className="grid grid-cols-2 gap-3">
                {fields.map(f => (
                  <div key={f.key}>
                    <Label className="text-xs">{f.label}</Label>
                    {f.type === 'switch' ? (
                      <div className="pt-2"><Switch checked={!!details[f.key]} onCheckedChange={(v) => setDetails({ ...details, [f.key]: v })} /></div>
                    ) : (
                      <Input type={f.type === 'number' ? 'number' : 'text'} value={details[f.key] ?? ''} onChange={e => setDetails({ ...details, [f.key]: f.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value })} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter><Button onClick={save}>{editing ? 'Save changes' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RaiseDeliveryDialog = ({ store, order, onSaved }: any) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickup, setPickup] = useState<GeoPoint>({
    address: store?.location_address || store?.name || '',
    lat: store?.location_lat ?? null,
    lng: store?.location_lng ?? null,
  });
  const [dropoff, setDropoff] = useState<GeoPoint>(emptyPoint(order?.notes || ''));
  const [vehicle, setVehicle] = useState<'bike' | 'car' | 'truck'>('bike');
  const { toast } = useToast();

  const km = tripDistanceKm(pickup, dropoff);
  const fare = fareFor(km);

  const submit = async () => {
    if (!pickup.address || !dropoff.address) { toast({ title: 'Pickup and drop-off are required', variant: 'destructive' }); return; }
    setSaving(true);
    const { error } = await supabase.from('delivery_requests').insert({
      requester_user_id: order.customer_user_id,
      order_id: order.id,
      store_id: store.id,
      raised_by_manager: true,
      kind: 'delivery',
      vehicle_type: vehicle,
      pickup_address: pickup.address, pickup_lat: pickup.lat, pickup_lng: pickup.lng,
      dropoff_address: dropoff.address, dropoff_lat: dropoff.lat, dropoff_lng: dropoff.lng,
      distance_km: km, fare,
      notes: `Delivery for order from ${order.customer_name}${order.customer_phone ? ` (${order.customer_phone})` : ''}`,
    } as any);
    setSaving(false);
    if (error) { toast({ title: 'Failed to alert admin', description: error.message, variant: 'destructive' }); return; }
    await supabase.from('orders').update({ status: 'out_for_delivery' as any }).eq('id', order.id);
    toast({ title: 'Admin alerted', description: 'A driver will be assigned to this order.' });
    setOpen(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary"><Truck className="w-4 h-4 mr-2" /> Needs delivery</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Request a driver for this order</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <LocationPicker label="Pickup (your store)" value={pickup} onChange={setPickup} />
          <LocationPicker label="Drop-off (customer)" value={dropoff} onChange={setDropoff} placeholder="Hall / hostel / landmark" />
          <div>
            <Label>Vehicle</Label>
            <Select value={vehicle} onValueChange={(v: 'bike' | 'car' | 'truck') => setVehicle(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bike">Bike</SelectItem>
                <SelectItem value="car">Car</SelectItem>
                <SelectItem value="truck">Truck</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-xl border p-3 bg-muted/40 text-sm">
            {km != null
              ? <div className="flex justify-between"><span>{km} km @ {formatCurrency(FARE_PER_KM)}/km</span><strong className="text-primary">{formatCurrency(fare || 0)}</strong></div>
              : <span className="text-muted-foreground text-xs">Pin both locations to bill the customer at {formatCurrency(FARE_PER_KM)} per km.</span>}
          </div>
        </div>
        <DialogFooter><Button onClick={submit} disabled={saving}>{saving ? 'Sending…' : 'Alert admin'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ManagerDashboard;
