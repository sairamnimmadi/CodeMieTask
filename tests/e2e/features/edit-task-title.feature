@EPMCDMETST-84953
Feature: Edit a task title
  As a user, I want to edit the title of an existing task
  so that I can fix typos without deleting and re-adding it.

  @AC1
  Scenario: Editing the title of an active task keeps it active
    Given an active task "Buy mlik" exists
    And the to-do app is open
    When I click Edit for "Buy mlik"
    And I change the title to "Buy milk"
    And I save the edit
    Then the list shows "Buy milk"
    And the list does not show "Buy mlik"
    And the task "Buy milk" is not completed
    And the server stores a task titled "Buy milk"

  @AC1
  Scenario: Editing the title of a completed task keeps it completed
    Given a completed task "Pay rnet" exists
    And the to-do app is open
    When I click Edit for "Pay rnet"
    And I change the title to "Pay rent"
    And I save the edit
    Then the list shows "Pay rent"
    And the task "Pay rent" is completed

  @AC2
  Scenario: An empty title is rejected and the original is kept
    Given an active task "Buy milk" exists
    And the to-do app is open
    When I click Edit for "Buy milk"
    And I change the title to ""
    And I save the edit
    Then the error "title must be 1-200 characters" is shown
    And the edit field is open
    And the server stores a task titled "Buy milk"

  @AC2
  Scenario: A whitespace-only title is rejected and the original is kept
    Given an active task "Buy milk" exists
    And the to-do app is open
    When I click Edit for "Buy milk"
    And I change the title to "   "
    And I save the edit
    Then the error "title must be 1-200 characters" is shown
    And the edit field is open
    And the server stores a task titled "Buy milk"

  @AC3
  Scenario: A 201-character title is rejected and the original is kept
    Given an active task "Buy milk" exists
    And the to-do app is open
    When I click Edit for "Buy milk"
    And I set the edit field to 201 characters bypassing the length limit
    And I save the edit
    Then the error "title must be 1-200 characters" is shown
    And the edit field is open
    And the server stores a task titled "Buy milk"

  @AC4
  Scenario: The title is trimmed when saved from the page
    Given an active task "Old title" exists
    And the to-do app is open
    When I click Edit for "Old title"
    And I change the title to "  New  "
    And I save the edit
    Then the list shows "New"
    And the server stores a task titled "New"
    And the server does not store a task titled "  New  "

  @AC4
  Scenario: The title is trimmed when sent to the API
    Given an active task "Old title" exists
    When I send PATCH for the existing task with body:
      """
      {"title": "  New  "}
      """
    Then the response status is 200
    And the server stores a task titled "New"
    And the server does not store a task titled "Old title"

  @AC5
  Scenario: Editing a task that another client deleted shows not found
    Given an active task "Buy milk" exists
    And the to-do app is open
    When I click Edit for "Buy milk"
    And another client deletes the task "Buy milk"
    And I change the title to "Buy oat milk"
    And I save the edit
    Then the error "todo not found" is shown
    And the server does not store a task titled "Buy oat milk"

  @AC5
  Scenario: The API returns 404 for a missing task id
    When I send PATCH for todo id "999999" with title "Valid title"
    Then the response status is 404
    And the response error is "todo not found"

  @AC6
  Scenario: Sending only completed still works
    Given an active task "Buy milk" exists
    When I send PATCH for the existing task with body:
      """
      {"completed": true}
      """
    Then the response status is 200
    And the server stores a task titled "Buy milk"

  @AC7
  Scenario: A body with neither title nor completed is rejected
    Given an active task "Buy milk" exists
    When I send PATCH for the existing task with body:
      """
      {}
      """
    Then the response status is 400
    And the response error is "title or completed is required"
    And the server stores a task titled "Buy milk"

  @AC7
  Scenario: A title of the wrong type is rejected
    Given an active task "Buy milk" exists
    When I send PATCH for the existing task with body:
      """
      {"title": 5}
      """
    Then the response status is 400
    And the response error is "title must be 1-200 characters"
    And the server stores a task titled "Buy milk"

  @AC7
  Scenario: A completed value of the wrong type is rejected
    Given an active task "Buy milk" exists
    When I send PATCH for the existing task with body:
      """
      {"completed": "yes"}
      """
    Then the response status is 400
    And the response error is "completed must be true or false"

  @AC7
  Scenario: A valid title with an invalid completed value rejects the whole request
    Given an active task "Buy milk" exists
    When I send PATCH for the existing task with body:
      """
      {"title": "Changed", "completed": "yes"}
      """
    Then the response status is 400
    And the server stores a task titled "Buy milk"
    And the server does not store a task titled "Changed"

  @EPMCDMETST-84959
  Scenario: Cancelling an edit leaves the title unchanged
    Given an active task "Buy milk" exists
    And the to-do app is open
    When I click Edit for "Buy milk"
    And I change the title to "Something else"
    And I cancel the edit
    Then the edit field is closed
    And the list shows "Buy milk"
    And no error is shown
    And the server does not store a task titled "Something else"
