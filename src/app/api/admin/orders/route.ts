import { getDashboardOrders } from "@/lib/admin-orders";
import { isAdmin } from "@/lib/auth";

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "unauthorized" }, { status: 401 });
  const orders = await getDashboardOrders();
  return Response.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}
