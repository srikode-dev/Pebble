import {
  Banknote, BriefcaseBusiness, HeartPulse, House, Landmark, LayoutGrid, Percent,
  PiggyBank, ReceiptText, ShoppingBag, ShoppingBasket, Smartphone, TrainFront, Undo2, Utensils, Wallet,
} from "lucide-react";

// One place decides how every category and account looks.
// The API only stores the key, for example "food".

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
  daily: { Icon: Landmark, className: "bg-slate", hint: "Income and daily spend" },
  savings: { Icon: PiggyBank, className: "bg-moss", hint: "Money you set aside" },
  cash: { Icon: Wallet, className: "bg-sand", hint: "In your wallet" },
};

export const CATEGORY_ICONS = Object.keys(CATEGORY_LOOKS);

export const categoryLook = (icon) => CATEGORY_LOOKS[icon] || CATEGORY_LOOKS.other;
export const accountLook = (type) => ACCOUNT_LOOKS[type] || ACCOUNT_LOOKS.daily;
