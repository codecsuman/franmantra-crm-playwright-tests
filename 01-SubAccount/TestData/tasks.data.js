// Test data for the Tasks page.
// The tests in tests/tasks.spec.js read these values.
// Change only the text on the right side of each colon.
// Do NOT change the names on the left.

module.exports = {
  // Start of a search word that should match no task. A random number is added after it.
  // You can change this text.
  noMatchPrefix: 'pw-no-match-',

  // Task title typed into the create form. The form is closed without saving.
  // You can change this value.
  draftTitle: 'PW task draft only',

  // Task description typed into the create form. The form is closed without saving.
  // You can change this value.
  draftDescription: 'Created by Playwright, discarded without saving.',

  // Task note typed into the create form. The form is closed without saving.
  // You can change this value.
  draftNote: 'Discarded on cancel.',

  // Text added to an existing task title in the edit test. The edit is cancelled.
  // You can change this value.
  editSuffix: ' pw edit',

  // Word the tester must type before moving a task to Trash. Rule: must match the app exactly.
  // Do NOT change this value unless the app changes its confirmation word.
  deleteWord: 'DELETE',
};
