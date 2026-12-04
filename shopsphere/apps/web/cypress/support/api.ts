/// <reference types="cypress" />
// Stubs for the ShopSphere API (REST + GraphQL on localhost:4000), shared by the
// E2E step definitions and the component tests.

export const API = "http://localhost:4000";
export const AUTH_STORAGE_KEY = "shopsphere.auth";

export const testUser = { id: "u-1", email: "sam@example.com", name: "Sam Rivera", role: "customer" };

interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
}

interface CartItem {
  productId: string;
  name: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
}

/** Stubs the GraphQL products query, filtering the fixture the way the API would. */
export function stubCatalog() {
  cy.fixture<{ items: Product[]; categories: string[] }>("products.json").then(({ items, categories }) => {
    cy.intercept("POST", `${API}/graphql`, (req) => {
      const { search, category } = (req.body.variables ?? {}) as { search?: string; category?: string };
      const matches = items.filter(
        (p) =>
          (!search || p.name.toLowerCase().includes(search.toLowerCase())) && (!category || p.category === category),
      );
      req.reply({ data: { products: { items: matches, total: matches.length }, categories } });
    }).as("products");

    for (const p of items) {
      cy.intercept("GET", `${API}/api/products/${p.id}`, p);
    }
  });
}

/**
 * Stubs the cart endpoints with an in-memory cart, so adding, removing and
 * checking out behave like the real API inside one test.
 */
export function stubCart(initial: CartItem[] = []) {
  let items = [...initial];
  const body = () => ({ items, totalCents: items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0) });

  cy.fixture<{ items: Product[] }>("products.json").then(({ items: products }) => {
    cy.intercept("GET", `${API}/api/cart`, (req) => req.reply(body())).as("getCart");

    cy.intercept("POST", `${API}/api/cart`, (req) => {
      const { productId, quantity } = req.body as { productId: string; quantity: number };
      const product = products.find((p) => p.id === productId)!;
      const existing = items.find((i) => i.productId === productId);
      if (existing) {
        existing.quantity += quantity;
      } else {
        items.push({
          productId,
          name: product.name,
          priceCents: product.priceCents,
          imageUrl: product.imageUrl,
          quantity,
        });
      }
      req.reply(body());
    }).as("addToCart");

    cy.intercept("DELETE", `${API}/api/cart/*`, (req) => {
      const productId = req.url.split("/").pop();
      items = items.filter((i) => i.productId !== productId);
      req.reply(body());
    }).as("removeFromCart");

    cy.intercept("POST", `${API}/api/orders`, (req) => {
      const order = { id: "order-1001", totalCents: body().totalCents };
      items = [];
      req.reply(order);
    }).as("placeOrder");
  });
}

/** Seeds localStorage the way AuthProvider persists a session. */
export function seedSession(win: Window) {
  win.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: "test-token", user: testUser }));
}
