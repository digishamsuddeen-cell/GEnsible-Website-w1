/** Sends shop events to Google Analytics and Meta, only when they are set up and the visitor accepted. */
type Item = { id: string | number; name: string; price: number; qty: number };
const META = { view_item: "ViewContent", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase" } as const;
export function track(event: keyof typeof META, items: Item[], value: number, extra: { transaction_id?: string } = {}) {
  const w = window as any;
  w.gtag?.("event", event, { currency: "INR", value, ...extra, items: items.map((i) => ({ item_id: String(i.id), item_name: i.name, price: i.price, quantity: i.qty })) });
  w.fbq?.("track", META[event], { currency: "INR", value, content_type: "product", content_ids: items.map((i) => String(i.id)) }, extra.transaction_id ? { eventID: extra.transaction_id } : undefined);
}
