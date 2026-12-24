import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { salesApi } from "@/api/sales";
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
import { getErrorMessage } from "@/lib/errors";

const schema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a reason (at least 3 characters)")
    .max(255, "Must be at most 255 characters"),
});

function VoidForm({ sale, onDone }) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: "" } });

  const mutation = useMutation({
    mutationFn: (reason) => salesApi.voidSale(sale.id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success(`Sale ${sale.receipt_number} voided`);
    },
  });

  async function onSubmit(values) {
    setServerError("");
    try {
      await mutation.mutateAsync(values.reason);
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Reason" id="reason" error={errors.reason}>
        <Input id="reason" {...register("reason")} />
      </FormField>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Keep the sale
        </Button>
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? "Voiding..." : "Void sale"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function VoidSaleDialog({ open, onOpenChange, sale }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Void sale {sale.receipt_number}?</DialogTitle>
          <DialogDescription>
            The items go back into stock. The sale stays on record, marked as voided, and no
            longer counts towards revenue or profit. This can't be undone.
          </DialogDescription>
        </DialogHeader>
        <VoidForm sale={sale} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}