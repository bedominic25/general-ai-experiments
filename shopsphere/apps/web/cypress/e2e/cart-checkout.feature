Feature: Cart and checkout
  A logged-in shopper can build a cart, remove items, and place an order.

  Background:
    Given the catalog has products
    And my cart is empty
    And I am logged in

  Scenario: Adding items updates the navbar count and the cart total
    Given I open the home page
    When I add "Thermal Trail Jacket" to my cart from the catalog
    And I add "Ridge Runner Shoes" to my cart from the catalog
    And I add "Ridge Runner Shoes" to my cart from the catalog
    Then the navbar cart link reads "Cart (3)"
    When I go to my cart
    Then my cart has these items:
      | name                 | quantity | price   |
      | Thermal Trail Jacket | x1       | $129.00 |
      | Ridge Runner Shoes   | x2       | $189.00 |
    And the cart total is "$318.00"

  Scenario: Removing an item
    Given I open the home page
    And I add "Thermal Trail Jacket" to my cart from the catalog
    And I go to my cart
    When I remove "Thermal Trail Jacket" from my cart
    Then I see the empty-cart message
    And the checkout button is disabled

  Scenario: Placing an order
    Given I open the home page
    And I add "Ridge Runner Shoes" to my cart from the catalog
    And I go to my cart
    When I check out
    Then I see the order confirmation for order "order-1001" totaling "$94.50"
    And the navbar cart link reads "Cart"

  Scenario: A failed checkout shows the error and keeps the cart
    Given I open the home page
    And I add "Ridge Runner Shoes" to my cart from the catalog
    And I go to my cart
    And checkout fails with "Payment declined"
    When I check out
    Then I see the checkout error "Payment declined"
    And the cart total is "$94.50"
