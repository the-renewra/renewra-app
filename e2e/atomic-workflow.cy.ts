// e2e/atomic-workflow.cy.ts
// Atomic end-to-end test for landing → onboarding → Clerk auth → home

describe('Atomic user workflow (real Clerk auth)', () => {
  it('completes onboarding and reaches the home dashboard', function () {
    const sessionCookie = Cypress.env('CLERK_TEST_SESSION_COOKIE');
    if (!sessionCookie) {
      cy.log('Skipping atomic workflow test: set CLERK_TEST_SESSION_COOKIE to run this spec.');
      this.skip();
    }

    cy.visit('/');
    cy.setCookie('__session', sessionCookie as string);
    cy.reload();

    cy.visit('/onboarding');

    // Step 1: Reset cycle
    cy.contains('button', 'New Year Resolution').click();
    cy.contains('button', 'Continue').should('not.be.disabled').click();

    // Step 2: Focus areas (multi-select)
    cy.contains('button', 'Health & Wellness').click();
    cy.contains('button', 'Learning').click();
    cy.contains('button', 'Continue').should('not.be.disabled').click();

    // Step 3: Intensity slider
    cy.get('input[type="range"]').invoke('val', 4).trigger('input');
    cy.contains('button', 'Continue').should('not.be.disabled').click();

    // Step 4: Routine timing
    cy.contains('button', 'Morning').click();
    cy.contains('button', 'Continue').should('not.be.disabled').click();

    // Step 5: Name entry
    cy.get('input[placeholder="Enter your name (optional)"]').clear().type('Cypress Tester');
    cy.contains('button', 'Start My Reset Journey').should('not.be.disabled').click();

    cy.contains('Finalizing your profile...', { timeout: 5000 }).should('exist');
    cy.location('pathname', { timeout: 20000 }).should('eq', '/home');
    cy.contains(/Good (morning|afternoon|evening)/i).should('exist');
  });
});
