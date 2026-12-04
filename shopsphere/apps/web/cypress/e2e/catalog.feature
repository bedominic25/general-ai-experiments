Feature: Browse the product catalog
  Shoppers can search and filter the catalog without logging in.

  Background:
    Given the catalog has products
    And I am a guest
    And I open the home page

  Scenario: All products are listed with formatted prices
    Then I see 3 products
    And the product "Thermal Trail Jacket" costs "$129.00"

  Scenario: Searching narrows the list
    When I search for "ridge"
    Then I see 1 product
    And I see the product "Ridge Runner Shoes"

  Scenario: Filtering by category
    When I filter by the "outerwear" category
    Then I see 1 product
    And I see the product "Thermal Trail Jacket"

  Scenario: A search with no matches shows a message
    When I search for "snowboard"
    Then I see the message "No products matched your search."

  Scenario: Out-of-stock products can't be added
    Then the "Merino Beanie" add-to-cart button is disabled and reads "Out of stock"

  Scenario: Guests are asked to log in before adding to cart
    When I add "Thermal Trail Jacket" to my cart from the catalog
    Then I see the status "Log in to add items to your cart."

  Scenario: Opening a product shows its details
    When I open the product "Ridge Runner Shoes"
    Then the URL path is "/products/p-shoes"
    And the product detail shows "Ridge Runner Shoes" at "$94.50" with "3 in stock"
