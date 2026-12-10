const form = document.querySelector('#login-form');
const nameInput = document.querySelector('#supporter-name');
const message = document.querySelector('#form-message');
const submitButton = document.querySelector('#submit-button');

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    submitButton.disabled = true;

    try {
        const response = await fetch('/api/supporters/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: nameInput.value }),
        });
        const result = await response.json();

        if (!response.ok) {
            message.textContent = result.error || 'Unable to log in. Please try again.';
            return;
        }

        sessionStorage.setItem('supportdesk.supporter', JSON.stringify({
            id: result.supporter._id,
            name: result.supporter.name,
        }));
        window.location.assign('/');
    } catch {
        message.textContent = 'Could not connect to SupportDesk. Please try again.';
    } finally {
        submitButton.disabled = false;
    }
});
