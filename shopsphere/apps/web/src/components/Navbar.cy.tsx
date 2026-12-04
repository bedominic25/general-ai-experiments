import { Navbar } from "./Navbar";
import { AUTH_STORAGE_KEY, seedSession, stubCart } from "../../cypress/support/api";

// Mounted inside the real AuthProvider and CartProvider, so these tests cover
// the providers' hooks and state as well as the markup.
describe("<Navbar />", () => {
  beforeEach(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  });

  it("shows guest links when nobody is logged in", () => {
    cy.mountWithProviders(<Navbar />);
    cy.get('[data-testid="nav-login-link"]').should("have.attr", "href", "/login");
    cy.get('[data-testid="nav-register-link"]').should("have.attr", "href", "/register");
    cy.get('[data-testid="nav-cart-link"]').should("have.text", "Cart");
    cy.get('[data-testid="nav-user-name"]').should("not.exist");
  });

  it("restores a saved session and shows the user's name", () => {
    stubCart();
    seedSession(window);
    cy.mountWithProviders(<Navbar />);
    cy.get('[data-testid="nav-user-name"]').should("have.text", "Sam Rivera");
    cy.get('[data-testid="nav-login-link"]').should("not.exist");
  });

  it("sums item quantities in the cart count", () => {
    stubCart([
      { productId: "p-jacket", name: "Thermal Trail Jacket", priceCents: 12900, imageUrl: "", quantity: 1 },
      { productId: "p-shoes", name: "Ridge Runner Shoes", priceCents: 9450, imageUrl: "", quantity: 2 },
    ]);
    seedSession(window);
    cy.mountWithProviders(<Navbar />);
    cy.wait("@getCart").its("request.headers.authorization").should("equal", "Bearer test-token");
    cy.get('[data-testid="nav-cart-link"]').should("have.text", "Cart (3)");
  });

  it("clears the session and the cart count on logout", () => {
    stubCart([{ productId: "p-shoes", name: "Ridge Runner Shoes", priceCents: 9450, imageUrl: "", quantity: 1 }]);
    seedSession(window);
    cy.mountWithProviders(<Navbar />);
    cy.get('[data-testid="nav-cart-link"]').should("have.text", "Cart (1)");

    cy.get('[data-testid="nav-logout-button"]').click();

    cy.get('[data-testid="nav-login-link"]').should("be.visible");
    cy.get('[data-testid="nav-cart-link"]').should("have.text", "Cart");
    cy.window().its("localStorage").invoke("getItem", AUTH_STORAGE_KEY).should("be.null");
  });

  it("drops a corrupted saved session instead of crashing", () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, "{not json");
    cy.mountWithProviders(<Navbar />);
    cy.get('[data-testid="nav-login-link"]').should("be.visible");
    cy.window().its("localStorage").invoke("getItem", AUTH_STORAGE_KEY).should("be.null");
  });
});
