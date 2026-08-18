import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, LogOut, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link, useNavigate } from "react-router-dom";

interface HeaderProps {
  showBack?: boolean;
}

export const Header = ({ showBack = false }: HeaderProps) => {
  const { user, profile, roles, signOut, primaryRole } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-gradient-primary text-primary-foreground shadow-lg">
      <div className="container mx-auto px-4 md:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {showBack && (
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-primary-foreground hover:bg-white/10">
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
            )}
            <Link to="/" className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-lg">
                BT
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold leading-tight">Baba Tunde Online Store</h1>
                <p className="text-primary-foreground/80 text-xs md:text-sm">For UBID Students</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {user && profile ? (
              <>
                <div className="hidden sm:flex items-center gap-3 bg-white/10 rounded-lg px-3 py-1.5">
                  <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <div className="font-medium text-sm">{profile.full_name}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="outline" className="bg-white/20 border-white/30 text-primary-foreground text-[10px] font-semibold px-2 py-0">
                        {primaryRole().toUpperCase()}
                      </Badge>
                      <span className="text-primary-foreground/70 text-[10px] font-mono">{profile.user_code}</span>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => signOut().then(() => navigate('/'))} className="bg-white/10 border-white/20 text-primary-foreground hover:bg-white/20">
                  <LogOut className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => navigate('/auth')} className="bg-white/10 border-white/20 text-primary-foreground hover:bg-white/20">
                Sign In
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
