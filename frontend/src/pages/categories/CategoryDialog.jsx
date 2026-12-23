import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { categoriesApi } from "@/api/categories";
import FormField from "@/components/common/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  description: z.string().trim().max(255, "Description must be at most 255 characters"),
});

function CategoryForm({ category, onDone }) {
  const { create, update } = useResourceMutations("categories", categoriesApi, "Category");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
    },
  });

  async function onSubmit(values) {
    setServerError("");
    // An empty box means "no description", which the API stores as null.
    const body = { name: values.name, description: values.description || null };
    try {
      if (category) {
        await update.mutateAsync({ id: category.id, body });
      } else {
        await create.mutateAsync(body);
      }
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Name" id="name" error={errors.name}>
        <Input id="name" {...register("name")} />
      </FormField>

      <FormField label="Description" id="description" error={errors.description}>
        <Textarea id="description" rows={3} {...register("description")} />
      </FormField>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function CategoryDialog({ open, onOpenChange, category }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>Categories group your products.</DialogDescription>
        </DialogHeader>
        {/* The dialog only mounts its content while open, so the form starts fresh every time. */}
        <CategoryForm category={category} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}