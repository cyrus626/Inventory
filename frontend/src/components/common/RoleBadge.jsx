import { Badge } from "@/components/ui/badge";
import { ROLES } from "@/lib/roles";

const variants = { admin: "default", manager: "secondary", staff: "outline", viewer: "outline" };

export default function RoleBadge({ role }) {
  const label = ROLES.find((item) => item.value === role)?.label ?? role;
  return <Badge variant={variants[role] ?? "outline"}>{label}</Badge>;
}