import type { ReactNode } from "react";
import { mount, type MountOptions } from "cypress/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import { CartProvider } from "../../src/context/CartContext";
import "../../src/styles.css";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      mount: typeof mount;
      /** Mounts inside a router and the real Auth/Cart providers, like main.tsx does. */
      mountWithProviders(node: ReactNode, options?: MountOptions & { route?: string }): ReturnType<typeof mount>;
    }
  }
}

Cypress.Commands.add("mount", mount);

Cypress.Commands.add("mountWithProviders", (node: ReactNode, options: MountOptions & { route?: string } = {}) => {
  const { route = "/", ...mountOptions } = options;
  return mount(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>{node}</CartProvider>
      </AuthProvider>
    </MemoryRouter>,
    mountOptions,
  );
});
