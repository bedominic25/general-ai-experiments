Feature: Log in and log out
  The navbar reflects who is logged in, and the session survives a reload.

  Background:
    Given the catalog has products
    And my cart is empty

  Scenario: Logging in with valid credentials
    Given the login API accepts "sam@example.com"
    When I log in as "sam@example.com" with password "correct-horse"
    Then I am on the home page
    And the navbar greets "Sam Rivera"

  Scenario: Logging in with a wrong password shows the API error
    Given the login API rejects every attempt with "Invalid email or password"
    When I log in as "sam@example.com" with password "wrong"
    Then I see the login error "Invalid email or password"
    And I am still on the login page

  Scenario: The session survives a page reload
    Given I am logged in
    And I open the home page
    When I reload the page
    Then the navbar greets "Sam Rivera"

  Scenario: Logging out returns the navbar to guest links
    Given I am logged in
    And I open the home page
    When I log out
    Then the navbar shows the "Log in" and "Register" links
