import { Toaster } from "@/components/ui/sonner";

export function ToastProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "bg-card border border-border text-foreground shadow-card-hover",
          title: "text-foreground font-display font-semibold",
          description: "text-muted-foreground",
          success: "border-accent/30",
          error: "border-destructive/30",
        },
      }}
    />
  );
}
