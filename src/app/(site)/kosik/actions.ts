"use server";

import { placeOrder, type PlaceOrderResult } from "@/lib/orders";

export async function submitOrder(input: unknown): Promise<PlaceOrderResult> {
  return placeOrder(input);
}
