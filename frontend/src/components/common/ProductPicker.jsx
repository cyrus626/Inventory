import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";

import { productsApi } from "@/api/products";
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
import { cn } from "@/lib/utils";

// value: the product id as a string ("" = nothing chosen)
// onChange(id, product): called with the new id and the full product (or "" and null)
export default function ProductPicker({
  id,
  value,
  onChange,
  allowAll = false,
  placeholder = "Choose a product",
  initialProduct = null,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(initialProduct);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isFetching } = useQuery({
    queryKey: ["products", "picker", debouncedSearch.trim()],
    queryFn: () =>
      productsApi.list({
        search: debouncedSearch.trim() || undefined,
        is_active: true,
        limit: 20,
      }),
    enabled: open, // only ask the server while the list is open
    placeholderData: keepPreviousData,
  });

  const products = data?.items ?? [];

  function choose(product) {
    setSelected(product);
    setSearch("");
    onChange(product ? String(product.id) : "", product);
    setOpen(false);
  }

  let label = allowAll ? "All products" : placeholder;
  if (value) label = selected ? `${selected.name} (${selected.sku})` : "Selected product";

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between font-normal",
            !value && !allowAll && "text-muted-foreground",
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0"
        align="start"
        style={{ width: "var(--radix-popover-trigger-width)" }}
      >
        {/* shouldFilter={false}: the server already filtered, so the list must not filter again */}
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search name, SKU or barcode"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>{isFetching ? "Searching..." : "No products found."}</CommandEmpty>
            <CommandGroup>
              {allowAll && !search && (
                <CommandItem value="all" onSelect={() => choose(null)}>
                  <Check className={cn("size-4", value ? "opacity-0" : "opacity-100")} />
                  All products
                </CommandItem>
              )}
              {products.map((product) => (
                <CommandItem
                  key={product.id}
                  value={String(product.id)}
                  onSelect={() => choose(product)}
                >
                  <Check
                    className={cn(
                      "size-4",
                      value === String(product.id) ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate">{product.name}</span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground">
                    {product.sku}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}