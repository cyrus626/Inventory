import { Label } from "@/components/ui/label";

// A label, the input (passed as children), and the error message under it.
export default function FormField({ label, id, error, children }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error.message}</p>}
    </div>
  );
}