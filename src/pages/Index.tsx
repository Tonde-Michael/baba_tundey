import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import Header from "@/components/Header";
import { RequestTransportButton } from "@/components/RequestTransport";
import {
  Utensils, Shirt, Pill, ShoppingBasket, Home, Scissors,
  Dumbbell, Bed, ShoppingCart, LayoutDashboard, Truck, ArrowUpRight,
} from "lucide-react";
import imgFood from "@/assets/cat-food.jpg";
import imgLaundry from "@/assets/cat-laundry.jpg";
import imgPharmacy from "@/assets/cat-pharmacy.jpg";
import imgProvisions from "@/assets/cat-provisions.jpg";
import imgHome from "@/assets/cat-home.jpg";
import imgSalon from "@/assets/cat-salon.jpg";
import imgSports from "@/assets/cat-sports.jpg";
import imgBoutique from "@/assets/cat-boutique.jpg";
import imgHostel from "@/assets/cat-hostel.jpg";
import imgTransport from "@/assets/cat-transport.jpg";
import imgMarketplace from "@/assets/cat-marketplace.jpg";

interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  theme: string | null;
  icon: string | null;
  sort_order: number | null;
}

const iconFor = (slug: string) => {
  const map: Record<string, any> = {
    food: Utensils, laundry: Shirt, pharmacy: Pill, provisions: ShoppingBasket,
    'home-accessories': Home, 'hair-salon': Scissors, 'sports-wear': Dumbbell,
    boutique: Shirt, hostel: Bed,
  };
  return map[slug] || ShoppingBasket;
};

const imageFor = (slug: string) => {
  const map: Record<string, string> = {
    'student-marketplace': imgMarketplace,
    food: imgFood,
    laundry: imgLaundry,
    pharmacy: imgPharmacy,
    provisions: imgProvisions,
    'home-accessories': imgHome,
    'hair-salon': imgSalon,
    'sports-wear': imgSports,
    boutique: imgBoutique,
    hostel: imgHostel,
  };
  return map[slug] || imgProvisions;
};

const tintFor = (slug: string) => {
  const map: Record<string, string> = {
    food: 'from-orange-500/70',
    laundry: 'from-cyan-400/70',
    pharmacy: 'from-emerald-500/70',
    provisions: 'from-amber-400/70',
    'home-accessories': 'from-primary/70',
    'hair-salon': 'from-fuchsia-500/70',
    'sports-wear': 'from-red-500/70',
    boutique: 'from-pink-500/70',
    hostel: 'from-indigo-500/70',
  };
  return map[slug] || 'from-primary/70';
};

const Index = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const { user, hasRole, profile } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from('service_categories').select('*').eq('is_active', true).order('sort_order')
      .then(({ data }) => setCategories((data as any) || []));
  }, []);

  const dashRoute = () => {
    if (hasRole(['admin', 'ceo', 'supervisor'])) return '/admin';
    if (hasRole('manager')) return '/manager';
    if (hasRole('driver')) return '/driver';
    if (hasRole('student_vendor') || (profile?.vendor_status && profile.vendor_status !== 'none')) return '/vendor';
    return null;
  };
  const dr = dashRoute();

  const marquee = ['FOOD', 'LAUNDRY', 'PHARMACY', 'PROVISIONS', 'SALON', 'SPORTSWEAR', 'BOUTIQUE', 'HOSTEL', 'RIDES', 'STUDENT MARKET'];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-hero">
        <div className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-accent/40 blur-3xl animate-float" />
        <div className="container relative mx-auto px-4 md:px-6 py-14 md:py-20">
          <Badge className="bg-accent text-accent-foreground font-bold rounded-full px-4 py-1 animate-pop-in">FOR UBID STUDENTS</Badge>
          <h1 className="mt-4 text-4xl md:text-6xl lg:text-7xl font-display uppercase text-primary-foreground leading-[0.95] animate-fade-in">
            Everything you need.<br />One wild store.
          </h1>
          <p className="mt-4 max-w-xl text-primary-foreground/85 text-base md:text-lg animate-fade-in">
            Food, laundry, pharmacy, provisions, home essentials, salon, sportswear, boutique, hostels and rides — delivered fast on campus.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 animate-fade-in">
            <RequestTransportButton />
            <Button onClick={() => navigate('/cart')} variant="secondary" className="rounded-full font-bold relative">
              <ShoppingCart className="w-4 h-4 mr-2" /> Cart
              {items.length > 0 && <Badge className="ml-2 bg-accent text-accent-foreground">{items.length}</Badge>}
            </Button>
            {dr && (
              <Button onClick={() => navigate(dr)} variant="secondary" className="rounded-full font-bold">
                <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
              </Button>
            )}
            {!user && (
              <Button onClick={() => navigate('/auth')} className="rounded-full font-bold bg-accent text-accent-foreground hover:bg-accent-hover">
                Sign In
              </Button>
            )}
          </div>
        </div>

        {/* Marquee strip */}
        <div className="relative border-t border-primary-foreground/20 bg-foreground/10 py-2 overflow-hidden">
          <div className="flex w-max animate-marquee gap-8 px-4">
            {[...marquee, ...marquee].map((m, i) => (
              <span key={i} className="font-display uppercase text-xs md:text-sm tracking-widest text-primary-foreground/80">
                {m} ✦
              </span>
            ))}
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 md:px-6 py-10">
        <h2 className="text-2xl md:text-3xl font-display uppercase mb-6">Pick your vibe</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((c, i) => {
            const Icon = iconFor(c.slug);
            return (
              <Link key={c.id} to={`/service/${c.slug}`} className="animate-pop-in" style={{ animationDelay: `${i * 60}ms` }}>
                <Card className="group relative overflow-hidden h-52 md:h-64 cursor-pointer border-2 border-transparent hover:border-accent transition-bounce hover:-translate-y-1.5 hover:shadow-glow rounded-3xl">
                  <img
                    src={imageFor(c.slug)}
                    alt={`${c.name} service on Baba Tunde Online Store`}
                    loading="lazy"
                    width={800}
                    height={600}
                    className="tile-image"
                  />
                  <div className={`tile-scrim bg-gradient-to-t ${tintFor(c.slug)} via-foreground/40 to-transparent opacity-80 group-hover:opacity-95`} />
                  <div className="relative h-full p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="grid place-items-center h-10 w-10 rounded-full bg-background/85 backdrop-blur transition-bounce group-hover:rotate-12 group-hover:bg-accent">
                        <Icon className="w-5 h-5 text-foreground" />
                      </span>
                      <span className="grid place-items-center h-10 w-10 rounded-full bg-background/0 text-background opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 group-hover:bg-accent group-hover:text-accent-foreground">
                        <ArrowUpRight className="w-5 h-5" />
                      </span>
                    </div>
                    <div className="translate-y-1 transition-transform duration-500 group-hover:translate-y-0">
                      <h3 className="font-display uppercase text-xl md:text-2xl text-background leading-tight">{c.name}</h3>
                      <p className="text-xs text-background/85 mt-1 line-clamp-2 opacity-0 max-h-0 group-hover:opacity-100 group-hover:max-h-16 transition-all duration-500">
                        {c.description}
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}

          {/* Transport tile */}
          <Card className="group relative overflow-hidden h-52 md:h-64 border-2 border-transparent hover:border-accent transition-bounce hover:-translate-y-1.5 hover:shadow-glow rounded-3xl animate-pop-in">
            <img
              src={imgTransport}
              alt="Transport and delivery riders on campus"
              loading="lazy"
              width={800}
              height={600}
              className="tile-image"
            />
            <div className="tile-scrim bg-gradient-to-t from-emerald-500/70 via-foreground/40 to-transparent opacity-80 group-hover:opacity-95" />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-foreground/90 to-transparent" />
            <div className="relative h-full p-5 flex flex-col justify-between">
              <span className="grid place-items-center h-10 w-10 rounded-full bg-background/85 backdrop-blur transition-bounce group-hover:rotate-12 group-hover:bg-accent">
                <Truck className="w-5 h-5 text-foreground" />
              </span>
              <div>
                <h3 className="font-display uppercase text-xl md:text-2xl text-background leading-tight">Transport & Delivery</h3>
                <p className="text-xs text-background/85 mt-1">Grab a ride or send an item — from anywhere in the app.</p>
                <div className="mt-3"><RequestTransportButton compact /></div>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Index;
