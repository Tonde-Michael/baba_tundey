import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import LocationPicker from "@/components/LocationPicker";
import { emptyPoint, fareFor, tripDistanceKm, FARE_PER_KM, GeoPoint } from "@/utils/distance";
import { formatCurrency } from "@/utils/currency";

interface Props {
  compact?: boolean;
  orderId?: string;
  defaultDropoff?: string;
}

export const RequestTransportButton = ({ compact, orderId, defaultDropoff }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<'delivery' | 'ride'>('delivery');
  const [vehicle, setVehicle] = useState<'bike' | 'car' | 'truck'>('bike');
  const [pickup, setPickup] = useState<GeoPoint>(emptyPoint());
  const [dropoff, setDropoff] = useState<GeoPoint>(emptyPoint(defaultDropoff || ''));
  const [notes, setNotes] = useState('');
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const km = useMemo(() => tripDistanceKm(pickup, dropoff), [pickup, dropoff]);
  const fare = fareFor(km);

  const submit = async () => {
    if (!user) { navigate('/auth'); return; }
    if (!pickup.address || !dropoff.address) { toast({ title: 'Please provide pickup and drop-off locations', variant: 'destructive' }); return; }
    setLoading(true);
    const { error } = await supabase.from('delivery_requests').insert({
      requester_user_id: user.id,
      order_id: orderId || null,
      kind, vehicle_type: vehicle,
      pickup_address: pickup.address, dropoff_address: dropoff.address,
      pickup_lat: pickup.lat, pickup_lng: pickup.lng,
      dropoff_lat: dropoff.lat, dropoff_lng: dropoff.lng,
      distance_km: km, fare,
      notes,
    });
    setLoading(false);
    if (error) { toast({ title: 'Failed to submit request', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Request submitted', description: fare != null ? `Estimated bill ${formatCurrency(fare)}. A driver will be assigned shortly.` : 'A driver will be assigned shortly.' });
    setOpen(false);
    setPickup(emptyPoint()); setDropoff(emptyPoint(defaultDropoff || '')); setNotes('');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={compact ? 'sm' : 'default'} variant={compact ? 'secondary' : 'default'}>
          <Truck className="w-4 h-4 mr-2" /> {compact ? 'Request' : 'Request Delivery / Ride'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Request Transport</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={kind} onValueChange={(v: 'delivery' | 'ride') => setKind(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="delivery">Item Delivery</SelectItem>
                  <SelectItem value="ride">Passenger Ride</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
          </div>

          <LocationPicker label="Pickup" value={pickup} onChange={setPickup} />
          <LocationPicker label="Drop-off" value={dropoff} onChange={setDropoff} />

          <div className="rounded-xl border p-3 bg-muted/40">
            {km != null ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Estimated trip</div>
                  <div className="font-semibold">{km} km</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Your bill · {formatCurrency(FARE_PER_KM)}/km</div>
                  <div className="text-xl font-bold text-primary">{formatCurrency(fare || 0)}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Pin both locations (search or use your current location) to see the distance and bill at {formatCurrency(FARE_PER_KM)} per km.</p>
            )}
          </div>

          <div><Label>Notes</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={loading}>{loading ? 'Submitting…' : 'Submit Request'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
