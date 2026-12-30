@EPMCDMETST-84954 @EPMCDMETST-84960
Feature: Filter tasks by status
  As a user, I want to show All, Active or Completed tasks
  so that I can focus on what matters.

  @AC1
  Scenario: The page opens with All selected and shows every task
    Given an active task "Walk dog" exists
    And an active task "Water plants" exists
    And a completed task "File taxes" exists
    And the to-do app is open
    Then the "All" filter is shown as selected
    And the list shows 3 tasks

  @AC2
  Scenario: Active shows only the active tasks
    Given an active task "Walk dog" exists
    And an active task "Water plants" exists
    And a completed task "File taxes" exists
    And the to-do app is open
    When I select the "Active" filter
    Then the "Active" filter is shown as selected
    And the list shows 2 tasks
    And the list shows "Walk dog"
    And the list shows "Water plants"
    And the list does not show "File taxes"

  @AC3
  Scenario: Completed shows only the completed tasks
    Given an active task "Walk dog" exists
    And an active task "Water plants" exists
    And a completed task "File taxes" exists
    And the to-do app is open
    When I select the "Completed" filter
    Then the "Completed" filter is shown as selected
    And the list shows 1 task
    And the list shows "File taxes"
    And the list does not show "Walk dog"
    And the list does not show "Water plants"

  @AC3
  Scenario: Switching back to All shows every task again
    Given an active task "Walk dog" exists
    And a completed task "File taxes" exists
    And the to-do app is open
    When I select the "Completed" filter
    And I select the "All" filter
    Then the list shows 2 tasks

  @AC4
  Scenario: Ticking a task under Active removes it without a reload
    Given an active task "Walk dog" exists
    And an active task "Water plants" exists
    And a completed task "File taxes" exists
    And the to-do app is open
    And I mark the page so that a reload can be detected
    When I select the "Active" filter
    And I tick "Water plants"
    Then the list does not show "Water plants"
    And the list shows 1 task
    And the list shows "Walk dog"
    And the page has not been reloaded

  @AC5
  Scenario: Completed with no completed tasks shows the filter empty message
    Given an active task "Walk dog" exists
    And the to-do app is open
    When I select the "Completed" filter
    Then the empty message "No tasks match this filter." is shown
    And the list shows 0 tasks

  @AC5
  Scenario: Active with no active tasks shows the filter empty message
    Given a completed task "File taxes" exists
    And the to-do app is open
    When I select the "Active" filter
    Then the empty message "No tasks match this filter." is shown
    And the list shows 0 tasks

  @AC5
  Scenario: All with no tasks at all shows the default empty message
    Given the to-do app is open
    Then the "All" filter is shown as selected
    And the empty message "No tasks yet." is shown
    And the list shows 0 tasks

  @AC6
  Scenario: A task added under Completed is stored but hidden until it matches
    Given a completed task "File taxes" exists
    And the to-do app is open
    And the "Completed" filter is selected
    When I add a task "Fresh task"
    Then the server stores a task titled "Fresh task"
    And the list does not show "Fresh task"
    And the list shows 1 task
    When I select the "All" filter
    Then the list shows "Fresh task"

  @AC6
  Scenario: A task added under Active appears in the list
    Given a completed task "File taxes" exists
    And the to-do app is open
    And the "Active" filter is selected
    When I add a task "Fresh task"
    Then the list shows "Fresh task"
    And the list does not show "File taxes"
    And the server stores a task titled "Fresh task"
