import { Badge } from "@/components/ui/badge";
import { movementInfo } from "@/lib/movements";

export default function MovementBadge({ type }) {
  const info = movementInfo(type);
  return (
    <Badge variant="secondary" className={info.className}>
      {info.label}
    </Badge>
  );
}