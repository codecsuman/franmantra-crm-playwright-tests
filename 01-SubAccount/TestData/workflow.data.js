// Test data for the Workflow page.
// The tests in tests/workflow.spec.js read these values.
// Change only the text on the right side of each colon.
// Do NOT change the names on the left.

module.exports = {
  // Start of a search word that should match no workflow. A random number is added after it.
  // You can change this text.
  noMatchPrefix: 'pw-no-match-',

  // Workflow name typed into the create form. The form is closed without saving.
  // You can change this value.
  draftName: 'PW draft only',

  // Workflow description typed into the create form. The form is closed without saving.
  // You can change this value.
  draftDescription: 'Created by Playwright, discarded without saving.',

  // Text added to the copied name in the Edit Workflow test. The edit is cancelled.
  // You can change this value.
  editSuffix: ' pw edit',

  // Text added in front of the name in the Duplicate Workflow dialog.
  // You can change this value if the app uses a different copy prefix.
  copyPrefix: 'Copy - ',

  // Word the tester must type before moving a record to Trash. Rule: must match the app exactly.
  // Do NOT change this value unless the app changes its confirmation word.
  deleteWord: 'DELETE',
};
