// Test data for the Dashboard page.
// The tests in tests/dashboard.spec.js read these values.
// Change only the text on the right side of each colon.
// Do NOT change the names on the left.

module.exports = {
  // The dashboard heading shown after login. Rule: must match the workspace name in UAT.
  // You can change this value if the UAT workspace name changes.
  dashboardName: 'PAS Digital Technology dashboard',

  // The organization name shown in the organization switcher. Rule: must match UAT.
  // You can change this value if the UAT organization name changes.
  organizationName: 'PAS Digital Technology',

  // The date-range shortcut used in the date filter tests. Rule: must be an option in the dialog.
  // You can change this value.
  reportingWindow: 'Yesterday',
};
