import { User, Users } from "lucide-react";
import { playersLabel, type ToolItem } from "@/data/tools";

/** "Main sendiri" or "3-12 pemain" pill for games; renders nothing for other tools. */
export default function PlayersBadge({ item, className = "" }: { item: ToolItem; className?: string }) {
  const label = playersLabel(item);
  if (!label) return null;
  const solo = item.players![1] === 1;
  const Icon = solo ? User : Users;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted ${className}`}>
      <Icon size={12} /> {label}
    </span>
  );
}
