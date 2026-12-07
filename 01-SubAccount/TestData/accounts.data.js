// Test data for the Accounts page.
// The tests in tests/accounts.spec.js read these values.
// Change only the text on the right side of each colon.
// Do NOT change the names on the left.

module.exports = {
  // Start of a search word that should match no account. A random number is added after it.
  // You can change the text, but keep it something that does not exist in the CRM.
  noMatchPrefix: 'pw-no-match-',

  // Business name used to check that the Save button turns on. No record is created.
  // You can change this value.
  formValidationName: 'PW form validation',

  // Business name used while checking an invalid email. No record is created.
  // You can change this value.
  emailValidationName: 'PW email validation',

  // A deliberately wrong email. Rule: must NOT be a valid email.
  // You can change this value.
  invalidEmail: 'invalid-email',

  // A valid email used in create and cancel tests. Rule: must contain one @.
  // You can change this value.
  validEmail: 'playwright@example.com',

  // Prefix for a business name that is typed and then cancelled. A random number is added after it.
  // You can change this prefix.
  cancelledNamePrefix: 'PW cancelled',

  // Start of a replacement email used in the edit test. A random number is added after it.
  // You can change this prefix, but keep the @ part.
  editedEmailPrefix: 'pw-',

  // End of the replacement email used in the edit test. Rule: must start with @.
  // You can change this domain.
  editedEmailDomain: '@example.com',
};
