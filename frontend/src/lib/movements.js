export const MOVEMENT_TYPES = [
  {
    value: "in",
    label: "Received",
    className: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  },
  {
    value: "out",
    label: "Issued",
    className: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  },
  {
    value: "sale",
    label: "Sale",
    className: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  },
  {
    value: "sale_return",
    label: "Sale return",
    className: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  },
  {
    value: "adjustment",
    label: "Adjustment",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  {
    value: "transfer_out",
    label: "Transfer out",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  },
  {
    value: "transfer_in",
    label: "Transfer in",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  },
];

export const movementInfo = (value) =>
  MOVEMENT_TYPES.find((type) => type.value === value) ?? { label: value, className: "" };