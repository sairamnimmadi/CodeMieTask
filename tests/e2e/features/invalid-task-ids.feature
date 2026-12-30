@EPMCDMETST-84952
Feature: Return 400 for invalid task ids
  As an API consumer, I want a malformed id to return 400
  so that I can tell a bad request from a missing task.

  Scenario Outline: PATCH with a malformed id returns 400
    When I send PATCH for todo id "<id>" with completed true
    Then the response status is 400
    And the response error is "invalid id"

    @AC1
    Examples: non-numeric id
      | id  |
      | abc |

    @AC3
    Examples: numeric but not a positive integer in plain digits
      | id  |
      | 0   |
      | -1  |
      | 1.5 |
      | 01  |
      | 1e3 |

  Scenario Outline: DELETE with a malformed id returns 400
    When I send DELETE for todo id "<id>"
    Then the response status is 400
    And the response error is "invalid id"

    @AC2
    Examples: non-numeric id
      | id  |
      | abc |

    @AC3
    Examples: numeric but not a positive integer in plain digits
      | id  |
      | 0   |
      | -1  |
      | 1.5 |
      | 01  |
      | 1e3 |

  @AC2
  Scenario: A rejected DELETE does not remove any task
    Given an active task "Keep me" exists
    When I send DELETE for todo id "abc"
    Then the response status is 400
    And the server stores a task titled "Keep me"

  @AC4
  Scenario: PATCH with a well-formed id that does not exist still returns 404
    When I send PATCH for todo id "999999" with completed true
    Then the response status is 404
    And the response error is "todo not found"

  @AC4
  Scenario: DELETE with a well-formed id that does not exist still returns 404
    When I send DELETE for todo id "999999"
    Then the response status is 404
    And the response error is "todo not found"
