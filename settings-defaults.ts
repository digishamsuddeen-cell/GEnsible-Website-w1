export type HeroSlide = { image: string; width: number; height: number; label: string; href: string; tint: string };
export type CollectionCard = { title: string; note: string; image: string; href: string };
export type RailItem = { name: string; note: string; href: string };
export type Settings = {
  brand: { logoUrl: string; announcementOn: boolean; announcement: string; marquee: string };
  hero: { tagline: string; heading: string; description: string; ctaLabel: string; ctaHref: string; slides: HeroSlide[] };
  banner: { on: boolean; wide: boolean; eyebrow: string; heading: string; text: string; image: string; ctaLabel: string; href: string };
  offer: { on: boolean; heading: string; text: string; description: string; image: string; ctaLabel: string; href: string };
  rail: { on: boolean; heading: string; text: string; image: string; wideImage: string; items: RailItem[]; ctaLabel: string; href: string };
  collections: { cards: CollectionCard[] };
  story: { heading: string; body: string; image: string };
  social: { instagram: string; facebook: string; whatsapp: string };
  contact: { email: string; phone: string; address: string; hours: string; legalName: string; gstin: string };
  shipping: { flat: number; freeAbove: number; codEnabled: boolean };
  analytics: { gaId: string; metaPixelId: string };
  sizeChart: { note: string; columns: string[]; rows: string[][] };
  policies: { reviewed: boolean; privacy: string; terms: string; shipping: string; returns: string };
};

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const DEFAULTS: Settings = {
  brand: {
    logoUrl: "",
    announcementOn: false,
    announcement: "",
    marquee: "GENSIBLE — DESIGNED TO STAND OUT — PREMIUM STREETWEAR — EST. 2027",
  },
  hero: {
    tagline: "Streetwear. Redefined.",
    heading: "GENSIBLE",
    description: "Oversized silhouettes carrying the graphics of the coast.",
    ctaLabel: "Discover Collection",
    ctaHref: "/shop",
    slides: [
      { image: "/seed/hero-namma-burgundy-studio.webp", width: 1600, height: 1500, label: "Namma Ooru, Burgundy", href: "/product/namma-ooru-tee?colour=burgundy", tint: "#E9DDD2" },
      { image: "/seed/hero-dakke-navy.webp", width: 1600, height: 1500, label: "Dakke, Navy", href: "/product/dakke-raglan-tee?colour=navy", tint: "#CBD6E2" },
      { image: "/seed/hero-vesha-black.webp", width: 1600, height: 1500, label: "Vesha, Black", href: "/product/vesha-raglan-tee?colour=black", tint: "#E6D3C8" },
      { image: "/seed/hero-barsa-umber-studio.webp", width: 1600, height: 1500, label: "Barsa, Umber", href: "/product/barsa-tee?colour=umber", tint: "#E7E0D8" },
      { image: "/seed/hero-dakke-sand.webp", width: 1600, height: 1500, label: "Dakke, Sand", href: "/product/dakke-raglan-tee?colour=sand", tint: "#E8DDC9" },
      { image: "/seed/hero-namma-cream-studio.webp", width: 1600, height: 1500, label: "Namma Ooru, Cream", href: "/product/namma-ooru-tee?colour=cream", tint: "#DCCBBE" },
      { image: "/seed/hero-vesha-bone.webp", width: 1600, height: 1500, label: "Vesha, Bone", href: "/product/vesha-raglan-tee?colour=bone", tint: "#D9CFC6" },
    ],
  },
  banner: {
    on: true,
    wide: true,
    eyebrow: "Wear the coast.",
    heading: "Namma Mangaluru.",
    text: "30% off on your first purchase",
    image: "/seed/banner-namma-mangaluru.webp",
    ctaLabel: "Shop now",
    href: "/shop",
  },
  offer: {
    on: true,
    heading: "Buy 1 Get 1",
    text: "Two tees. One price.",
    description: "Pick any two oversized tees and pay for one. Pair Namma Ooru with Dakke, mix your colours and sizes, or split the bag with a friend.",
    image: "/seed/offer-buy-1-get-1.webp",
    ctaLabel: "Shop tees",
    href: "/shop?category=oversized-t-shirts",
  },
  rail: {
    on: true,
    heading: "Fresh off the coast",
    text: "Three oversized tees, and where each one comes from.",
    image: "/seed/rail-three-tees.webp",
    wideImage: "/seed/rail-three-tees-wide.webp",
    items: [
      { name: "Namma Ooru", note: "Our town, with the kalasha riding a wave.", href: "/product/namma-ooru-tee?colour=burgundy" },
      { name: "Dakke", note: "The fishing harbour, drawn down both sleeves.", href: "/product/dakke-raglan-tee?colour=navy" },
      { name: "Barsa", note: "First rain, rippling up from the hem.", href: "/product/barsa-tee?colour=umber" },
    ],
    ctaLabel: "Shop all tees",
    href: "/shop?category=oversized-t-shirts",
  },
  collections: {
    cards: [
      { title: "Oversized T-shirts", note: "", image: "/seed/dakke-sand-studio-front.webp", href: "/shop?category=oversized-t-shirts" },
      { title: "Hoodies", note: "", image: "/seed/barsa-umber-studio-back.webp", href: "/shop?category=hoodies" },
      { title: "Accessories", note: "", image: "/seed/vesha-bone-studio-front.webp", href: "/shop?category=accessories" },
    ],
  },
  story: {
    heading: "Drawn from home",
    body: "GENSIBLE starts with things we grew up around: the kalasha on a postage stamp, first rain, the fishing harbour, a painted face under stage light.\n\nWe redraw them as graphics and put them on oversized cuts you can wear every day.",
    image: "/seed/story-folded-stack.webp",
  },
  social: { instagram: "", facebook: "", whatsapp: "" },
  contact: { email: "", phone: "", address: "", hours: "", legalName: "", gstin: "" },
  shipping: { flat: 79, freeAbove: 1999, codEnabled: true },
  analytics: { gaId: "", metaPixelId: "" },
  sizeChart: {
    note: "Garment measurements in inches. Chest is the full way round. The cut is oversized: take your usual size for the intended fit, or one down for a closer one.",
    columns: ["Size", "Chest", "Length", "Shoulder", "Sleeve"],
    rows: [
      ["XS", "40", "27", "19.5", "9"],
      ["S", "42", "28", "20.5", "9.5"],
      ["M", "44", "29", "21.5", "10"],
      ["L", "46", "30", "22.5", "10.5"],
      ["XL", "48", "31", "23.5", "11"],
      ["XXL", "50", "32", "24.5", "11.5"],
    ],
  },
  policies: {
    reviewed: false,
    privacy: `## What we collect
When you place an order we collect your name, mobile number, email address and delivery address, along with the items you bought. If you join the newsletter we collect your email address.

## How we use it
We use these details to take payment, deliver your order, answer your questions and keep the records the law requires. We send marketing email only if you asked for it.

## Who we share it with
We share what is needed with the courier that delivers your order and, if you pay online, with Razorpay, our payment provider. Card, UPI and bank details go straight to Razorpay. We never see or store them. We do not sell personal data.

## Cookies and analytics
Your bag and wishlist are stored in your own browser. Analytics and advertising cookies load only if you accept them.

## Your choices
You can ask us for a copy of your data, a correction, or deletion of anything we are not legally required to keep. Use the details on the contact page.`,
    terms: `## Orders
Placing an order is an offer to buy. We accept it when we confirm the order. If an item turns out to be unavailable or was listed at the wrong price, we will contact you and cancel or correct the order before it ships.

## Prices and payment
Prices are in Indian Rupees and include applicable taxes. Shipping is shown before you pay. You can pay on delivery where offered, or online when that option is shown at checkout.

## Products
Colours can look slightly different from one screen to another. Measurements may vary by up to half an inch.

## Intellectual property
The GENSIBLE name, logo, typeface, graphics and photographs belong to us and may not be reproduced without written permission.

## Law
These terms are governed by the laws of India.`,
    shipping: `## Where we ship
We currently ship within India.

## Charges
Shipping is calculated at checkout from the rates shown there, including any free shipping threshold.

## Dispatch and tracking
We pack your order once it is confirmed. When it ships, you can see the courier and tracking number on the Track order page using your order ID and mobile number.

## Delivery problems
If your parcel arrives damaged or does not arrive, contact us with your order ID and we will put it right.`,
    returns: `## Returns and exchanges
You can ask for a return or a size exchange within 7 days of delivery. The item must be unworn, unwashed and have its tags attached.

## How to start one
Contact us with your order ID and the reason. We will confirm the pickup or the return address.

## Refunds
Once we receive and check the item, we refund online payments to the original payment method. Cash on Delivery orders are refunded by bank transfer or UPI. Original shipping charges are refunded only if the item was faulty or wrong.

## Cancellations
You can cancel any time before the order ships.`,
  },
};
