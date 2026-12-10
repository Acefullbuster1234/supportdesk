const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { describe, it } = require('node:test');

const homeScript = readFileSync(
    require.resolve('../supportdesk/public/home.js'),
    'utf8',
);

describe('homepage authentication state', () => {
    it('removes the login link and shows logout for a logged-in supporter', () => {
        const loginLink = { remove() { this.removed = true; } };
        const logoutButton = {
            hidden: true,
            addEventListener(event, handler) {
                this.handler = handler;
            },
        };
        const welcomeMessage = { hidden: true };
        const sessionStorage = {
            getItem: () => JSON.stringify({ id: 'supporter-1', name: 'Alex' }),
            removeItem(key) {
                this.removedKey = key;
            },
        };
        const location = { assign(url) { this.assignedUrl = url; } };

        runInNewContext(homeScript, {
            document: {
                querySelector(selector) {
                    return {
                        '#login-link': loginLink,
                        '#logout-button': logoutButton,
                        '#welcome-message': welcomeMessage,
                    }[selector];
                },
            },
            sessionStorage,
            window: { location },
        });

        assert.equal(loginLink.removed, true);
        assert.equal(logoutButton.hidden, false);
        assert.equal(welcomeMessage.textContent, 'Welcome, Alex');
        assert.equal(welcomeMessage.hidden, false);

        logoutButton.handler();
        assert.equal(sessionStorage.removedKey, 'supportdesk.supporter');
        assert.equal(location.assignedUrl, '/');
    });
});
