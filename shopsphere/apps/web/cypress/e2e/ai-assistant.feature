Feature: AI shopping assistant
  The assistant answers questions and recommends products from the catalog.

  Background:
    Given the catalog has products
    And I am a guest
    And I open the home page

  Scenario: The assistant replies with recommended products
    Given the assistant will reply "Try the Thermal Trail Jacket." recommending "Thermal Trail Jacket"
    When I ask the assistant "I need something warm for winter trail running"
    Then my question is shown in the chat
    And the assistant replies "Try the Thermal Trail Jacket."
    And the assistant recommends "Thermal Trail Jacket - $129.00"

  Scenario: The assistant shows a friendly error when the API fails
    Given the assistant API is down
    When I ask the assistant "Do you sell tents?"
    Then I see the assistant error "The shopping assistant is unavailable right now. Please try again."

  Scenario: Blank questions aren't sent
    When I ask the assistant "   "
    Then no question was sent to the assistant
