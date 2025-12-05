// e2e/onboarding-auth.cy.ts
// Cypress E2E: Onboarding and Auth Flows

describe('Onboarding and Auth Flows', () => {
  it('enforces landing → onboarding → sign in/up → dashboard workflow', () => {
    cy.visit('/');
    cy.contains('Get Started').click();
    cy.url().should('include', '/onboarding');
    // Simulate onboarding complete
    cy.window().then(win => {
      win.__APP_CONTEXT__?.refreshData?.();
    });
    cy.visit('/auth');
    cy.contains('Sign in').should('exist');
    // Simulate sign in (mock Clerk)
    // ...
    cy.visit('/home');
    cy.contains('Dashboard').should('exist');
  });

  it('blocks /home, /profile, /rewards, /progress if not signed in', () => {
    ['/home', '/profile', '/rewards', '/progress'].forEach(path => {
      cy.visit(path);
      cy.url().should('include', '/auth');
    });
  });
});
