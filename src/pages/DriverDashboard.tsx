import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/utils/currency";
import { directionsUrl } from "@/utils/distance";
import { Navigation, MapPin } from "lucide-react";

const DriverDashboard = () => {
  const { user, loading, hasRole, profile } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const { toast } = useToast();

  const load = async () => {
    const { data } = await supabase
      .from('delivery_requests')
      .select('*, orders(id, customer_name, customer_phone, total_amount, status, notes)')
      .or(`status.eq.pending,driver_user_id.eq.${user?.id}`)
      .order('created_at', { ascending: false });
    setRequests((data as any) || []);
  };
  useEffect(() => { if (user) load(); }, [user]);

  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!hasRole('driver')) return <Navigate to="/" replace />;

  const accept = async (id: string) => {
    const { error } = await supabase.from('delivery_requests').update({ status: 'assigned', driver_user_id: user.id }).eq('id', id);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Accepted' }); load(); }
  };
  const setStatus = async (id: string, status: string) => {
    await supabase.from('delivery_requests').update({ status: status as any }).eq('id', id);
    load();
  };

  const mine = requests.filter(r => r.driver_user_id === user.id);
  const available = requests.filter(r => r.status === 'pending' && !r.driver_user_id);

  const Job = ({ r }: { r: any }) => {
    const url = directionsUrl(
      { address: r.pickup_address, lat: r.pickup_lat, lng: r.pickup_lng },
      { address: r.dropoff_address, lat: r.dropoff_lat, lng: r.dropoff_lng },
    );
    return (
      <Card className="p-4 rounded-2xl">
        <div className="flex justify-between items-start gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge>{r.kind}</Badge>
              <Badge variant="outline">{r.vehicle_type}</Badge>
              <Badge variant="secondary">{r.status}</Badge>
              {r.raised_by_manager && <Badge variant="outline">store order</Badge>}
            </div>
            <div className="text-sm flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /><span><strong>Pickup:</strong> {r.pickup_address}</span></div>
            <div className="text-sm flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /><span><strong>Drop-off:</strong> {r.dropoff_address}</span></div>
            {r.orders && (
              <div className="text-xs text-muted-foreground">
                Order for {r.orders.customer_name}{r.orders.customer_phone ? ` · ${r.orders.customer_phone}` : ''} · {formatCurrency(Number(r.orders.total_amount || 0))}
              </div>
            )}
            {(r.distance_km || r.fare) && (
              <div className="text-sm font-semibold">{r.distance_km ? `${r.distance_km} km · ` : ''}{r.fare ? formatCurrency(Number(r.fare)) : ''}</div>
            )}
            {r.notes && <div className="text-sm text-muted-foreground mt-1">{r.notes}</div>}
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" variant="outline" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer"><Navigation className="w-4 h-4 mr-2" /> Get directions</a>
            </Button>
            {r.status === 'pending' && <Button size="sm" onClick={() => accept(r.id)}>Accept</Button>}
            {r.status === 'assigned' && r.driver_user_id === user.id && <Button size="sm" onClick={() => setStatus(r.id, 'in_transit')}>Start</Button>}
            {r.status === 'in_transit' && r.driver_user_id === user.id && <Button size="sm" onClick={() => setStatus(r.id, 'delivered')}>Complete</Button>}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <h2 className="text-3xl font-display uppercase mb-2">Driver Dashboard</h2>
        <p className="text-muted-foreground mb-6">Signed in as {profile?.user_code}</p>
        <Tabs defaultValue="orders">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="orders">My Orders ({mine.length})</TabsTrigger>
            <TabsTrigger value="available">Available ({available.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="grid gap-4">
            {mine.length === 0 && <Card className="p-8 text-center text-muted-foreground">No deliveries assigned to you yet.</Card>}
            {mine.map(r => <Job key={r.id} r={r} />)}
          </TabsContent>
          <TabsContent value="available" className="grid gap-4">
            {available.length === 0 && <Card className="p-8 text-center text-muted-foreground">No open requests right now.</Card>}
            {available.map(r => <Job key={r.id} r={r} />)}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default DriverDashboard;
