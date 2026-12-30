@story-B
Feature: Clear completed todos
  As a user, I want to remove all completed todos in one action,
  so that my list stays uncluttered.

  Scenario: Clear completed with confirmation
    Given the list has 2 completed and 1 incomplete todos
    When I choose "Clear completed" and confirm
    Then all completed todos are deleted
    And the 1 incomplete todo remains

  @negative
  Scenario: Cancel the confirmation
    Given the list has 2 completed and 1 incomplete todos
    When I choose "Clear completed" and cancel
    Then no todo is deleted

  @negative
  Scenario: Nothing to clear
    Given the list has 0 completed and 2 incomplete todos
    Then the "Clear completed" control is disabled

  @negative
  Scenario: Partial failure is reported
    Given the list has 2 completed and 1 incomplete todos
    And the delete request fails for 1 completed todo
    When I choose "Clear completed" and confirm
    Then an error message "1 of 2 could not be deleted." is shown
    And the list is reloaded from the server so the screen matches stored data
