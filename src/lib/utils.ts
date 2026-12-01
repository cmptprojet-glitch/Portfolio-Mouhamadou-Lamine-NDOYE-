export function cn(
  ...inputs: Array<string | number | boolean | null | undefined>
): string {
  return inputs.filter((v): v is string => typeof v === "string" && v.length > 0).join(" ");
}
