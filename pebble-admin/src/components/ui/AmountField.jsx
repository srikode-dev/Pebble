import Field from "./Field.jsx";

/** A rupee amount such as 2000 or 2,000.50. Turn it into paise with toPaise. */
export default function AmountField(inputProps) {
  return (
    <Field
      inputMode="decimal"
      placeholder="0"
      pattern="[0-9,]*([.][0-9]{1,2})?"
      title="An amount such as 2000 or 2,000.50"
      autoComplete="off"
      className="text-right"
      {...inputProps}
    />
  );
}
