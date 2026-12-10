const loginLink = document.querySelector('#login-link');
const ticketOverviewLink = document.querySelector('#ticket-overview-link');
const logoutButton = document.querySelector('#logout-button');
const welcomeMessage = document.querySelector('#welcome-message');

function getSupporter() {
    try {
        const supporter = JSON.parse(sessionStorage.getItem('supportdesk.supporter'));
        if (supporter && typeof supporter.name === 'string') {
            return supporter;
        }
    } catch (error) {
        sessionStorage.removeItem('supportdesk.supporter');
    }
    return null;
}

const supporter = getSupporter();
if (supporter) {
    loginLink.remove();
    ticketOverviewLink.hidden = false;
    logoutButton.hidden = false;
    welcomeMessage.textContent = `Welcome, ${supporter.name}`;
    welcomeMessage.hidden = false;
}

logoutButton.addEventListener('click', () => {
    sessionStorage.removeItem('supportdesk.supporter');
    window.location.assign('/');
});
