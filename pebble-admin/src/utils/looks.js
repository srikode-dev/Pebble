import {
  Banknote, BriefcaseBusiness, HeartPulse, House, Landmark, LayoutGrid, Percent,
  PiggyBank, ReceiptText, ShoppingBag, ShoppingBasket, Smartphone, TrainFront, TrendingUp, Undo2, Utensils, Wallet,
} from "lucide-react";

// One place decides how every category and account looks.
// The API only stores the key, for example "food" or "holding".

const CATEGORY_LOOKS = {
  food: { Icon: Utensils, className: "bg-[#f3d9cb] text-[#7e3410]" },
  groceries: { Icon: ShoppingBasket, className: "bg-[#d3e3d0] text-[#2c5633]" },
  travel: { Icon: TrainFront, className: "bg-[#d5e1ea] text-[#234f70]" },
  bills: { Icon: ReceiptText, className: "bg-[#f0e2c4] text-[#6b4a0b]" },
  shopping: { Icon: ShoppingBag, className: "bg-[#eed7df] text-[#7c2a47]" },
  health: { Icon: HeartPulse, className: "bg-[#f2d5d2] text-[#8a2a22]" },
  recharge: { Icon: Smartphone, className: "bg-[#dedaec] text-[#4b3f83]" },
  home: { Icon: House, className: "bg-[#e3e5e1] text-[#3c433f]" },
  salary: { Icon: Banknote, className: "bg-[#d3e3d0] text-[#2c5633]" },
  freelance: { Icon: BriefcaseBusiness, className: "bg-[#d3e3d0] text-[#2c5633]" },
  refund: { Icon: Undo2, className: "bg-[#d3e3d0] text-[#2c5633]" },
  interest: { Icon: Percent, className: "bg-[#d3e3d0] text-[#2c5633]" },
  other: { Icon: LayoutGrid, className: "bg-[#e3e5e1] text-[#3c433f]" },
};

const ACCOUNT_LOOKS = {
  daily: { Icon: Landmark, className: "bg-slate", label: "Daily spend", hint: "Day-to-day spending" },
  salary: { Icon: Banknote, className: "bg-mint", label: "Salary", hint: "Salary & main inflows" },
  bills: { Icon: ReceiptText, className: "bg-clay", label: "Bills & rent", hint: "Rent & fixed expenses" },
  holding: { Icon: TrendingUp, className: "bg-lilac", label: "Temp holding", hint: "Held until payment date" },
  savings: { Icon: PiggyBank, className: "bg-moss", label: "Savings", hint: "Money you set aside" },
  cash: { Icon: Wallet, className: "bg-sand", label: "Cash", hint: "In your wallet" },
  other: { Icon: LayoutGrid, className: "bg-stone", label: "Other", hint: "Custom account kind" },
};

export const CATEGORY_ICONS = Object.keys(CATEGORY_LOOKS);
export const ACCOUNT_TYPES = ["daily", "salary", "bills", "holding", "savings", "cash"];
export const ACCOUNT_ICONS = Object.keys(ACCOUNT_LOOKS);

export const categoryLook = (icon) => CATEGORY_LOOKS[icon] || CATEGORY_LOOKS.other;
export const accountLook = (type) => ACCOUNT_LOOKS[type] || ACCOUNT_LOOKS.other;

/** Resolves an account's visual look using the user's AccountKind master when available */
export const resolveAccountLook = (type, kinds = []) => {
  const custom = kinds.find((item) => item.key === type);
  if (!custom) return accountLook(type);
  const preset = accountLook(custom.icon);
  return {
    ...preset,
    label: custom.name,
    hint: custom.hint || preset.hint,
  };
};
