const ticketList = document.querySelector('#ticket-list');
const ticketMessage = document.querySelector('#ticket-message');
const assignmentErrorBanner = document.querySelector('#assignment-error-banner');

function getSupporter() {
    try {
        const supporter = JSON.parse(sessionStorage.getItem('supportdesk.supporter'));
        if (supporter && typeof supporter.name === 'string' && typeof supporter.id === 'string') {
            return supporter;
        }
    } catch (error) {
        sessionStorage.removeItem('supportdesk.supporter');
    }
    return null;
}

function createTicketItem(ticket, supporter) {
    const item = document.createElement('li');
    item.className = 'ticket-item';

    const heading = document.createElement('h2');
    heading.className = 'ticket-title';
    heading.textContent = ticket.title;

    const description = document.createElement('p');
    description.className = 'ticket-description';
    description.textContent = ticket.description;

    const status = document.createElement('p');
    status.className = 'ticket-status';

    const statusLabel = document.createElement('span');
    statusLabel.className = `status-dot ${{
        Open: 'status-open',
        'In Progress': 'status-in-progress',
        Closed: 'status-closed',
    }[ticket.status] || 'status-unknown'}`;
    statusLabel.setAttribute('aria-hidden', 'true');

    const statusText = document.createElement('span');
    statusText.textContent = ticket.status;
    status.append(statusLabel, statusText);

    item.append(heading, description, status);

    const ownerId = ticket.owner && typeof ticket.owner === 'object'
        ? ticket.owner._id
        : ticket.owner;
    if (ownerId) {
        const ownerMessage = document.createElement('p');
        ownerMessage.className = 'ticket-owner';
        if (String(ownerId) === supporter.id) {
            ownerMessage.textContent = 'Assigned to me';
        } else {
            const ownerName = ticket.owner && typeof ticket.owner === 'object'
                ? ticket.owner.name
                : null;
            ownerMessage.textContent = ownerName
                ? `Already assigned to ${ownerName}`
                : 'Already assigned';
        }
        item.append(ownerMessage);
        return item;
    }

    const assignButton = document.createElement('button');
    assignButton.className = 'button assign-button';
    assignButton.type = 'button';
    assignButton.textContent = 'Assigned to me';
    assignButton.addEventListener('click', () => assignTicket(ticket._id, supporter, assignButton));
    item.append(assignButton);
    return item;
}

async function assignTicket(ticketId, supporter, button) {
    assignmentErrorBanner.hidden = true;
    button.disabled = true;
    button.textContent = 'Assigning...';

    try {
        const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/claim`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ supporterId: supporter.id }),
        });
        const result = await response.json();
        if (!response.ok) {
            if (response.status === 409) {
                throw new Error('This ticket is already assigned, please refresh page.');
            }
            throw new Error(result.error || 'Unable to assign this ticket.');
        }

        await loadTickets();
    } catch (error) {
        assignmentErrorBanner.textContent = error.message || 'Unable to assign this ticket. Please try again.';
        assignmentErrorBanner.hidden = false;
        button.disabled = false;
        button.textContent = 'Assigned to me';
    }
}

async function loadTickets() {
    const supporter = getSupporter();
    if (!supporter) {
        window.location.replace('/login.html');
        return;
    }

    try {
        const response = await fetch('/api/tickets');
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Unable to load tickets.');
        }

        if (!Array.isArray(result.tickets) || result.tickets.length === 0) {
            ticketMessage.textContent = 'There are no tickets yet.';
            return;
        }

        ticketList.replaceChildren(...result.tickets.map((ticket) => createTicketItem(ticket, supporter)));
        ticketMessage.hidden = true;
    } catch (error) {
        ticketMessage.textContent = error.message || 'Unable to load tickets. Please try again.';
    }
}

loadTickets();
