import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/utils/currency";
import { CheckCircle2, Circle } from "lucide-react";

const FLOW = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'] as const;

const MyOrders = () => {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*), delivery_requests(status, distance_km, fare, dropoff_address)')
        .eq('customer_user_id', user.id)
        .order('created_at', { ascending: false });
      setOrders((data as any) || []);
    };
    load();
    const channel = supabase
      .channel('my-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `customer_user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <h2 className="text-3xl font-display uppercase mb-2">My Orders</h2>
        <p className="text-muted-foreground mb-6">Track every order you placed and see exactly where it is.</p>

        <div className="grid gap-4">
          {orders.length === 0 && <Card className="p-8 text-center text-muted-foreground">You have not placed any orders yet.</Card>}
          {orders.map((o) => {
            const cancelled = o.status === 'cancelled';
            const idx = FLOW.indexOf(o.status);
            const delivery = (o.delivery_requests || [])[0];
            return (
              <Card key={o.id} className="p-4 rounded-2xl space-y-3">
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div>
                    <div className="font-semibold">{formatCurrency(Number(o.total_amount))}</div>
                    <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div>
                  </div>
                  <Badge variant={cancelled ? 'destructive' : o.status === 'completed' ? 'default' : 'secondary'}>
                    {String(o.status).replace(/_/g, ' ')}
                  </Badge>
                </div>

                <div className="text-xs text-muted-foreground">
                  {(o.order_items || []).map((i: any) => `${i.quantity}× ${i.product_name}`).join(', ')}
                </div>

                {!cancelled && (
                  <ol className="flex flex-wrap gap-x-4 gap-y-2">
                    {FLOW.map((s, i) => (
                      <li key={s} className={`flex items-center gap-1.5 text-xs ${i <= idx ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                        {i <= idx ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                        {s.replace(/_/g, ' ')}
                      </li>
                    ))}
                  </ol>
                )}

                {delivery && (
                  <div className="text-xs border-t pt-2">
                    Delivery <strong>{String(delivery.status).replace(/_/g, ' ')}</strong>
                    {delivery.distance_km ? ` · ${delivery.distance_km} km · ${formatCurrency(Number(delivery.fare || 0))}` : ''}
                    {delivery.dropoff_address ? ` · to ${delivery.dropoff_address}` : ''}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default MyOrders;
