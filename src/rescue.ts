import { supabase } from "./lib/supabase";
export const db = supabase!;
export type Row = Record<string, any>;
export async function checked<T>({
  data,
  error,
}: {
  data: T;
  error: { message: string } | null;
}) {
  if (error) throw Error(error.message);
  return data;
}
export type Run = (fn: () => Promise<string | void>) => void;
export const categories = [
  "COOKED_MEAL",
  "BAKED_GOODS",
  "RAW_PRODUCE",
  "DAIRY",
  "PACKAGED_FOOD",
  "BEVERAGES",
  "MIXED",
  "OTHER",
];
export const factors = [
  "Travel",
  "Capacity",
  "Urgency",
  "Demand",
  "Volunteers",
  "Reliability",
  "Diet",
];
