import { Badge } from "@/components/ui/badge";

export default function StatusBadge({ active }) {
  return <Badge variant={active ? "default" : "secondary"}>{active ? "Active" : "Inactive"}</Badge>;
}