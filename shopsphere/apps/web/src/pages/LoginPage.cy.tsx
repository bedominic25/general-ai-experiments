import { Route, Routes } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { API, AUTH_STORAGE_KEY, stubCart, testUser } from "../../cypress/support/api";

function mountLogin() {
  cy.mountWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p data-testid="home-route">home</p>} />
    </Routes>,
    { route: "/login" },
  );
}

function fillAndSubmit(email: string, password: string) {
  cy.get('[data-testid="login-email-input"]').type(email);
  cy.get('[data-testid="login-password-input"]').type(password, { log: false });
  cy.get('[data-testid="login-submit-button"]').click();
}

describe("<LoginPage />", () => {
  beforeEach(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    stubCart();
  });

  it("posts the credentials, saves the session, and goes home", () => {
    cy.intercept("POST", `${API}/api/auth/login`, { token: "abc123", user: testUser }).as("login");
    mountLogin();
    fillAndSubmit("sam@example.com", "correct-horse");

    cy.wait("@login").its("request.body").should("deep.equal", { email: "sam@example.com", password: "correct-horse" });
    cy.get('[data-testid="home-route"]').should("be.visible");
    cy.window()
      .its("localStorage")
      .invoke("getItem", AUTH_STORAGE_KEY)
      .then((raw) => JSON.parse(raw as string))
      .should("deep.equal", { token: "abc123", user: testUser });
  });

  it("shows the API's error message and stays on the page", () => {
    cy.intercept("POST", `${API}/api/auth/login`, { statusCode: 401, body: { error: "Invalid email or password" } });
    mountLogin();
    fillAndSubmit("sam@example.com", "nope");
    cy.get('[data-testid="login-error"]').should("have.text", "Invalid email or password");
    cy.get('[data-testid="login-page"]').should("be.visible");
    cy.get('[data-testid="login-submit-button"]').should("be.enabled");
  });

  it("falls back to the HTTP status text when the error body isn't JSON", () => {
    cy.intercept("POST", `${API}/api/auth/login`, { statusCode: 503, body: "upstream down" });
    mountLogin();
    fillAndSubmit("sam@example.com", "whatever");
    cy.get('[data-testid="login-error"]').should("have.text", "Service Unavailable");
  });

  it("disables the button while the request is in flight", () => {
    cy.intercept("POST", `${API}/api/auth/login`, { body: { token: "abc", user: testUser }, delay: 400 }).as("login");
    mountLogin();
    fillAndSubmit("sam@example.com", "correct-horse");
    cy.get('[data-testid="login-submit-button"]').should("be.disabled");
    cy.wait("@login");
  });

  it("doesn't submit while required fields are empty", () => {
    const login = cy.spy().as("loginSpy");
    cy.intercept("POST", `${API}/api/auth/login`, login);
    mountLogin();
    cy.get('[data-testid="login-submit-button"]').click();
    cy.get('[data-testid="login-email-input"]').then(($el) => {
      expect(($el[0] as HTMLInputElement).validity.valueMissing).to.equal(true);
    });
    cy.get("@loginSpy").should("not.have.been.called");
  });
});
