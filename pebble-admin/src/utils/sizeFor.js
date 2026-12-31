/** Longer amounts get a smaller size, so even crores fit on a small phone */
export const sizeFor = (text, [normal, lakh, tenLakh, crore]) => {
  if (text.length <= 7) return normal; // up to ₹99,999
  if (text.length <= 9) return lakh;
  if (text.length <= 11) return tenLakh;
  return crore;
};
