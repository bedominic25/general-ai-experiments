import { AIAssistantWidget } from "./AIAssistantWidget";
import { API, AUTH_STORAGE_KEY, seedSession, stubCart } from "../../cypress/support/api";

const reply = {
  reply: "The Ridge Runner Shoes have a waterproof upper.",
  provider: "mock",
  latencyMs: 120,
  retrievedProducts: [
    {
      id: "p-shoes",
      name: "Ridge Runner Shoes",
      description: "Grippy trail shoes.",
      category: "footwear",
      priceCents: 9450,
      stock: 3,
      imageUrl: "",
    },
  ],
};

describe("<AIAssistantWidget />", () => {
  beforeEach(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.sessionStorage.clear();
  });

  it("opens and closes the panel", () => {
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-panel"]').should("not.exist");
    cy.get('[data-testid="ai-assistant-toggle"]').should("have.text", "Ask the shopping assistant").click();
    cy.get('[data-testid="ai-assistant-panel"]').should("be.visible");
    cy.get('[data-testid="ai-assistant-toggle"]').should("have.text", "Close assistant").click();
    cy.get('[data-testid="ai-assistant-panel"]').should("not.exist");
  });

  it("shows a loading state, then the reply and recommended products", () => {
    cy.intercept("POST", `${API}/api/ai/chat`, { body: reply, delay: 300 }).as("chat");
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-toggle"]').click();
    cy.get('[data-testid="ai-assistant-input"]').type("waterproof trail shoes?{enter}");

    cy.get('[data-testid="ai-assistant-loading"]').should("be.visible");
    cy.get('[data-testid="ai-assistant-send"]').should("be.disabled");
    cy.get('[data-testid="ai-assistant-input"]').should("have.value", "");

    cy.wait("@chat");
    cy.get('[data-testid="ai-turn-user"]').should("have.text", "waterproof trail shoes?");
    cy.get('[data-testid="ai-turn-assistant"] p').should("have.text", reply.reply);
    cy.get('[data-testid="ai-recommended-product"]').should("have.text", "Ridge Runner Shoes - $94.50");
    cy.get('[data-testid="ai-assistant-loading"]').should("not.exist");
  });

  it("reuses one session id for the whole conversation", () => {
    cy.intercept("POST", `${API}/api/ai/chat`, reply).as("chat");
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-toggle"]').click();

    cy.get('[data-testid="ai-assistant-input"]').type("first{enter}");
    cy.wait("@chat").its("request.body.sessionId").should("be.a", "string").as("firstSessionId");
    cy.get('[data-testid="ai-assistant-input"]').type("second{enter}");
    cy.wait("@chat").then(({ request }) => {
      cy.get<string>("@firstSessionId").should("equal", request.body.sessionId);
    });
    cy.get('[data-testid="ai-turn-user"]').should("have.length", 2);
  });

  it("sends the user's token when logged in", () => {
    stubCart();
    seedSession(window);
    cy.intercept("POST", `${API}/api/ai/chat`, reply).as("chat");
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-toggle"]').click();
    cy.get('[data-testid="ai-assistant-input"]').type("hi{enter}");
    cy.wait("@chat").its("request.headers.authorization").should("equal", "Bearer test-token");
  });

  it("shows an error and lets the user try again", () => {
    cy.intercept("POST", `${API}/api/ai/chat`, { statusCode: 500, body: { error: "boom" } }).as("chatFail");
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-toggle"]').click();
    cy.get('[data-testid="ai-assistant-input"]').type("hello{enter}");
    cy.wait("@chatFail");
    cy.get('[data-testid="ai-assistant-error"]').should(
      "have.text",
      "The shopping assistant is unavailable right now. Please try again.",
    );

    cy.intercept("POST", `${API}/api/ai/chat`, reply).as("chat");
    cy.get('[data-testid="ai-assistant-input"]').type("hello again{enter}");
    cy.wait("@chat");
    cy.get('[data-testid="ai-assistant-error"]').should("not.exist");
    cy.get('[data-testid="ai-turn-assistant"]').should("have.length", 1);
  });

  it("ignores blank messages", () => {
    const chat = cy.spy().as("chatSpy");
    cy.intercept("POST", `${API}/api/ai/chat`, chat);
    cy.mountWithProviders(<AIAssistantWidget />);
    cy.get('[data-testid="ai-assistant-toggle"]').click();
    cy.get('[data-testid="ai-assistant-input"]').type("   {enter}");
    cy.get('[data-testid="ai-turn-user"]').should("not.exist");
    cy.get("@chatSpy").should("not.have.been.called");
  });
});
