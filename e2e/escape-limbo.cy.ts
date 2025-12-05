// e2e/escape-limbo.cy.ts
// Cypress E2E: Escape/Emergency/Limbo Flows

describe('Escape and Limbo Flows', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('shows backend/API health error and allows retry', () => {
    // Simulate backend down by intercepting /api/health
    cy.intercept('GET', '/api/health', { statusCode: 503, body: { status: 'error', message: 'API down' } });
    cy.reload();
    cy.contains('Backend/API Unavailable').should('be.visible');
    cy.contains('Retry').click();
    // Remove intercept to simulate backend up
    cy.intercept('GET', '/api/health', { statusCode: 200, body: { status: 'ok' } });
    cy.reload();
    cy.contains('Backend/API Unavailable').should('not.exist');
  });

  it('always provides escape from error/limbo UI', () => {
    // Simulate error in profile hydration
    cy.intercept('GET', '/api/user/profile', { statusCode: 500, body: {} });
    cy.visit('/profile');
    cy.contains('Failed to load app data').should('be.visible');
    cy.contains('Retry').should('exist');
    cy.contains('Logout').should('exist');
  });

  it('never leaves user in limbo after session expiry', () => {
    // Simulate session expiry
    cy.clearCookies();
    cy.visit('/home');
    cy.contains('Sign in').should('exist');
  });
});
