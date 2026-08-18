import { useState } from "react";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/utils/currency";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { RequestTransportButton } from "@/components/RequestTransport";
import { Trash2 } from "lucide-react";

const Cart = () => {
  const { items, remove, setQty, clear, total } = useCart();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [placing, setPlacing] = useState(false);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  const checkout = async () => {
    if (!user || !profile) { navigate('/auth'); return; }
    if (items.length === 0) return;
    setPlacing(true);
    const { data: order, error } = await supabase.from('orders').insert({
      customer_user_id: user.id,
      customer_name: profile.full_name,
      customer_phone: phone || profile.phone,
      total_amount: total,
      notes: address ? `Delivery to: ${address}` : null,
    }).select().single();
    if (error || !order) { toast({ title: 'Order failed', description: error?.message, variant: 'destructive' }); setPlacing(false); return; }
    const oid = (order as any).id;
    const { error: itemsErr } = await supabase.from('order_items').insert(
      items.map(i => ({ order_id: oid, product_id: i.product_id, product_name: i.name, quantity: i.quantity, unit_price: i.unit_price, total_price: i.unit_price * i.quantity }))
    );
    setPlacing(false);
    if (itemsErr) { toast({ title: 'Order created, but items failed', description: itemsErr.message, variant: 'destructive' }); return; }
    toast({ title: 'Order placed!', description: `Total ${formatCurrency(total)}` });
    setLastOrderId(oid);
    clear();
  };

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8 max-w-4xl">
        <h2 className="text-3xl font-bold mb-6">Your Cart</h2>

        {lastOrderId ? (
          <Card className="p-6 space-y-4">
            <h3 className="text-xl font-semibold">Order placed 🎉</h3>
            <p className="text-muted-foreground">Would you like a rider to deliver it?</p>
            <RequestTransportButton orderId={lastOrderId} defaultDropoff={address} />
            <Button variant="outline" onClick={() => navigate('/')}>Continue shopping</Button>
          </Card>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">Your cart is empty. <Button variant="link" onClick={() => navigate('/')}>Browse services</Button></Card>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-3">
              {items.map(i => (
                <Card key={i.product_id} className="p-3 flex items-center gap-3">
                  <div className="w-16 h-16 bg-muted rounded overflow-hidden shrink-0">
                    {i.image_url && <img src={i.image_url} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{i.name}</div>
                    <div className="text-xs text-muted-foreground">{i.store_name}</div>
                    <div className="text-sm font-semibold text-primary">{formatCurrency(i.unit_price)}</div>
                  </div>
                  <Input type="number" min={1} value={i.quantity} onChange={(e) => setQty(i.product_id, parseInt(e.target.value) || 1)} className="w-20" />
                  <Button size="icon" variant="ghost" onClick={() => remove(i.product_id)}><Trash2 className="w-4 h-4" /></Button>
                </Card>
              ))}
            </div>

            <Card className="p-4 space-y-3 h-fit">
              <h3 className="font-semibold">Checkout</h3>
              <div><label className="text-xs">Phone</label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div><label className="text-xs">Delivery address (optional)</label><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Room, hall, hostel…" /></div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t"><span>Total</span><span className="text-primary">{formatCurrency(total)}</span></div>
              <Button className="w-full" onClick={checkout} disabled={placing}>{placing ? 'Placing…' : 'Place Order'}</Button>
              {!user && <p className="text-xs text-muted-foreground text-center">You'll be asked to sign in.</p>}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default Cart;
