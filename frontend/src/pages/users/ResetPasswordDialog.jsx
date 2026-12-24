import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { usersApi } from "@/api/users";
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

const schema = z
  .object({
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    confirm: z.string(),
  })
  .refine((values) => values.new_password === values.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });

function ResetForm({ user, onDone }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { new_password: "", confirm: "" },
  });

  const reset = useMutation({
    mutationFn: (password) => usersApi.resetPassword(user.id, password),
    onSuccess: () => toast.success(`Password reset for ${user.full_name}`),
  });

  async function onSubmit(values) {
    setServerError("");
    try {
      await reset.mutateAsync(values.new_password);
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="New password" id="new_password" error={errors.new_password}>
        <Input
          id="new_password"
          type="password"
          autoComplete="new-password"
          {...register("new_password")}
        />
      </FormField>

      <FormField label="Confirm password" id="confirm" error={errors.confirm}>
        <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} />
      </FormField>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Reset password"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function ResetPasswordDialog({ open, onOpenChange, user }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Choose a new password for {user?.full_name} and give it to them in person. Anyone
            already signed in with this account stays signed in until their session expires, which
            is up to an hour.
          </DialogDescription>
        </DialogHeader>
        {user && <ResetForm user={user} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}