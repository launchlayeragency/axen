import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendOrderReceipt } from "@/lib/email";

type CompletionResult = "PAID" | "ALREADY_PAID" | "NOT_FOUND" | "AMOUNT_MISMATCH" | "INVALID_STATE";

function createLicenseKey() {
  return `AXN-${randomBytes(8).toString("hex").toUpperCase()}-${randomBytes(8).toString("hex").toUpperCase()}-${randomBytes(8).toString("hex").toUpperCase()}`;
}

function encryptLicenseKey(value: string) {
  const secret = process.env.LICENSE_ENCRYPTION_KEY ?? process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("License encryption requires a 32-character LICENSE_ENCRYPTION_KEY or AUTH_SECRET");

  const key = createHash("sha256").update(secret).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}.${cipher.getAuthTag().toString("base64")}.${ciphertext.toString("base64")}`;
}

export function decryptLicenseKey(value: string | null) {
  if (!value) return null;
  const secret = process.env.LICENSE_ENCRYPTION_KEY ?? process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("License decryption requires a 32-character LICENSE_ENCRYPTION_KEY or AUTH_SECRET");
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) throw new Error("Stored license key is malformed");

  const key = createHash("sha256").update(secret).digest();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(encodedIv, "base64"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

export async function completePaidOrder(input: {
  orderId: string;
  provider: string;
  providerEventId?: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
}): Promise<CompletionResult> {
  const result = await prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { id: input.orderId },
      include: { items: { select: { productId: true, quantity: true } } },
    });
    if (!order) return "NOT_FOUND";
    if (order.status === "PAID") return "ALREADY_PAID";
    if (order.status !== "PENDING") return "INVALID_STATE";
    if (order.totalAmount !== input.amount || order.currency !== input.currency.toUpperCase()) {
      return "AMOUNT_MISMATCH";
    }

    const payment = await transaction.payment.findFirst({
      where: { orderId: order.id, provider: input.provider },
      select: { id: true, providerPaymentId: true },
    });
    if (!payment || (payment.providerPaymentId && payment.providerPaymentId !== input.providerPaymentId)) {
      return "INVALID_STATE";
    }

    await transaction.order.update({ where: { id: order.id }, data: { status: "PAID" } });
    await transaction.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        providerEventId: input.providerEventId,
        providerPaymentId: input.providerPaymentId,
      },
    });

    for (const item of order.items) {
      for (let index = 0; index < item.quantity; index += 1) {
        const key = createLicenseKey();
        await transaction.license.create({
          data: {
            keyHash: createHash("sha256").update(key).digest("hex"),
            keyEncrypted: encryptLicenseKey(key),
            keyLastFour: key.slice(-4),
            userId: order.userId,
            productId: item.productId,
          },
        });
      }

      const cart = await transaction.cart.findUnique({
        where: { userId: order.userId },
        select: { id: true },
      });
      if (cart) {
        const cartItem = await transaction.cartItem.findUnique({
          where: { cartId_productId: { cartId: cart.id, productId: item.productId } },
          select: { id: true, quantity: true },
        });
        if (cartItem && cartItem.quantity > item.quantity) {
          await transaction.cartItem.update({
            where: { id: cartItem.id },
            data: { quantity: cartItem.quantity - item.quantity },
          });
        } else if (cartItem) {
          await transaction.cartItem.delete({ where: { id: cartItem.id } });
        }
      }
    }

    await transaction.notification.create({
      data: {
        userId: order.userId,
        title: "Payment confirmed",
        body: `Order ${order.number} is paid. Your licenses and downloads are ready.`,
      },
    });
    return "PAID";
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  if (result === "PAID") {
    const receipt = await prisma.order.findUnique({
      where: { id: input.orderId },
      include: { user: { select: { email: true, name: true } }, items: { include: { product: { select: { name: true } } } } },
    });
    if (receipt) {
      try {
        const status = await sendOrderReceipt({
          email: receipt.user.email,
          customerName: receipt.user.name,
          orderNumber: receipt.number,
          totalAmount: receipt.totalAmount,
          currency: receipt.currency,
          productNames: receipt.items.map((item) => item.product.name),
        });
        if (status === "disabled") console.warn("Receipt email was not sent because RESEND_API_KEY or EMAIL_FROM is not configured");
      } catch (error) {
        console.error("Receipt email delivery failed after payment fulfillment", error);
      }
    }
  }
  return result;
}
