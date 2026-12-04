import { Before, Given, Then, When, type DataTable } from "@badeball/cypress-cucumber-preprocessor";
import { API, seedSession, stubCart, stubCatalog, testUser } from "../../support/api";

// Per-scenario state, reset before each scenario.
let loggedIn = false;
let lastQuestion = "";

Before(() => {
  loggedIn = false;
  lastQuestion = "";
  // Fallback for the assistant: records calls so "nothing was sent" can be checked.
  // Scenarios that need a real reply register their own stub, which takes priority.
  cy.intercept("POST", `${API}/api/ai/chat`, { statusCode: 500, body: { error: "not stubbed" } }).as("chatFallback");
});

const productCard = (name: string) => cy.contains('[data-testid="product-card"]', name);

// ---------- Setup ----------

Given("the catalog has products", () => stubCatalog());

Given("my cart is empty", () => stubCart());

Given("I am a guest", () => {
  loggedIn = false;
});

Given("I am logged in", () => {
  loggedIn = true;
});

Given("I open the home page", () => {
  cy.visit("/", { onBeforeLoad: (win) => loggedIn && seedSession(win) });
  cy.wait("@products");
  cy.get('[data-testid="product-grid"]').should("be.visible");
});

Given("the login API accepts {string}", (email: string) => {
  cy.intercept("POST", `${API}/api/auth/login`, (req) => {
    expect(req.body.email).to.equal(email);
    req.reply({ token: "test-token", user: testUser });
  }).as("login");
});

Given("the login API rejects every attempt with {string}", (message: string) => {
  cy.intercept("POST", `${API}/api/auth/login`, { statusCode: 401, body: { error: message } }).as("login");
});

Given("checkout fails with {string}", (message: string) => {
  cy.intercept("POST", `${API}/api/orders`, { statusCode: 402, body: { error: message } }).as("placeOrder");
});

Given("the assistant will reply {string} recommending {string}", (reply: string, productName: string) => {
  cy.fixture("products.json").then(({ items }: { items: Array<{ name: string }> }) => {
    const product = items.find((p) => p.name === productName);
    expect(product, `fixture product "${productName}"`).to.exist;
    cy.intercept("POST", `${API}/api/ai/chat`, {
      reply,
      provider: "mock",
      latencyMs: 42,
      retrievedProducts: [product],
    }).as("chat");
  });
});

Given("the assistant API is down", () => {
  cy.intercept("POST", `${API}/api/ai/chat`, { statusCode: 503, body: { error: "upstream unavailable" } }).as("chat");
});

// ---------- Actions ----------

// The search box queries on every keystroke, and React StrictMode fires the
// initial query twice in dev, so "@products" can't tell which request is which.
// Tag only the request carrying the final value, then wait for that one.
function aliasProductsQuery(variable: "search" | "category", value: string, alias: string) {
  cy.intercept("POST", `${API}/graphql`, (req) => {
    if (req.body.variables?.[variable] === value) req.alias = alias;
  });
}

When("I search for {string}", (term: string) => {
  aliasProductsQuery("search", term, "searchQuery");
  cy.get('[data-testid="search-input"]').type(term);
  cy.wait("@searchQuery");
});

When("I filter by the {string} category", (category: string) => {
  aliasProductsQuery("category", category, "categoryQuery");
  cy.get('[data-testid="category-select"]').select(category);
  cy.wait("@categoryQuery");
});

When("I add {string} to my cart from the catalog", (name: string) => {
  productCard(name).find('[data-testid="add-to-cart-button"]').click();
  if (loggedIn) {
    cy.wait("@addToCart");
    cy.get('[data-testid="home-message"]').should("have.text", "Added to cart.");
  }
});

When("I open the product {string}", (name: string) => {
  productCard(name).find('[data-testid="product-card-link"]').click();
});

When("I log in as {string} with password {string}", (email: string, password: string) => {
  cy.visit("/login");
  cy.get('[data-testid="login-email-input"]').type(email);
  cy.get('[data-testid="login-password-input"]').type(password, { log: false });
  cy.get('[data-testid="login-submit-button"]').click();
  cy.wait("@login");
});

When("I reload the page", () => {
  cy.reload();
});

When("I log out", () => {
  cy.get('[data-testid="nav-logout-button"]').click();
});

When("I go to my cart", () => {
  cy.get('[data-testid="nav-cart-link"]').click();
  cy.get('[data-testid="cart-page"]').should("be.visible");
});

When("I remove {string} from my cart", (name: string) => {
  cy.contains('[data-testid="cart-item"]', name).find('[data-testid="cart-item-remove"]').click();
  cy.wait("@removeFromCart");
});

When("I check out", () => {
  cy.get('[data-testid="checkout-button"]').click();
  cy.wait("@placeOrder");
});

When("I ask the assistant {string}", (question: string) => {
  lastQuestion = question;
  cy.get('[data-testid="ai-assistant-toggle"]').click();
  cy.get('[data-testid="ai-assistant-input"]').type(question);
  cy.get('[data-testid="ai-assistant-send"]').click();
});

// ---------- Assertions ----------

Then("I see {int} product(s)", (count: number) => {
  cy.get('[data-testid="product-card"]').should("have.length", count);
});

Then("I see the product {string}", (name: string) => {
  productCard(name).should("be.visible");
});

Then("the product {string} costs {string}", (name: string, price: string) => {
  productCard(name).find('[data-testid="product-card-price"]').should("have.text", price);
});

Then("I see the message {string}", (message: string) => {
  cy.get('[data-testid="no-products-message"]').should("have.text", message);
});

Then("I see the status {string}", (message: string) => {
  cy.get('[data-testid="home-message"]').should("have.text", message);
});

Then("the {string} add-to-cart button is disabled and reads {string}", (name: string, label: string) => {
  productCard(name).find('[data-testid="add-to-cart-button"]').should("be.disabled").and("have.text", label);
});

Then("the URL path is {string}", (path: string) => {
  cy.location("pathname").should("equal", path);
});

Then("the product detail shows {string} at {string} with {string}", (name: string, price: string, stock: string) => {
  cy.get('[data-testid="product-detail-name"]').should("have.text", name);
  cy.get('[data-testid="product-detail-price"]').should("have.text", price);
  cy.get('[data-testid="product-detail-stock"]').should("have.text", stock);
});

Then("I am on the home page", () => {
  cy.location("pathname").should("equal", "/");
  cy.get('[data-testid="home-page"]').should("be.visible");
});

Then("I am still on the login page", () => {
  cy.location("pathname").should("equal", "/login");
  cy.get('[data-testid="login-page"]').should("be.visible");
});

Then("the navbar greets {string}", (name: string) => {
  cy.get('[data-testid="nav-user-name"]').should("have.text", name);
  cy.get('[data-testid="nav-login-link"]').should("not.exist");
});

Then("the navbar shows the {string} and {string} links", (login: string, register: string) => {
  cy.get('[data-testid="nav-login-link"]').should("have.text", login);
  cy.get('[data-testid="nav-register-link"]').should("have.text", register);
  cy.get('[data-testid="nav-user-name"]').should("not.exist");
});

Then("I see the login error {string}", (message: string) => {
  cy.get('[data-testid="login-error"]').should("have.text", message);
});

Then("the navbar cart link reads {string}", (text: string) => {
  cy.get('[data-testid="nav-cart-link"]').should("have.text", text);
});

Then("my cart has these items:", (table: DataTable) => {
  const rows = table.hashes();
  cy.get('[data-testid="cart-item"]').should("have.length", rows.length);
  rows.forEach((row, i) => {
    cy.get('[data-testid="cart-item"]')
      .eq(i)
      .within(() => {
        cy.get('[data-testid="cart-item-name"]').should("have.text", row.name);
        cy.get('[data-testid="cart-item-quantity"]').invoke("text").invoke("trim").should("equal", row.quantity);
        cy.get('[data-testid="cart-item-price"]').invoke("text").invoke("trim").should("equal", row.price);
      });
  });
});

Then("the cart total is {string}", (total: string) => {
  cy.get('[data-testid="cart-total"]').should("have.text", `Total: ${total}`);
});

Then("I see the empty-cart message", () => {
  cy.get('[data-testid="cart-empty-message"]').should("have.text", "Your cart is empty.");
});

Then("the checkout button is disabled", () => {
  cy.get('[data-testid="checkout-button"]').should("be.disabled");
});

Then("I see the order confirmation for order {string} totaling {string}", (orderId: string, total: string) => {
  cy.location("pathname").should("equal", `/checkout/${orderId}`);
  cy.get('[data-testid="checkout-confirmation"]').should("have.text", "Order confirmed");
  cy.get('[data-testid="checkout-order-id"]').should("have.text", `Order ID: ${orderId}`);
  cy.get('[data-testid="checkout-order-total"]').should("have.text", `Total charged: ${total}`);
});

Then("I see the checkout error {string}", (message: string) => {
  cy.get('[data-testid="checkout-error"]').should("have.text", message);
  cy.location("pathname").should("equal", "/cart");
});

Then("my question is shown in the chat", () => {
  cy.get('[data-testid="ai-turn-user"]').should("have.text", lastQuestion);
});

Then("the assistant replies {string}", (reply: string) => {
  cy.wait("@chat").its("request.body.message").should("equal", lastQuestion);
  cy.get('[data-testid="ai-turn-assistant"] p').first().should("have.text", reply);
  cy.get('[data-testid="ai-assistant-loading"]').should("not.exist");
});

Then("the assistant recommends {string}", (label: string) => {
  cy.get('[data-testid="ai-recommended-product"]').should("have.length", 1).and("have.text", label);
});

Then("I see the assistant error {string}", (message: string) => {
  cy.wait("@chat");
  cy.get('[data-testid="ai-assistant-error"]').should("have.text", message);
});

Then("no question was sent to the assistant", () => {
  cy.get('[data-testid="ai-turn-user"]').should("not.exist");
  cy.get("@chatFallback.all").should("have.length", 0);
});
