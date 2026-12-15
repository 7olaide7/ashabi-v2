# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People in Osogbo, Osun State, Nigeria, and nearby areas who want fresh Greek yoghurt or a ready-made parfait for breakfast, a snack, their household, or a small gathering. Most arrive on a phone from WhatsApp, Instagram, or a shared link, often on a mobile connection, and want to see what is available, what it costs, and how to order without a long chat.

## Product Purpose

ASHABI_EDIBLES makes small-batch Greek yoghurt and layered parfait in Osogbo and sells directly to local customers. This site exists to make the products legible and the order effortless: browse the three products, build a basket, add optional delivery details, and send a pre-written order to WhatsApp for confirmation.

Success is a visitor understanding the range and prices within the first screen, trusting that the food is made properly and locally, and sending a complete WhatsApp order without needing to ask basic questions first.

## Positioning

A small Osogbo kitchen making thick, unsweetened Greek yoghurt in two household sizes and a parfait layered to order with granola and berries. The ordering model is deliberately simple: no account, no online payment, no checkout maze — the basket is composed on the page and confirmed by a real person on WhatsApp.

## Operating Context

- Mobile-first, WhatsApp-led commerce; the site runs as static files and has no backend.
- Prices: Greek Yoghurt 1 litre ₦10,000; Greek Yoghurt 500 ml ₦4,500; Parfait ₦5,000 per standard cup.
- Contact: WhatsApp +234 703 164 1643; +234 810 089 0686 is the number printed on packs.
- Location: Dada Estate Area, Osogbo, Osun State, Nigeria.
- Delivery and collection options are confirmed per order in chat; payment is arranged after confirmation. No payment is taken on the site.
- Ordering hours: messages are welcome any time; replies happen during the day.
- Larger orders and distributor/retail partnerships are handled by conversation.

## Capabilities and Constraints

- One-page static site built with plain HTML, CSS, and JavaScript. No framework, build step, or runtime dependencies.
- Product cards add to a basket; quantities persist in `localStorage` under `ashabi-cart-v1`; the total updates live.
- The order button composes a WhatsApp message with items, quantities, total, and optional name/address note.
- Optional fields: name, delivery address or note. No payment or personal data is stored by the site.
- FAQ answers are part of the product content and must remain available.
- Product photography is limited to the existing assets: a 1 litre tub, a lifestyle portrait with the tub, and a parfait cup. Do not invent packaging, flavours, stockists, or testimonials.
- Live domain, canonical URL, and absolute social image URLs are not yet known; do not invent them.
- Target: WCAG 2.2 AA for the public ordering experience, with keyboard and reduced-motion support.

## Brand Commitments

- Name: ASHABI_EDIBLES. Slogan: "Goodness for life".
- The existing logo must be preserved: green hand-lettered wordmark with a red "A" and red leaf motif.
- Brand palette centres on deep green, warm cream, and signature red; the logo and product labels are the identity anchor.
- Voice: warm, direct, local, quietly confident, with a light playful touch. No corporate health-food language, no hype, no invented claims.
- The logo file is `assets/images/logo.png` (transparent PNG, 420×178); a WebP copy exists for browsers that support it.

## Evidence on Hand

- Real product and lifestyle photography in `assets/images/` and `assets/images/responsive/`:
  - 1 litre tub on a kitchen counter (`yogurt-1l-800`).
  - Customer holding a tub (`lifestyle-900`, `yogurt-500-800`).
  - Two parfait cups with granola, strawberries, blueberries and kiwi (`hero-900`, `parfait-800`, `parfait-thumb-400`; source `assets/images/product-gallery/500ml-5000naira.png`).
- Existing ordering logic, copy, FAQ content, contact details, and product prices in `index.html` and `assets/js/site.js`.
- No testimonials, sales numbers, certifications, awards, or delivery-time promises are available; do not fabricate them.

## Product Principles

1. Make the food and the price obvious before anything else.
2. Keep ordering human: the site prepares the message, WhatsApp closes the sale.
3. Be proudly local and specific to Osogbo, not a generic "wellness" brand.
4. Use only the truth on hand; confidence comes from craft, not inflated claims.
5. Respect the phone-first, low-bandwidth reality; every decorative choice must earn its weight.

## Accessibility & Inclusion

- Public site should meet WCAG 2.2 AA: contrast, visible focus, keyboard-operable menu and quantity controls, meaningful labels, reduced-motion support, and semantic landmarks.
- Body copy must stay readable at default browser zoom; prices must not rely on colour alone.
