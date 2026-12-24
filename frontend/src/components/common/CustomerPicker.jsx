import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronsUpDown, Plus, UserRound } from "lucide-react";
import { useState } from "react";

import { customersApi } from "@/api/customers";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDebounce } from "@/hooks/useDebounce";

// customer: the chosen customer object, or null for a walk-in
export default function CustomerPicker({ customer, onChange, onCreateNew }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const { data, isFetching } = useQuery({
    queryKey: ["customers", "picker", debouncedSearch.trim()],
    queryFn: () =>
      customersApi.list({
        search: debouncedSearch.trim() || undefined,
        is_active: true,
        limit: 20,
      }),
    enabled: open,
    placeholderData: keepPreviousData,
  });

  const customers = data?.items ?? [];

  function choose(next) {
    onChange(next);
    setSearch("");
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">{customer ? customer.name : "Walk-in customer"}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0"
        align="start"
        style={{ width: "var(--radix-popover-trigger-width)" }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search name, phone or email"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>{isFetching ? "Searching..." : "No customers found."}</CommandEmpty>
            <CommandGroup>
              {!search && (
                <CommandItem value="walk-in" onSelect={() => choose(null)}>
                  <UserRound className="size-4" />
                  Walk-in customer
                </CommandItem>
              )}
              {customers.map((item) => (
                <CommandItem key={item.id} value={String(item.id)} onSelect={() => choose(item)}>
                  <span className="truncate">{item.name}</span>
                  {item.phone && (
                    <span className="ml-auto text-xs text-muted-foreground">{item.phone}</span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
            {onCreateNew && (
              <CommandGroup>
                <CommandItem
                  value="new"
                  onSelect={() => {
                    setOpen(false);
                    onCreateNew();
                  }}
                >
                  <Plus className="size-4" />
                  New customer
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}