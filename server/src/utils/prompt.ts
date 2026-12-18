import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";

/**
 * Questions in the terminal, for the scripts of src/seed and src/scripts. Reading through the line iterator (rather
 * than rl.question) also works when the answers are piped in, where rl.question drops early lines.
 */
export const createPrompt = () => {
  const rl = createInterface({ input, terminal: false });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question: string) => {
    output.write(question);
    const { value } = await lines.next();
    return typeof value === "string" ? value : "";
  };
  return { ask, close: () => rl.close() };
};
