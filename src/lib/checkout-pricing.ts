type CouponTerms = {
  active: boolean;
  percentOff: number | null;
  amountOff: number | null;
  expiresAt: Date | null;
};

export function getCouponDiscount(
  subtotal: number,
  coupon: CouponTerms,
  now = new Date(),
): number | null {
  if (
    !Number.isSafeInteger(subtotal) ||
    subtotal <= 0 ||
    !coupon.active ||
    (coupon.expiresAt !== null && coupon.expiresAt <= now)
  ) {
    return null;
  }

  if (coupon.percentOff !== null && coupon.amountOff === null) {
    if (!Number.isInteger(coupon.percentOff) || coupon.percentOff < 1 || coupon.percentOff > 100) return null;
    const discount = Math.floor((subtotal * coupon.percentOff) / 100);
    return discount > 0 && discount < subtotal ? discount : null;
  }

  if (coupon.amountOff !== null && coupon.percentOff === null) {
    if (!Number.isSafeInteger(coupon.amountOff) || coupon.amountOff <= 0) return null;
    return coupon.amountOff < subtotal ? coupon.amountOff : null;
  }

  return null;
}

export function formatMinorAmount(amount: number) {
  return (amount / 100).toFixed(2);
}
