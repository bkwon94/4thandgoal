export function tradesClosedOfBuild(generatedText) {
  const match = /"tradesClosed":\s*(true|false)\b/.exec(generatedText);
  if (match === null) throw new Error("the generated client values hold no tradesClosed value");
  return match[1] === "true";
}
