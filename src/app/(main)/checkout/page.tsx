
"use client";

import {
  useEffect, 
  useMemo, 
  useState,
  useRef
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ShoppingBag,
  Truck,
  Users,
  Armchair,
  Utensils,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { createClient } from "@/lib/supabase/client";
import type { DeliveryInfo } from "@/types/delivery";
import {
  hasDeliveryErrors,
  validateDeliveryInfo,
} from "@/lib/delivery";
import {
  PriceText,
  AnimatedCount,
} from "@/components/cart/AnimatedValue";

const initialDeliveryInfo: DeliveryInfo = {
  fullName: "",
  phone: "",
  city: "",
  area: "",
  street: "",
  buildingNumber: "",
  apartment: "",
  landmark: "",
  deliveryInstructions: "",
};

export default function CheckoutPage() {
  const { user } = useAuth();

  const {
    cart,
    totalItemCount,
    subtotal,
    fulfillmentType,
    tableId,
    partySize,
  } = useCart();

  const supabase = useMemo(() => createClient(), []);

  const [form, setForm] =
    useState<DeliveryInfo>(initialDeliveryInfo);

  const [errors, setErrors] = useState<
    ReturnType<typeof validateDeliveryInfo>
  >({});

  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);

  const isDelivery = fulfillmentType === "delivery";
  const isPickup = fulfillmentType === "pickup";
  const isDineIn = fulfillmentType === "dine_in";

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function loadProfile() {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user!.id)
        .single();

      if (!cancelled && data) {
        setForm((previous) => ({
          ...previous,
          fullName: data.full_name ?? previous.fullName,
          phone: data.phone ?? previous.phone,
        }));
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [user, supabase]);

  const handleChange = (
    field: keyof DeliveryInfo,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSaved(false);
  };

  const validateContactInformation = (
    normalizedForm: DeliveryInfo
  ) => {
    const result = validateDeliveryInfo(normalizedForm);

    return {
      fullName: result.fullName,
      phone: result.phone,
    };
  };

  const handleBlur = () => {
    const normalizedForm = {
      ...form,
      phone: form.phone.replace(/\s/g, ""),
    };

    if (isDelivery) {
      setErrors(validateDeliveryInfo(normalizedForm));
    } else {
      setErrors(
        validateContactInformation(normalizedForm)
      );
    }
  };

  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);

    let formatted = digits;

    if (digits.length > 3) {
      formatted =
        digits.slice(0, 3) + " " + digits.slice(3);
    }

    if (digits.length > 7) {
      formatted =
        digits.slice(0, 3) +
        " " +
        digits.slice(3, 7) +
        " " +
        digits.slice(7);
    }

    setForm((previous) => ({
      ...previous,
      phone: formatted,
    }));

    setSaved(false);
  };


    const handleSubmit = async(
      event: React.FormEvent<HTMLFormElement>
    ) => {
      event.preventDefault();

      const normalizedForm = {
        ...form,
        phone: form.phone.replace(/\s/g, ""),
      };

      // Validate form fields
      if (isDelivery) {
        const nextErrors = validateDeliveryInfo(normalizedForm);

        setErrors(nextErrors);

        if (hasDeliveryErrors(nextErrors)) {
          return;
        }
      } else {
        const nextErrors = validateContactInformation(normalizedForm);

        setErrors(nextErrors);

        if (nextErrors.fullName || nextErrors.phone) {
          return;
        }
      }

      // Validate dine-in requirements
      if (isDineIn) {
        if (!tableId) {
          return;
        }

        if (partySize <= 0) {
          return;
        }
      }

      // Validation passed
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
      
      const idempotencyKey = idempotencyKeyRef.current;
      const orderPayload = {
        customer_name: form.fullName.trim(),
        customer_phone: form.phone.replace(/\s/g, ""),
        
        fulfillment_type: fulfillmentType,
        
        table_id: isDineIn ? tableId : null,
        party_size: isDineIn ? partySize : null,
        
        delivery_info: isDelivery
        ? {
          city: form.city.trim(),
          area: form.area.trim(),
          street: form.street.trim(),
          buildingNumber: form.buildingNumber.trim(),
          apartment: form.apartment?.trim() ?? "",
          landmark: form.landmark?.trim() ?? "",
          deliveryInstructions: form.deliveryInstructions?.trim() ?? "",
        }
        : null,
        
        items: cart.map((item) => ({
          product_id: item.productId,
            variant_id: item.variantId,
            quantity: item.quantity,
          })),

        idempotency_key: idempotencyKey,
      };
      try {
  setIsSubmitting(true);
  setSubmissionError("");

  const response = await fetch("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orderPayload),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error || "Failed to place your order."
    );
  }

  setSaved(true);

  console.log("Order created:", result.data);
      } catch (error) {
        console.error("Order submission failed:", error);

        setSubmissionError(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setIsSubmitting(false);
      }
      //add empting the cart when order placed add 
  };

  if (cart.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-20">
        <div className="rounded-[1.75rem] border border-dashed border-ink/15 bg-white/60 p-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange/10 text-orange">
            <ShoppingBag size={26} strokeWidth={2.2} />
          </span>

          <h1 className="mt-3 font-display text-lg font-bold text-ink">
            Your cart is empty
          </h1>

          <p className="mt-1 text-xs text-brown/60">
            Add items from the menu before checking out.
          </p>

          <Link
            href="/menu"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-orange px-6 py-3 text-sm font-semibold text-cream transition hover:bg-orange-deep"
          >
            Browse menu
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-deep">
            {isDelivery ? (
              <Truck size={13} strokeWidth={2.5} />
            ) : isPickup ? (
              <ShoppingBag size={13} />
            ) : (
              <Utensils size={13} />
            )}
            Checkout
          </p>

          <h1 className="mt-1 font-display text-3xl font-black tracking-tight text-ink lg:text-4xl">
            {isDelivery ? (
              <>
                Delivery{" "}
                <span className="italic text-orange">
                  Information
                </span>
              </>
            ) : isPickup ? (
              <>
                Pickup{" "}
                <span className="italic text-orange">
                  Information
                </span>
              </>
            ) : (
              <>
                Dine-in{" "}
                <span className="italic text-orange">
                  Information
                </span>
              </>
            )}
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-brown">
            {isDelivery
              ? "Enter your delivery address and contact information."
              : isPickup
                ? "Enter your contact information for order collection."
                : "Confirm your seating and contact information."}
          </p>
        </div>

        <Link
          href="/cart"
          className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition hover:border-orange hover:text-orange"
        >
          <ArrowLeft size={14} strokeWidth={2.5} />
          Back to cart
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* CHECKOUT FORM */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-[1.75rem] border border-ink/10 bg-white p-6 shadow-[0_14px_30px_-22px_rgba(36,23,8,0.35)]"
        >
          {/* CONTACT INFORMATION */}
          <div>
            <h2 className="mb-4 font-display text-base font-bold text-ink">
              Contact information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-full-name"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                >
                  Full name *
                </label>

                <input
                  id="checkout-full-name"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(event) =>
                    handleChange("fullName", event.target.value)
                  }
                  onBlur={handleBlur}
                  className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                />

                {errors.fullName && (
                  <p className="mt-1 text-[11px] font-medium text-tomato">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-phone"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                >
                  Phone number *
                </label>

                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) =>
                    handlePhoneChange(event.target.value)
                  }
                  onBlur={handleBlur}
                  placeholder="010 1234 5678"
                  className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                />

                {errors.phone && (
                  <p className="mt-1 text-[11px] font-medium text-tomato">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* DINE-IN DETAILS */}
          {isDineIn && (
            <div className="rounded-2xl border border-ink/10 bg-cream p-5">
              <div className="mb-4 flex items-center gap-2">
                <Armchair size={18} className="text-orange" />
                <h2 className="font-display text-base font-bold text-ink">
                  Your seating
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brown/60">
                    Selected table
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    {tableId
                      ? `Table ${tableId}`
                      : "No table selected"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brown/60">
                    Party size
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Users size={14} />
                    {partySize} guests
                  </p>
                </div>
              </div>

              {!tableId && (
                <Link
                  href="/table-selection"
                  className="mt-4 inline-flex text-xs font-bold text-orange hover:text-orange-deep"
                >
                  Select a table
                </Link>
              )}
            </div>
          )}

          {/* DELIVERY ADDRESS */}
          {isDelivery && (
            <div>
              <div className="mb-4 flex items-center gap-2">
                <Truck size={18} className="text-orange" />
                <h2 className="font-display text-base font-bold text-ink">
                  Delivery address
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-city"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    City *
                  </label>

                  <input
                    id="checkout-city"
                    type="text"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(event) =>
                      handleChange("city", event.target.value)
                    }
                    onBlur={handleBlur}
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />

                  {errors.city && (
                    <p className="mt-1 text-[11px] font-medium text-tomato">
                      {errors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-area"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Area / neighborhood *
                  </label>

                  <input
                    id="checkout-area"
                    type="text"
                    autoComplete="address-level3"
                    value={form.area}
                    onChange={(event) =>
                      handleChange("area", event.target.value)
                    }
                    onBlur={handleBlur}
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />

                  {errors.area && (
                    <p className="mt-1 text-[11px] font-medium text-tomato">
                      {errors.area}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-street"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Street name *
                  </label>

                  <input
                    id="checkout-street"
                    type="text"
                    autoComplete="street-address"
                    value={form.street}
                    onChange={(event) =>
                      handleChange("street", event.target.value)
                    }
                    onBlur={handleBlur}
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />

                  {errors.street && (
                    <p className="mt-1 text-[11px] font-medium text-tomato">
                      {errors.street}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-building"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Building number *
                  </label>

                  <input
                    id="checkout-building"
                    type="text"
                    value={form.buildingNumber}
                    onChange={(event) =>
                      handleChange("buildingNumber", event.target.value)
                    }
                    onBlur={handleBlur}
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />

                  {errors.buildingNumber && (
                    <p className="mt-1 text-[11px] font-medium text-tomato">
                      {errors.buildingNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-apartment"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Apartment / floor
                  </label>

                  <input
                    id="checkout-apartment"
                    type="text"
                    value={form.apartment ?? ""}
                    onChange={(event) =>
                      handleChange("apartment", event.target.value)
                    }
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-landmark"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Nearby landmark
                  </label>

                  <input
                    id="checkout-landmark"
                    type="text"
                    value={form.landmark ?? ""}
                    onChange={(event) =>
                      handleChange("landmark", event.target.value)
                    }
                    className="h-11 w-full rounded-full border border-ink/10 bg-cream px-4 text-sm text-ink outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/30"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-instructions"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brown"
                  >
                    Delivery instructions
                  </label>

                  <textarea
                    id="checkout-instructions"
                    rows={3}
                    value={form.deliveryInstructions ?? ""}
                    onChange={(event) =>
                      handleChange(
                        "deliveryInstructions",
                        event.target.value
                      )
                    }
                    placeholder="Ring the bell, leave at reception, etc."
                    className="w-full resize-none rounded-2xl border border-ink/10 bg-cream p-3.5 text-xs font-medium text-ink outline-none transition placeholder:text-brown/50 focus:border-orange focus:bg-white focus:ring-2 focus:ring-orange/30"
                  />
                </div>
              </div>
            </div>
          )}

          {submissionError && (
            <div className="rounded-xl border border-tomato/20 bg-tomato/10 p-3 text-sm text-tomato">
              {submissionError}
            </div>
          )}
          {/* ACTIONS */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-ink/10 pt-4">
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition hover:border-orange hover:text-orange"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
              Back to cart
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || (isDineIn && !tableId)}
              className="inline-flex items-center gap-2 rounded-full bg-orange px-6 py-2.5 text-xs font-semibold text-cream shadow-[0_10px_24px_-8px_rgba(242,105,13,0.6)] transition-all hover:-translate-y-0.5 hover:bg-orange-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={15} strokeWidth={2.5} />
              {isSubmitting ? "Placing order..." : "Place Order"}
            </button>
          </div>

        {saved && (
          <div className="rounded-2xl border border-lettuce/20 bg-lettuce/10 p-4 text-sm text-lettuce">
            <p className="font-semibold">
              Order submitted successfully!
            </p>
            <p className="mt-1 text-[11px] text-brown/70">
              Your order is being processed.
            </p>
          </div>
        )}
        </form>

        {/* ORDER SUMMARY */}
        <aside className="space-y-4">
          <div className="sticky top-24 rounded-[1.75rem] border border-ink/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(36,23,8,0.35)]">
            <h2 className="font-display text-base font-bold text-ink">
              Order summary
            </h2>

            <div className="mt-3 rounded-xl bg-cream p-3 text-xs font-semibold text-brown">
              Fulfillment:{" "}
              <span className="font-bold text-ink">
                {isDelivery
                  ? "Delivery"
                  : isPickup
                    ? "Pickup"
                    : "Dine-in"}
              </span>
            </div>

            {isDineIn && (
              <div className="mt-2 rounded-xl bg-cream p-3 text-xs text-brown">
                <p>
                  Table:{" "}
                  <strong className="text-ink">
                    {tableId ?? "Not selected"}
                  </strong>
                </p>
                <p className="mt-1">
                  Party size:{" "}
                  <strong className="text-ink">
                    {partySize} guests
                  </strong>
                </p>
              </div>
            )}

            <div className="mt-4 space-y-2 text-xs font-semibold text-brown">
              <div className="flex justify-between">
                <span>Items</span>
                <span className="text-ink">
                  <AnimatedCount value={totalItemCount} />
                </span>
              </div>

              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-ink">
                  <PriceText value={subtotal} />
                </span>
              </div>

              <div className="flex justify-between border-t border-ink/10 pt-3 text-sm font-bold text-ink">
                <span>Total</span>
                <span className="font-display text-2xl font-bold text-orange">
                  <PriceText value={subtotal} interpolate />
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-ink/10 pt-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate text-brown/70">
                    {item.quantity}x {item.name}
                    {item.variantName
                      ? ` (${item.variantName})`
                      : ""}
                  </span>

                  <span className="font-semibold text-ink">
                    <PriceText
                      value={item.price * item.quantity}
                    />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
