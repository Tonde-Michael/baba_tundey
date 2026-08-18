import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PRODUCT_BUCKET, resolveImageUrls } from "@/utils/images";

interface Props {
  /** Storage paths (or external URLs) currently attached to the product. */
  value: string[];
  onChange: (paths: string[]) => void;
  max?: number;
}

export const ImageUploader = ({ value, onChange, max = 4 }: Props) => {
  const [busy, setBusy] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const refreshPreviews = async (paths: string[]) => {
    const map = await resolveImageUrls(paths);
    setPreviews((prev) => ({ ...prev, ...map }));
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = max - value.length;
    if (room <= 0) {
      toast({ title: `Maximum ${max} photos`, variant: "destructive" });
      return;
    }
    const chosen = Array.from(files).slice(0, room);
    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) {
      setBusy(false);
      toast({ title: "Sign in to upload photos", variant: "destructive" });
      return;
    }
    const uploaded: string[] = [];
    for (const file of chosen) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 8 * 1024 * 1024) {
        toast({ title: `${file.name} is larger than 8MB`, variant: "destructive" });
        continue;
      }
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (error) {
        toast({ title: "Upload failed", description: error.message, variant: "destructive" });
        continue;
      }
      uploaded.push(path);
    }
    setBusy(false);
    if (uploaded.length) {
      const next = [...value, ...uploaded].slice(0, max);
      onChange(next);
      refreshPreviews(next);
    }
    if (galleryRef.current) galleryRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  };

  const removeAt = (idx: number) => onChange(value.filter((_, i) => i !== idx));

  const srcFor = (p: string) => (p.startsWith("http") ? p : previews[p] || "");
  if (value.some((p) => !p.startsWith("http") && !previews[p])) refreshPreviews(value);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={busy || value.length >= max} onClick={() => galleryRef.current?.click()}>
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ImagePlus className="w-4 h-4 mr-2" />}
          Choose from device
        </Button>
        <Button type="button" variant="secondary" size="sm" disabled={busy || value.length >= max} onClick={() => cameraRef.current?.click()}>
          <Camera className="w-4 h-4 mr-2" /> Take photo
        </Button>
        <span className="text-xs text-muted-foreground self-center">{value.length}/{max}</span>
      </div>

      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => handleFiles(e.target.files)} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handleFiles(e.target.files)} />

      {value.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {value.map((p, i) => (
            <div key={p + i} className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
              {srcFor(p) ? (
                <img src={srcFor(p)} alt={`Product photo ${i + 1}`} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin" /></div>
              )}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => removeAt(i)}
                className="absolute top-1 right-1 rounded-full bg-background/90 p-1 hover:bg-destructive hover:text-destructive-foreground transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
              {i === 0 && <span className="absolute bottom-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-background/90">Cover</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
