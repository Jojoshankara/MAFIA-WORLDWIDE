import type { OrderStatus } from "../types";

/* ============================================================
   ORDER STATUS WORDING
   The database holds the state; this file decides how to say it.
   Checkout writes `pending` because no payment processor is
   connected yet, so the customer is told exactly that rather
   than being shown a "Paid" that nobody has verified.
   ============================================================ */

const LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid · preparing for dispatch",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function orderStatusLabel(status: OrderStatus | undefined): string {
  return status ? LABELS[status] ?? status : "Awaiting payment";
}
