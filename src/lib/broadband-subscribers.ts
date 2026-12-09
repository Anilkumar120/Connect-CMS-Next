import { z } from "zod";

export const broadbandSubscriberInput = z.object({
  accountNumber: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9_-]+$/),
  customerName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(8).max(32),
  address: z.string().trim().min(3).max(2000),
  planName: z.string().trim().min(1).max(160),
  invoiceNumber: z.string().trim().min(1).max(80),
  amount: z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/).refine((value) => Number(value) > 0),
  dueDate: z.string().refine((value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }),
  period: z.string().trim().max(80),
  isActive: z.boolean(),
});

export type BroadbandSubscriberInput = z.infer<typeof broadbandSubscriberInput>;

export function billingDueDate(value: string) {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}
