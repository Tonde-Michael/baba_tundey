import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/utils/currency";
import { useToast } from "@/hooks/use-toast";
import { RequestTransportButton } from "@/components/RequestTransport";
import ProductGallery from "@/components/ProductGallery";
import { imagesOf, rawImagesOf, resolveImageUrls } from "@/utils/images";
import { ShoppingCart, Plus, Eye } from "lucide-react";

interface Product {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  base_price: number;
  display_price: number;
  discount_pct: number;
  markup_pct: number;
  stock_quantity: number;
  store_name: string;
  store_slug: string;
  category_slug: string;
  category_name: string;
  details: Record<string, unknown> | null;
}

const ServicePage = () => {
  const { slug = '' } = useParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Product | null>(null);
  const { add } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cat } = await supabase.from('service_categories').select('name').eq('slug', slug).maybeSingle();
      setCategoryName((cat as { name?: string } | null)?.name || slug);
      const { data } = await supabase.from('products_display').select('*').eq('category_slug', slug).eq('is_active', true);
      const list = ((data as unknown) as Product[]) || [];
      setProducts(list);
      setImageMap(await resolveImageUrls(list.flatMap(rawImagesOf)));
      setLoading(false);
    })();
  }, [slug]);

  const isFood = slug === 'food';
  const isBoutique = slug === 'boutique' || slug === 'sports-wear';
  const isPharmacy = slug === 'pharmacy';
  const isHostel = slug === 'hostel';
  const isSalon = slug === 'hair-salon';

  const gridClass = isFood
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
    : isHostel
    ? 'grid grid-cols-1 lg:grid-cols-2 gap-6'
    : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';

  const themeBg: Record<string, string> = {
    food: 'bg-gradient-to-b from-orange-50 to-background',
    pharmacy: 'bg-gradient-to-b from-emerald-50 to-background',
    boutique: 'bg-gradient-to-b from-pink-50 to-background',
    'sports-wear': 'bg-gradient-to-b from-slate-100 to-background',
    'hair-salon': 'bg-gradient-to-b from-purple-50 to-background',
    hostel: 'bg-gradient-to-b from-indigo-50 to-background',
    laundry: 'bg-gradient-to-b from-sky-50 to-background',
    provisions: 'bg-gradient-to-b from-amber-50 to-background',
    'home-accessories': 'bg-gradient-to-b from-secondary/50 to-background',
    'student-marketplace': 'bg-gradient-to-b from-accent/20 to-background',
  };

  const addToCart = (p: Product) => {
    add({
      product_id: p.id, name: p.name, unit_price: Number(p.display_price),
      image_url: imagesOf(p, imageMap)[0] || null, store_name: p.store_name, quantity: 1,
    });
    toast({ title: 'Added to cart', description: p.name });
  };

  const detailImages = useMemo(() => (detail ? imagesOf(detail, imageMap) : []), [detail, imageMap]);

  return (
    <div className={`min-h-screen ${themeBg[slug] || 'bg-background'}`}>
      <Header showBack />
      <main className="container mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold">{categoryName}</h2>
            <p className="text-muted-foreground">{products.length} available</p>
          </div>
          <div className="flex gap-2">
            <RequestTransportButton />
            <Link to="/cart"><Button variant="outline"><ShoppingCart className="w-4 h-4 mr-2" /> Cart</Button></Link>
          </div>
        </div>

        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : products.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            No items posted in this category yet. Check back soon.
          </Card>
        ) : (
          <div className={gridClass}>
            {products.map((p) => {
              const imgs = imagesOf(p, imageMap);
              return (
                <Card key={p.id} className="overflow-hidden group">
                  <ProductGallery
                    images={imgs}
                    alt={p.name}
                    thumbnails={false}
                    className={`w-full ${isFood ? 'aspect-[4/3]' : isBoutique ? 'aspect-[3/4]' : 'aspect-square'}`}
                  />
                  <div className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`font-semibold leading-tight ${isFood ? 'text-lg' : 'text-sm'}`}>{p.name}</h3>
                      {p.discount_pct > 0 && <Badge variant="destructive">-{p.discount_pct}%</Badge>}
                    </div>
                    {(isFood || isHostel || isSalon) && p.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground">{p.store_name}</div>
                    {isPharmacy && (p.details as { dosage?: string })?.dosage && <div className="text-xs">Dosage: {(p.details as { dosage?: string }).dosage}</div>}
                    {isHostel && (p.details as { room_type?: string })?.room_type && <div className="text-xs">Room: {(p.details as { room_type?: string; capacity?: number }).room_type} · {(p.details as { capacity?: number })?.capacity || 1} pax</div>}
                    <div className="flex items-center justify-between pt-1 gap-2">
                      <div className="font-bold text-primary">{formatCurrency(Number(p.display_price))}</div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" aria-label={`View details for ${p.name}`} onClick={() => setDetail(p)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" aria-label={`Add ${p.name} to cart`} onClick={() => addToCart(p)}>
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{detail?.name}</DialogTitle></DialogHeader>
          {detail && (
            <div className="space-y-4">
              <ProductGallery images={detailImages} alt={detail.name} className="w-full aspect-[4/3] rounded-xl" />
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-primary">{formatCurrency(Number(detail.display_price))}</div>
                  <div className="text-xs text-muted-foreground">{detail.store_name} · {detail.stock_quantity} in stock</div>
                </div>
                {detail.discount_pct > 0 && <Badge variant="destructive">-{detail.discount_pct}% off</Badge>}
              </div>
              {detail.description && <p className="text-sm text-muted-foreground">{detail.description}</p>}
              {detail.details && Object.keys(detail.details).length > 0 && (
                <div className="grid grid-cols-2 gap-2 text-sm border-t pt-3">
                  {Object.entries(detail.details).map(([k, v]) => (
                    <div key={k}>
                      <div className="text-xs uppercase text-muted-foreground">{k.replace(/_/g, ' ')}</div>
                      <div>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</div>
                    </div>
                  ))}
                </div>
              )}
              <Button className="w-full" onClick={() => { addToCart(detail); setDetail(null); }}>
                <Plus className="w-4 h-4 mr-2" /> Add to cart
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ServicePage;
