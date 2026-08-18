import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Header from "@/components/Header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";
import { directionsUrl } from "@/utils/distance";
import { Navigation, MapPin } from "lucide-react";
import StoreFinance from "@/components/StoreFinance";
import PayoutAccounts from "@/components/PayoutAccounts";

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'] as const;
const DELIVERY_STATUSES = ['pending', 'assigned', 'in_transit', 'delivered', 'cancelled'] as const;


const AdminDashboard = () => {
  const { user, loading, hasRole } = useAuth();
  const { toast } = useToast();
  const [categories, setCategories] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [markups, setMarkups] = useState<Record<string, number>>({});
  const [discounts, setDiscounts] = useState<Record<string, { pct: number; active: boolean }>>({});
  const [profiles, setProfiles] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [storeManagers, setStoreManagers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);

  const reload = async () => {
    const [c, s, p, o, m, d, pr, ur, sm, dr] = await Promise.all([
      supabase.from('service_categories').select('*').order('sort_order'),
      supabase.from('stores').select('*, service_categories(name)'),
      supabase.from('products_display').select('*').limit(500),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('category_markups').select('*'),
      supabase.from('category_discounts').select('*'),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('*'),
      supabase.from('store_managers').select('*, stores(name)'),
      supabase.from('delivery_requests').select('*, orders(id, customer_name, customer_phone, total_amount, status), stores(name)').order('created_at', { ascending: false }).limit(100),
    ]);
    setCategories((c.data as any) || []);
    setStores((s.data as any) || []);
    setProducts((p.data as any) || []);
    setOrders((o.data as any) || []);
    setProfiles((pr.data as any) || []);
    setUserRoles((ur.data as any) || []);
    setStoreManagers((sm.data as any) || []);
    setDeliveries((dr.data as any) || []);
    const mMap: Record<string, number> = {}; ((m.data as any) || []).forEach((x: any) => mMap[x.category_id] = Number(x.markup_pct));
    setMarkups(mMap);
    const dMap: Record<string, any> = {}; ((d.data as any) || []).forEach((x: any) => dMap[x.category_id] = { pct: Number(x.discount_pct), active: x.is_active });
    setDiscounts(dMap);
  };

  useEffect(() => { if (user) reload(); }, [user]);


  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!hasRole(['admin', 'ceo', 'supervisor'])) return <Navigate to="/" replace />;

  const driverIds = new Set((userRoles || []).filter((r: any) => r.role === 'driver').map((r: any) => r.user_id));
  const drivers = (profiles || []).filter((p: any) => driverIds.has(p.user_id));



  const saveMarkup = async (categoryId: string, pct: number) => {
    const { error } = await supabase.from('category_markups').upsert({ category_id: categoryId, markup_pct: pct });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else toast({ title: 'Markup saved' });
  };
  const saveDiscount = async (categoryId: string, pct: number, active: boolean) => {
    const { error } = await supabase.from('category_discounts').upsert({ category_id: categoryId, discount_pct: pct, is_active: active });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else toast({ title: 'Discount saved' });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <h2 className="text-3xl font-bold mb-6">Admin Dashboard</h2>
        <Tabs defaultValue="overview">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="contracts">Contracts</TabsTrigger>
            <TabsTrigger value="stores">Stores</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
            <TabsTrigger value="finance">Finance</TabsTrigger>
            <TabsTrigger value="payouts">Payouts</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4"><div className="text-xs text-muted-foreground">Categories</div><div className="text-3xl font-bold">{categories.length}</div></Card>
              <Card className="p-4"><div className="text-xs text-muted-foreground">Stores</div><div className="text-3xl font-bold">{stores.length}</div></Card>
              <Card className="p-4"><div className="text-xs text-muted-foreground">Products</div><div className="text-3xl font-bold">{products.length}</div></Card>
              <Card className="p-4"><div className="text-xs text-muted-foreground">Orders</div><div className="text-3xl font-bold">{orders.length}</div></Card>
            </div>
          </TabsContent>

          <TabsContent value="contracts">
            <Card className="p-4">
              <p className="text-sm text-muted-foreground mb-4">Set the markup % added to every product before it appears to customers, and toggle category-wide discounts. Managers only enter the base price.</p>
              <Table>
                <TableHeader><TableRow><TableHead>Category</TableHead><TableHead>Markup %</TableHead><TableHead>Discount %</TableHead><TableHead>Discount active</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {categories.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell><Input type="number" step="0.1" value={markups[c.id] ?? 0} onChange={(e) => setMarkups({ ...markups, [c.id]: parseFloat(e.target.value) || 0 })} className="w-24" /></TableCell>
                      <TableCell><Input type="number" step="0.1" value={discounts[c.id]?.pct ?? 0} onChange={(e) => setDiscounts({ ...discounts, [c.id]: { ...(discounts[c.id] || { active: false }), pct: parseFloat(e.target.value) || 0 } })} className="w-24" /></TableCell>
                      <TableCell><Switch checked={discounts[c.id]?.active || false} onCheckedChange={(v) => setDiscounts({ ...discounts, [c.id]: { ...(discounts[c.id] || { pct: 0 }), active: v } })} /></TableCell>
                      <TableCell><Button size="sm" onClick={async () => { await saveMarkup(c.id, markups[c.id] || 0); await saveDiscount(c.id, discounts[c.id]?.pct || 0, discounts[c.id]?.active || false); reload(); }}>Save</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="stores">
            <StoresTab categories={categories} stores={stores} reload={reload} />
          </TabsContent>

          <TabsContent value="users">
            <UsersTab stores={stores} profiles={profiles} userRoles={userRoles} storeManagers={storeManagers} reload={reload} />
          </TabsContent>

          <TabsContent value="products">
            <Card className="p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Store</TableHead><TableHead>Category</TableHead><TableHead>Base</TableHead><TableHead>Display</TableHead><TableHead>Stock</TableHead></TableRow></TableHeader>
                <TableBody>
                  {products.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>{p.name}</TableCell>
                      <TableCell>{p.store_name}</TableCell>
                      <TableCell>{p.category_name}</TableCell>
                      <TableCell>{formatCurrency(Number(p.base_price))}</TableCell>
                      <TableCell className="font-semibold">{formatCurrency(Number(p.display_price))}</TableCell>
                      <TableCell>{p.stock_quantity}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="orders">
            <Card className="p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                <TableBody>
                  {orders.map(o => (
                    <TableRow key={o.id}>
                      <TableCell>{o.customer_name}</TableCell>
                      <TableCell>{formatCurrency(Number(o.total_amount))}</TableCell>
                      <TableCell>
                        <Select value={o.status} onValueChange={async (v) => {
                          const { error } = await supabase.from('orders').update({ status: v as any }).eq('id', o.id);
                          if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
                          else { toast({ title: 'Order status updated' }); reload(); }
                        }}>
                          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                          <SelectContent>{ORDER_STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{new Date(o.created_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="deliveries">
            <DeliveriesTab deliveries={deliveries} drivers={drivers} reload={reload} />
          </TabsContent>

          <TabsContent value="finance">
            <StoreFinance stores={stores} reload={reload} />
          </TabsContent>

          <TabsContent value="payouts">
            <PayoutAccounts stores={stores} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

const DeliveriesTab = ({ deliveries, drivers, reload }: any) => {
  const { toast } = useToast();

  const assignDriver = async (id: string, driverUserId: string) => {
    const { error } = await supabase.from('delivery_requests')
      .update({ driver_user_id: driverUserId, status: 'assigned' as any }).eq('id', id);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Driver assigned' }); reload(); }
  };

  const setDeliveryStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('delivery_requests').update({ status: status as any }).eq('id', id);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Delivery updated' }); reload(); }
  };

  const setOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase.from('orders').update({ status: status as any }).eq('id', orderId);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Customer order updated' }); reload(); }
  };

  const nameOf = (uid: string) => (drivers || []).find((d: any) => d.user_id === uid)?.full_name;

  if (!deliveries?.length) {
    return <Card className="p-6 text-muted-foreground">No delivery requests yet.</Card>;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Delivery and ride requests raised by customers or store managers. Assign a rider and keep the customer's order status in sync.</p>
      {deliveries.map((r: any) => {
        const url = directionsUrl(
          { address: r.pickup_address, lat: r.pickup_lat, lng: r.pickup_lng },
          { address: r.dropoff_address, lat: r.dropoff_lat, lng: r.dropoff_lng },
        );
        return (
          <Card key={r.id} className="p-4 rounded-2xl">
            <div className="flex justify-between gap-4 flex-wrap">
              <div className="space-y-1 min-w-[240px]">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Badge>{r.kind}</Badge>
                  <Badge variant="outline">{r.vehicle_type}</Badge>
                  <Badge variant="secondary">{r.status}</Badge>
                  {r.stores?.name && <Badge variant="outline">{r.stores.name}</Badge>}
                  {r.raised_by_manager && <Badge variant="outline">store order</Badge>}
                </div>
                <div className="text-sm flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /><span><strong>Pickup:</strong> {r.pickup_address}</span></div>
                <div className="text-sm flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /><span><strong>Drop-off:</strong> {r.dropoff_address}</span></div>
                {r.orders && (
                  <div className="text-xs text-muted-foreground">
                    Order for {r.orders.customer_name}{r.orders.customer_phone ? ` · ${r.orders.customer_phone}` : ''} · {formatCurrency(Number(r.orders.total_amount || 0))} · status: {r.orders.status}
                  </div>
                )}
                {(r.distance_km || r.fare) && (
                  <div className="text-sm font-semibold">{r.distance_km ? `${r.distance_km} km · ` : ''}{r.fare ? formatCurrency(Number(r.fare)) : ''}</div>
                )}
                {r.driver_user_id && <div className="text-xs">Rider: <strong>{nameOf(r.driver_user_id) || '—'}</strong></div>}
                {r.notes && <div className="text-sm text-muted-foreground">{r.notes}</div>}
                <div className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</div>
              </div>

              <div className="flex flex-col gap-2 min-w-[220px]">
                <div>
                  <Label className="text-xs">Assign rider</Label>
                  <Select value={r.driver_user_id ?? ''} onValueChange={(v) => assignDriver(r.id, v)}>
                    <SelectTrigger><SelectValue placeholder={drivers?.length ? 'Pick a rider…' : 'No riders registered'} /></SelectTrigger>
                    <SelectContent>{(drivers || []).map((d: any) => <SelectItem key={d.user_id} value={d.user_id}>{d.user_code} — {d.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Delivery status</Label>
                  <Select value={r.status} onValueChange={(v) => setDeliveryStatus(r.id, v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{DELIVERY_STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {r.orders && (
                  <div>
                    <Label className="text-xs">Customer order status</Label>
                    <Select value={r.orders.status} onValueChange={(v) => setOrderStatus(r.orders.id, v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{ORDER_STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                <Button size="sm" variant="outline" asChild>
                  <a href={url} target="_blank" rel="noopener noreferrer"><Navigation className="w-4 h-4 mr-2" /> Route</a>
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};



const StoresTab = ({ categories, stores, reload }: any) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [catId, setCatId] = useState(''); const [contact, setContact] = useState('');
  const { toast } = useToast();
  const create = async () => {
    if (!name || !slug || !catId) return;
    const { error } = await supabase.from('stores').insert({ name, slug, category_id: catId, contact_phone: contact });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Store created' }); setOpen(false); setName(''); setSlug(''); setCatId(''); setContact(''); reload(); }
  };
  return (
    <Card className="p-4">
      <div className="flex justify-end mb-3">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>+ Add Store</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Store</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
              <div><Label>Slug</Label><Input value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))} /></div>
              <div><Label>Category</Label>
                <Select value={catId} onValueChange={setCatId}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>{categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Contact phone</Label><Input value={contact} onChange={e => setContact(e.target.value)} /></div>
            </div>
            <DialogFooter><Button onClick={create}>Create</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Contact</TableHead><TableHead>Active</TableHead></TableRow></TableHeader>
        <TableBody>{stores.map((s: any) => (
          <TableRow key={s.id}><TableCell>{s.name}</TableCell><TableCell>{s.service_categories?.name}</TableCell><TableCell>{s.contact_phone}</TableCell><TableCell>{s.is_active ? 'Yes' : 'No'}</TableCell></TableRow>
        ))}</TableBody>
      </Table>
    </Card>
  );
};

const ROLE_OPTIONS = ['manager', 'driver', 'cashier', 'supervisor', 'ceo', 'student_vendor', 'customer'] as const;

const UsersTab = ({ stores, profiles, userRoles, storeManagers, reload }: any) => {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState(''); const [phone, setPhone] = useState('');
  const [password, setPassword] = useState(''); const [storeId, setStoreId] = useState('');
  const [role, setRole] = useState<string>('manager');
  const { toast } = useToast();

  const rolesOf = (uid: string) =>
    (userRoles || []).filter((r: any) => r.user_id === uid).map((r: any) => r.role as string);
  const storeOf = (uid: string) =>
    (storeManagers || []).find((sm: any) => sm.user_id === uid);

  const byRole = (wanted: string[]) =>
    (profiles || []).filter((p: any) => {
      const rs = rolesOf(p.user_id);
      return wanted.some(w => rs.includes(w));
    });

  const managers = byRole(['manager']);
  const customers = byRole(['customer']);
  const drivers = byRole(['driver']);
  const staff = byRole(['admin', 'ceo', 'supervisor', 'cashier']);
  const vendors = (profiles || []).filter((p: any) => p.wants_vendor || (p.vendor_status && p.vendor_status !== 'none'));

  const setVendorStatus = async (uid: string, status: 'approved' | 'rejected' | 'pending') => {
    const { error } = await supabase.from('profiles').update({ vendor_status: status } as any).eq('user_id', uid);
    if (error) { toast({ title: 'Failed', description: error.message, variant: 'destructive' }); return; }
    if (status === 'approved') {
      await supabase.from('user_roles').insert({ user_id: uid, role: 'student_vendor' as any });
    } else {
      await supabase.from('user_roles').delete().eq('user_id', uid).eq('role', 'student_vendor' as any);
    }
    toast({ title: `Vendor ${status}` });
    reload();
  };

  const createUser = async () => {
    if (!fullName || !password) return;
    if (role === 'manager' && !storeId) {
      toast({ title: 'Pick a store', description: 'Managers must be assigned to an existing store.', variant: 'destructive' });
      return;
    }
    const { data: code } = await supabase.rpc('next_user_code', { _role: role as any });
    const userCode = code as string;
    const email = `${userCode.toLowerCase()}@babatunde.local`;
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, phone, user_code: userCode, role }, emailRedirectTo: `${window.location.origin}/` },
    });
    if (error || !data.user) { toast({ title: 'Failed', description: error?.message, variant: 'destructive' }); return; }
    if (role === 'manager') {
      await supabase.from('store_managers').insert({ user_id: data.user.id, store_id: storeId });
    }
    if (role === 'student_vendor') {
      await supabase.from('profiles').update({ vendor_status: 'approved', wants_vendor: true, is_student: true } as any).eq('user_id', data.user.id);
    }
    toast({ title: 'User created', description: `Login code: ${userCode}` });
    setOpen(false); setFullName(''); setPhone(''); setPassword(''); setStoreId(''); setRole('manager'); reload();
  };

  const assignStore = async (uid: string, newStoreId: string) => {
    const existing = storeOf(uid);
    if (existing) await supabase.from('store_managers').delete().eq('user_id', uid).eq('store_id', existing.store_id);
    const { error } = await supabase.from('store_managers').insert({ user_id: uid, store_id: newStoreId });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Store assigned' }); reload(); }
  };

  const SimpleTable = ({ rows, empty }: { rows: any[]; empty: string }) => (
    <Table>
      <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Roles</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">{empty}</TableCell></TableRow>}
        {rows.map((p: any) => (
          <TableRow key={p.user_id}>
            <TableCell className="font-mono">{p.user_code}</TableCell>
            <TableCell>{p.full_name}</TableCell>
            <TableCell>{p.phone}</TableCell>
            <TableCell className="flex gap-1 flex-wrap">{rolesOf(p.user_id).map(r => <Badge key={r} variant="secondary">{r}</Badge>)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <p className="text-sm text-muted-foreground">All people in the system — managers, customers, delivery riders and staff. Managers must be attached to an existing store before they can post products.</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="rounded-full font-bold">+ Add User</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create User</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Full Name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} /></div>
              <div><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
              <div><Label>Temporary Password</Label><Input type="password" value={password} onChange={e => setPassword(e.target.value)} /></div>
              <div><Label>Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLE_OPTIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {role === 'manager' && (
                <div><Label>Assign to existing store</Label>
                  <Select value={storeId} onValueChange={setStoreId}>
                    <SelectTrigger><SelectValue placeholder="Select store…" /></SelectTrigger>
                    <SelectContent>{stores.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name} — {s.service_categories?.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter><Button onClick={createUser}>Create</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="managers">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="managers">Managers ({managers.length})</TabsTrigger>
          <TabsTrigger value="customers">Customers ({customers.length})</TabsTrigger>
          <TabsTrigger value="drivers">Delivery Riders ({drivers.length})</TabsTrigger>
          <TabsTrigger value="vendors">Student Vendors ({vendors.length})</TabsTrigger>
          <TabsTrigger value="staff">Staff ({staff.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="managers">
          <Table>
            <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Assigned store</TableHead></TableRow></TableHeader>
            <TableBody>
              {managers.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">No managers yet.</TableCell></TableRow>}
              {managers.map((p: any) => {
                const sm = storeOf(p.user_id);
                return (
                  <TableRow key={p.user_id}>
                    <TableCell className="font-mono">{p.user_code}</TableCell>
                    <TableCell>{p.full_name}</TableCell>
                    <TableCell>{p.phone}</TableCell>
                    <TableCell>
                      <Select value={sm?.store_id ?? ''} onValueChange={(v) => assignStore(p.user_id, v)}>
                        <SelectTrigger className="w-56"><SelectValue placeholder="Unassigned — pick a store" /></SelectTrigger>
                        <SelectContent>{stores.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name} — {s.service_categories?.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="customers"><SimpleTable rows={customers} empty="No customers yet." /></TabsContent>
        <TabsContent value="drivers"><SimpleTable rows={drivers} empty="No delivery riders yet." /></TabsContent>
        <TabsContent value="vendors">
          <p className="text-sm text-muted-foreground mb-3">Students who applied to sell on the Student Marketplace. They can only post listings after you approve them.</p>
          <Table>
            <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Student ID</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>
              {vendors.length === 0 && <TableRow><TableCell colSpan={7} className="text-muted-foreground">No vendor applications yet.</TableCell></TableRow>}
              {vendors.map((p: any) => (
                <TableRow key={p.user_id}>
                  <TableCell className="font-mono">{p.user_code}</TableCell>
                  <TableCell>{p.full_name}</TableCell>
                  <TableCell>{p.student_id || '—'}</TableCell>
                  <TableCell>{p.email || '—'}</TableCell>
                  <TableCell>{p.phone || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={p.vendor_status === 'approved' ? 'default' : p.vendor_status === 'rejected' ? 'destructive' : 'secondary'}>
                      {p.vendor_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    {p.vendor_status !== 'approved' && <Button size="sm" onClick={() => setVendorStatus(p.user_id, 'approved')}>Approve</Button>}
                    {p.vendor_status !== 'rejected' && <Button size="sm" variant="outline" onClick={() => setVendorStatus(p.user_id, 'rejected')}>Reject</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="staff"><SimpleTable rows={staff} empty="No staff yet." /></TabsContent>
      </Tabs>
    </Card>
  );
};


export default AdminDashboard;
