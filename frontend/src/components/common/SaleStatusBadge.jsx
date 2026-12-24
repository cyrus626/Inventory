import { Badge } from "@/components/ui/badge";

export default function SaleStatusBadge({ status }) {
  if (status === "voided") return <Badge variant="destructive">Voided</Badge>;
  return (
    <Badge
      variant="secondary"
      className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
    >
      Completed
    </Badge>
  );
}