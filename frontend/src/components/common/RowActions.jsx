import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function RowActions({ onEdit, onDelete }) {
  return (
    <div className="flex justify-end gap-1">
      {onEdit && (
        <Button variant="ghost" size="icon" onClick={onEdit}>
          <Pencil className="size-4" />
          <span className="sr-only">Edit</span>
        </Button>
      )}
      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
          <span className="sr-only">Delete</span>
        </Button>
      )}
    </div>
  );
}