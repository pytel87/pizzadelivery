import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  // Header bar colour, like the coloured section bars of the printed menu.
  color: text("color").notNull().default("#bd1620"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    number: smallint("number"),
    // Optional sub-heading inside a category, e.g. "Klasické" / "Oblíbené" pizzas.
    subgroup: text("subgroup"),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    spicy: smallint("spicy").notNull().default(0),
    allergens: text("allergens").notNull().default(""),
    ageRestricted: boolean("age_restricted").notNull().default(false),
    // Hidden products are not shown at all; unavailable ones are shown as "vyprodáno".
    isActive: boolean("is_active").notNull().default(true),
    isAvailable: boolean("is_available").notNull().default(true),
    // Shown in the "Doporučujeme" section on the home page.
    isFeatured: boolean("is_featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    // Empty name = product has a single price and no choice.
    name: text("name").notNull().default(""),
    price: integer("price").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

// One row per weekday, 1 = Monday ... 7 = Sunday. Times are "HH:MM" in Europe/Prague.
export const openingHours = pgTable("opening_hours", {
  weekday: smallint("weekday").primaryKey(),
  isOpen: boolean("is_open").notNull().default(true),
  opensAt: text("opens_at").notNull(),
  closesAt: text("closes_at").notNull(),
  lastOrderAt: text("last_order_at").notNull(),
});

// Overrides for holidays, vacations or shortened days.
export const specialDays = pgTable("special_days", {
  date: text("date").primaryKey(),
  isOpen: boolean("is_open").notNull().default(false),
  opensAt: text("opens_at"),
  closesAt: text("closes_at"),
  lastOrderAt: text("last_order_at"),
  note: text("note").notNull().default(""),
});

export const deliveryAreas = pgTable("delivery_areas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  minOrder: integer("min_order").notNull().default(0),
  fee: integer("fee").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export const orderStatus = pgEnum("order_status", ["new", "accepted", "completed", "cancelled"]);
export const orderMethod = pgEnum("order_method", ["delivery", "pickup"]);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    publicId: text("public_id").notNull().unique(),
    status: orderStatus("status").notNull().default("new"),
    method: orderMethod("method").notNull(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    street: text("street"),
    area: text("area"),
    note: text("note"),
    // "HH:MM" for a scheduled order, null = as soon as possible.
    requestedTime: text("requested_time"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    etaMinutes: integer("eta_minutes"),
    cancelReason: text("cancel_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("orders_created_idx").on(t.createdAt), index("orders_status_idx").on(t.status)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    // Snapshots so the order stays readable when the menu changes.
    productName: text("product_name").notNull(),
    variantName: text("variant_name").notNull().default(""),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type OpeningHours = typeof openingHours.$inferSelect;
export type SpecialDay = typeof specialDays.$inferSelect;
export type DeliveryArea = typeof deliveryAreas.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
