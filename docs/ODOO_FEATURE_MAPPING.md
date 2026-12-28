# Odoo 19.0 to DRIFT eCommerce Feature Mapping

Reference: `odoo/odoo` (branch `19.0`) — `addons/website_sale`, `addons/website`, `addons/portal`, `addons/sale`, `addons/payment`, `addons/stock`, `addons/delivery`.

| Odoo Module | Customer-Facing Feature | Odoo Route / Controller | DRIFT Equivalent Route / API |
|---|---|---|---|
| `website_sale` | Product Catalogue & Filters | `/shop`, `/shop/category/<model>` | `/shop`, `/shop/category/[slug]`, `/shop/brand/[slug]`, `/api/shop/products` |
| `website_sale` | Product Detail & Variants | `/shop/<model>` | `/product/[slug]`, `/api/shop/products/[slug]` |
| `website_sale` | Search & Autocomplete | `/shop/products/autocomplete` | `/shop/search`, `/api/shop/suggestions` |
| `website_sale` | Shopping Cart & Promo Codes | `/shop/cart`, `/shop/cart/update_json` | `/cart`, `/api/cart` |
| `website_sale` | Multi-Step Checkout | `/shop/checkout`, `/shop/address`, `/shop/payment`, `/shop/confirmation` | `/checkout`, `/checkout/confirmation/[orderReference]`, `/api/checkout` |
| `website_sale_wishlist` | Customer Wishlist | `/shop/wishlist` | `/wishlist`, `/my/wishlist` |
| `website_sale_comparison` | Product Comparison | `/shop/compare` | `/compare` |
| `portal` | Customer Portal Home | `/my`, `/my/home` | `/my`, `/my/account`, `/api/my/overview` |
| `sale` | Orders & Quotations | `/my/orders`, `/my/quotes` | `/my/orders`, `/my/orders/[orderId]`, `/my/quotations`, `/api/my/orders` |
| `account` | Invoices & Payments | `/my/invoices` | `/my/invoices`, `/my/invoices/[invoiceId]`, `/my/payments`, `/api/my/invoices`, `/api/my/payments` |
| `stock` / `delivery` | Deliveries & Tracking | `/my/orders` (picking status) | `/my/deliveries`, `/api/my/deliveries` |
| `portal` | Addresses & Profile | `/my/account`, `/my/security` | `/my/addresses`, `/my/profile`, `/my/security`, `/api/my/addresses`, `/api/my/profile` |
