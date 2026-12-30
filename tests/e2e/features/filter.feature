@story-A
Feature: Filter todos by status
  As a user, I want to filter my todos by All, Active or Completed,
  so that I can focus on unfinished work or review finished items.

  Scenario: Show only active todos
    Given the list has 1 completed and 2 incomplete todos
    When I select the "Active" filter
    Then only 2 incomplete todos are shown

  Scenario: Show only completed todos
    Given the list has 1 completed and 2 incomplete todos
    When I select the "Completed" filter
    Then only 1 completed todo is shown

  Scenario: Show all todos
    Given the list has 1 completed and 2 incomplete todos
    And the "Completed" filter is selected
    When I select the "All" filter
    Then the list shows 3 todos

  Scenario: Filter stays applied after an action
    Given the list has 1 completed and 2 incomplete todos
    And the "Active" filter is selected
    When I mark a todo as completed
    Then that todo disappears from the list
    And the "Active" filter is still selected

  @negative
  Scenario: Empty result
    Given the list has 0 completed and 2 incomplete todos
    When I select the "Completed" filter
    Then the empty-state message is shown
    And the message reads "No completed tasks."
