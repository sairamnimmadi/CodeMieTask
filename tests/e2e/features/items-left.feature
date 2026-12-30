@story-C
Feature: Show items left
  As a user, I want to see how many todos are still open,
  so that I know my remaining workload at a glance.

  Scenario: Count of incomplete todos
    Given the list has 1 completed and 2 incomplete todos
    Then the page shows "2 items left"

  Scenario: Count updates after an action
    Given the list has 1 completed and 2 incomplete todos
    When I mark a todo as completed
    Then the page shows "1 item left"

  Scenario: Singular and zero
    Given the list has 1 completed and 1 incomplete todos
    Then the page shows "1 item left"
    When I mark a todo as completed
    Then the page shows "0 items left"

  Scenario: Count ignores the filter
    Given the list has 1 completed and 2 incomplete todos
    And the "Completed" filter is selected
    Then the page shows "2 items left"
