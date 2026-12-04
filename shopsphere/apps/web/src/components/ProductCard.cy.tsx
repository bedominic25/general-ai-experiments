import { MemoryRouter } from "react-router-dom";
import { ProductCard, type ProductSummary } from "./ProductCard";

const jacket: ProductSummary = {
  id: "p-jacket",
  name: "Thermal Trail Jacket",
  description: "Insulated running jacket.",
  category: "outerwear",
  priceCents: 12900,
  stock: 8,
  imageUrl: "/img/jacket.png",
};

function mountCard(product: ProductSummary, onAddToCart?: (id: string) => void) {
  cy.mount(
    <MemoryRouter>
      <ProductCard product={product} onAddToCart={onAddToCart} />
    </MemoryRouter>,
  );
}

describe("<ProductCard />", () => {
  it("shows the name, category, and a dollar price formatted from cents", () => {
    mountCard(jacket);
    cy.get('[data-testid="product-card-name"]').should("have.text", "Thermal Trail Jacket");
    cy.get('[data-testid="product-card"]').should("contain.text", "outerwear");
    cy.get('[data-testid="product-card-price"]').should("have.text", "$129.00");
  });

  it("formats prices with odd cents and under a dollar", () => {
    mountCard({ ...jacket, priceCents: 9450 });
    cy.get('[data-testid="product-card-price"]').should("have.text", "$94.50");
    mountCard({ ...jacket, priceCents: 5 });
    cy.get('[data-testid="product-card-price"]').should("have.text", "$0.05");
  });

  it("links to the product's detail page", () => {
    mountCard(jacket);
    cy.get('[data-testid="product-card-link"]').should("have.attr", "href", "/products/p-jacket");
  });

  it("calls onAddToCart with the product id", () => {
    const onAddToCart = cy.stub().as("onAddToCart");
    mountCard(jacket, onAddToCart);
    cy.get('[data-testid="add-to-cart-button"]').should("have.text", "Add to cart").click();
    cy.get("@onAddToCart").should("have.been.calledOnceWithExactly", "p-jacket");
  });

  it("disables the button and says so when the product is out of stock", () => {
    const onAddToCart = cy.stub().as("onAddToCart");
    mountCard({ ...jacket, stock: 0 }, onAddToCart);
    cy.get('[data-testid="add-to-cart-button"]').should("be.disabled").and("have.text", "Out of stock");
    cy.get('[data-testid="add-to-cart-button"]').click({ force: true });
    cy.get("@onAddToCart").should("not.have.been.called");
  });

  it("hides the add button when no handler is passed", () => {
    mountCard(jacket);
    cy.get('[data-testid="add-to-cart-button"]').should("not.exist");
  });
});
