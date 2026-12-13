export type Region = "global" | "india";

// Both digit options are set for INR: some engines throw when only the maximum is lowered.
const FORMAT: Record<Region, Intl.NumberFormat> = {
  global: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }),
  india: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 0 }),
};

/** "$9.99", "$59", "₹1,999" */
export const money = (region: Region, amount: number) => FORMAT[region].format(amount);
