// Letters and digits that are hard to mix up: no 0/o, 1/l or i
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** A random password that is easy to read out, such as "k7fm-2xqp-hd9r" */
export const makeTemporaryPassword = () => {
  const random = crypto.getRandomValues(new Uint32Array(12));
  const text = Array.from(random, (number) => LETTERS[number % LETTERS.length]).join("");
  return text.match(/.{4}/g).join("-");
};
